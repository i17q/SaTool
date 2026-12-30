import { randomBytes } from 'node:crypto';
import { PACKS, PLANS } from './economy.js';

const publicBankConfig = (env) => {
  const currency = String(env.BANK_TRANSFER_CURRENCY || 'USD').toUpperCase().slice(0, 3);
  const priceRate = currency === 'USD' ? 1 : Number(env.BANK_TRANSFER_USD_RATE);
  const enabled = env.BANK_TRANSFER_ENABLED === '1' && Boolean(env.BANK_TRANSFER_BENEFICIARY && env.BANK_TRANSFER_BANK_NAME && env.BANK_TRANSFER_IBAN && /^[A-Z]{3}$/.test(currency) && Number.isFinite(priceRate) && priceRate > 0);
  return { enabled, bankName: enabled ? String(env.BANK_TRANSFER_BANK_NAME).slice(0, 100) : '', beneficiary: enabled ? String(env.BANK_TRANSFER_BENEFICIARY).slice(0, 100) : '', iban: enabled ? String(env.BANK_TRANSFER_IBAN).replace(/\s/g, '').slice(0, 64) : '', swift: enabled ? String(env.BANK_TRANSFER_SWIFT || '').slice(0, 20) : '', currency: enabled ? currency : '', priceRate: enabled ? priceRate : null, instructions: enabled ? String(env.BANK_TRANSFER_INSTRUCTIONS || '').slice(0, 500) : '' };
};

export function mountBankTransfers(app, { db, auth, adminOnly, wrap, env = process.env }) {
  app.get('/api/bank-transfer/config', auth, wrap(async (_req,res) => { const c=publicBankConfig(env); res.json({ enabled:c.enabled, ...(c.enabled ? { bank:c } : {}) }); }));
  app.post('/api/bank-transfer/requests', auth, wrap(async (req,res) => {
    const c=publicBankConfig(env); if(!c.enabled) return res.status(503).json({error:'bank_transfer_unavailable'});
    const itemType=req.body?.itemType, itemId=typeof req.body?.itemId==='string'?req.body.itemId:'';
    const senderName=typeof req.body?.senderName==='string'?req.body.senderName.trim().slice(0,100):'';
    const transferReference=typeof req.body?.transferReference==='string'?req.body.transferReference.trim().slice(0,100):'';
    if(senderName.length<2 || transferReference.length<4) return res.status(400).json({error:'invalid_request'});
    let amount=0;
    if(itemType==='points'){ const pack=PACKS.find(p=>p.id===itemId); if(!pack) return res.status(400).json({error:'invalid_item'}); amount=Math.round(pack.usd*c.priceRate*100)/100; }
    else if(itemType==='plan'){ if(!PLANS[itemId] || itemId==='free') return res.status(400).json({error:'invalid_item'}); amount=Math.round(PLANS[itemId].usd*c.priceRate*100)/100; }
    else return res.status(400).json({error:'invalid_item'});
    const pending=(await db.query("SELECT id FROM bank_transfer_requests WHERE user_id=$1 AND status='pending' LIMIT 1",[req.user.id])).rows[0];
    const usedReference=(await db.query('SELECT id FROM bank_transfer_requests WHERE LOWER(transfer_reference)=LOWER($1) LIMIT 1',[transferReference])).rows[0];
    if(usedReference) return res.status(409).json({error:'transfer_reference_used'});
    if(pending) return res.status(409).json({error:'pending_request_exists'});
    const reference='ST-'+randomBytes(6).toString('hex').toUpperCase(), createdAt=new Date().toISOString();
    let result;
    try { result=await db.query('INSERT INTO bank_transfer_requests (reference,user_id,item_type,item_id,amount,currency,sender_name,transfer_reference,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,reference,status,created_at',[reference,req.user.id,itemType,itemId,amount,c.currency,senderName,transferReference,createdAt]); }
    catch(error){ if(/unique|duplicate/i.test(String(error?.message))){ const duplicate=(await db.query('SELECT id FROM bank_transfer_requests WHERE LOWER(transfer_reference)=LOWER($1) LIMIT 1',[transferReference])).rows[0]; return res.status(409).json({error:duplicate?'transfer_reference_used':'pending_request_exists'}); } throw error; }
    res.status(201).json({request:result.rows[0]});
  }));
  app.get('/api/bank-transfer/my-requests', auth, wrap(async (req,res) => {
    const result=await db.query('SELECT reference,item_type,item_id,amount,currency,status,review_note,created_at,reviewed_at FROM bank_transfer_requests WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50',[req.user.id]);
    res.json({requests:result.rows});
  }));
  app.get('/api/admin/bank-transfer/requests', auth, adminOnly, wrap(async (req,res) => {
    const status=['pending','approved','rejected'].includes(String(req.query.status))?String(req.query.status):'pending';
    const result=await db.query('SELECT r.id,r.reference,r.user_id,u.username,r.item_type,r.item_id,r.amount,r.currency,r.sender_name,r.transfer_reference,r.status,r.review_note,r.created_at,r.reviewed_at FROM bank_transfer_requests r JOIN users u ON u.id=r.user_id WHERE r.status=$1 ORDER BY r.created_at ASC LIMIT 500',[status]);
    res.json({requests:result.rows});
  }));
  app.post('/api/admin/bank-transfer/requests/:id/review', auth, adminOnly, wrap(async (req,res) => {
    const id=Number(req.params.id), decision=req.body?.decision, note=typeof req.body?.note==='string'?req.body.note.trim().slice(0,300):'';
    if(!Number.isSafeInteger(id)||id<=0||!['approve','reject'].includes(decision)) return res.status(400).json({error:'invalid_request'});
    if(!db.transaction) return res.status(503).json({error:'transactions_required'});
    const outcome=await db.transaction(async tx => {
      const locked=await tx.query('SELECT * FROM bank_transfer_requests WHERE id=$1 FOR UPDATE',[id]), row=locked.rows[0];
      if(!row) return {error:'not_found'}; if(row.status!=='pending') return {error:'already_reviewed'};
      const now=new Date().toISOString();
      if(decision==='reject'){ await tx.query("UPDATE bank_transfer_requests SET status='rejected',reviewed_by=$1,reviewed_at=$2,review_note=$3 WHERE id=$4",[req.user.id,now,note,id]); return {status:'rejected'}; }
      const config=publicBankConfig(env); if(!config.enabled || row.currency!==config.currency) return {error:'payment_config_changed'};
      if(row.item_type==='points'){
        const pack=PACKS.find(p=>p.id===row.item_id); if(!pack||Number(row.amount)!==Math.round(pack.usd*config.priceRate*100)/100) return {error:'invalid_item'};
        const user=await tx.query('UPDATE users SET points=points+$1 WHERE id=$2 RETURNING id',[pack.points,row.user_id]); if(!user.rows[0]) return {error:'not_found'};
        await tx.query('INSERT INTO points_log (user_id,delta,reason,actor_id) VALUES ($1,$2,$3,$4)',[row.user_id,pack.points,'bank transfer '+row.reference,req.user.id]);
      } else {
        const plan=PLANS[row.item_id]; if(!plan||row.item_id==='free'||Number(row.amount)!==Math.round(plan.usd*config.priceRate*100)/100) return {error:'invalid_item'};
        const current=(await tx.query('SELECT plan,expires_at FROM user_plans WHERE user_id=$1',[row.user_id])).rows[0];
        const active=current&&PLANS[current.plan]&&(!current.expires_at||new Date(current.expires_at).getTime()>=Date.now());
        const base=active&&current.plan===row.item_id&&current.expires_at?Math.max(Date.now(),new Date(current.expires_at).getTime()):Date.now();
        const expiresAt=new Date(base+plan.days*86400000).toISOString();
        await tx.query('INSERT INTO user_plans (user_id,plan,expires_at) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET plan=EXCLUDED.plan,expires_at=EXCLUDED.expires_at',[row.user_id,row.item_id,expiresAt]);
      }
      await tx.query("UPDATE bank_transfer_requests SET status='approved',reviewed_by=$1,reviewed_at=$2,review_note=$3 WHERE id=$4",[req.user.id,now,note,id]);
      return {status:'approved'};
    });
    if(outcome.error==='not_found') return res.status(404).json(outcome); if(outcome.error) return res.status(409).json(outcome); res.json(outcome);
  }));
}