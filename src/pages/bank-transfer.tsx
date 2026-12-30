import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Link } from "wouter";
import AdminShell, { box, btn, btn2, inp } from "@/components/admin/AdminShell";

type BankConfig = { enabled: boolean; bank?: { bankName:string; beneficiary:string; iban:string; swift:string; currency:string; priceRate:number; instructions:string } };
type TransferRequest = { id:number; reference:string; username:string; item_type:"points"|"plan"; item_id:string; amount:string|number; currency:string; sender_name:string; transfer_reference:string; status:string; review_note:string; created_at:string };
const packages = [{id:"p1000",label:"1,000 نقطة",usd:1.99},{id:"p5500",label:"5,500 نقطة",usd:6.75},{id:"p11500",label:"11,500 نقطة",usd:12},{id:"p25000",label:"25,000 نقطة",usd:20.99}];
const plans = [{id:"basic",label:"أساسي · 30 يوماً",usd:4.99},{id:"pro",label:"احترافي · 30 يوماً",usd:9.99},{id:"elite",label:"النخبة · 60 يوماً",usd:19.99}];

export default function BankTransferPage(){
 const {user}=useAuth();
 const [config,setConfig]=useState<BankConfig|null>(null);
 const initialParams = new URLSearchParams(window.location.search);
 const initialKind: "points"|"plan" = initialParams.get("kind")==="plan" ? "plan" : "points";
 const validItems = initialKind==="plan" ? plans.map(x=>x.id) : packages.map(x=>x.id);
 const initialItem = validItems.includes(initialParams.get("item")||"") ? initialParams.get("item")! : (initialKind==="plan" ? plans[0].id : packages[0].id);
 const [kind,setKind]=useState<"points"|"plan">(initialKind);
 const [item,setItem]=useState(initialItem);
 const [sender,setSender]=useState("");
 const [transferRef,setTransferRef]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [requests,setRequests]=useState<any[]>([]);
 const options=kind==="points"?packages:plans;
 const selected=options.find(x=>x.id===item)||options[0];
 const amount=config?.bank?Math.round(selected.usd*config.bank.priceRate*100)/100:selected.usd;
 useEffect(()=>{api<BankConfig>("GET","/api/bank-transfer/config").then(setConfig).catch(()=>setConfig({enabled:false})); if(user) api<{requests:any[]}>("GET","/api/bank-transfer/my-requests").then(r=>setRequests(r.requests)).catch(()=>{});},[user]);
 const submit=async()=>{if(!user){setMessage("سجّل الدخول أولاً.");return;} if(!sender.trim()||!transferRef.trim()){setMessage("أدخل اسم صاحب التحويل والرقم المرجعي للتحويل.");return;} setBusy(true);setMessage("");try{const r=await api<{request:{reference:string}}>("POST","/api/bank-transfer/requests",{itemType:kind,itemId:item,senderName:sender,transferReference:transferRef});setMessage("تم تسجيل الطلب "+r.request.reference+"، وهو قيد المراجعة. لا تُضاف النقاط أو الخطة قبل التحقق من وصول المبلغ.");setSender("");setTransferRef("");const mine=await api<{requests:any[]}>("GET","/api/bank-transfer/my-requests");setRequests(mine.requests);}catch(e:any){setMessage(e?.code==="bank_transfer_unavailable"?"التحويل البنكي غير مفعّل حالياً.":e?.code==="pending_request_exists"?"لديك طلب قيد المراجعة بالفعل.":e?.code==="transfer_reference_used"?"مرجع التحويل مستخدم في طلب سابق.":"تعذر تسجيل الطلب. تحقق من البيانات وحاول مجدداً.");}finally{setBusy(false);}};
 return <div className="mx-auto max-w-3xl px-4 py-8 space-y-6" dir="rtl">
  <div><Link href="/recharge" className="text-primary text-sm">← العودة للشحن</Link><h1 className="mt-3 text-2xl font-bold">التحويل البنكي</h1><p className="mt-2 text-sm text-muted-foreground">سجّل طلبك بعد تنفيذ التحويل. تتم مراجعة العملية يدوياً، ولا يتم تفعيل أي شراء تلقائياً عند إرسال الطلب.</p></div>
  {!user?<section className={box}><p className="font-semibold">سجّل الدخول للمتابعة</p><Link href="/login" className="mt-3 inline-flex text-primary underline">تسجيل الدخول</Link></section>:!config?.enabled||!config.bank?<section className={box}><p className="font-semibold">التحويل البنكي غير متاح حالياً</p><p className="mt-2 text-sm text-muted-foreground">سيظهر هذا الخيار بعد اعتماد ولي الأمر لبيانات حساب التحصيل وإعدادها بأمان في الخادم.</p></section>:<section className={box+" space-y-4"}>
   <h2 className="font-bold">بيانات التحويل المعتمدة</h2><div className="grid gap-3 sm:grid-cols-2 text-sm"><div><span className="text-muted-foreground">البنك</span><p className="font-semibold">{config.bank.bankName}</p></div><div><span className="text-muted-foreground">المستفيد</span><p className="font-semibold">{config.bank.beneficiary}</p></div><div className="sm:col-span-2"><span className="text-muted-foreground">IBAN</span><p dir="ltr" className="font-mono break-all">{config.bank.iban}</p></div>{config.bank.swift&&<div><span className="text-muted-foreground">SWIFT</span><p dir="ltr">{config.bank.swift}</p></div>}</div>{config.bank.instructions&&<p className="rounded-xl bg-secondary/40 p-3 text-sm">{config.bank.instructions}</p>}
   <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">نوع الطلب<select className={inp+" mt-1"} value={kind} onChange={e=>{const v=e.target.value as "points"|"plan";setKind(v);setItem(v==="points"?packages[0].id:plans[0].id);}}><option value="points">شحن نقاط</option><option value="plan">اشتراك</option></select></label><label className="text-sm">الباقة<select className={inp+" mt-1"} value={item} onChange={e=>setItem(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label></div>
   <div className="rounded-xl bg-primary/10 p-4"><span className="text-sm text-muted-foreground">المبلغ المطلوب</span><p className="text-2xl font-bold">{amount.toFixed(2)} {config.bank.currency}</p></div>
   <label className="block text-sm">اسم صاحب التحويل<input className={inp+" mt-1"} value={sender} onChange={e=>setSender(e.target.value)} maxLength={100}/></label><label className="block text-sm">الرقم المرجعي للتحويل<input className={inp+" mt-1"} dir="ltr" value={transferRef} onChange={e=>setTransferRef(e.target.value)} maxLength={100} placeholder="Transaction reference"/></label>
   <p className="text-xs text-muted-foreground">لا تكتب رقم البطاقة أو كلمة المرور أو رمز التحقق. استخدم الرقم المرجعي للعملية فقط.</p><button className={btn+" w-full"} disabled={busy} onClick={submit}>{busy?"جارٍ الإرسال…":"إرسال طلب المراجعة"}</button>
  </section>}
  {message&&<p role="status" className="rounded-xl border border-border p-3 text-sm">{message}</p>}
  {requests.length>0&&<section className={box}><h2 className="font-bold mb-3">طلباتي السابقة</h2><div className="space-y-3">{requests.map((r:any)=><div key={r.reference} className="flex flex-wrap justify-between gap-2 border-t border-border pt-3 text-sm"><div><p className="font-semibold">{r.reference}</p><p className="text-muted-foreground">{r.item_type==="points"?"شحن نقاط":"اشتراك"} · {r.item_id}</p></div><div className="text-left"><p>{r.amount} {r.currency}</p><p className={r.status==="approved"?"text-green-500":r.status==="rejected"?"text-red-500":"text-amber-500"}>{r.status==="approved"?"مقبول":r.status==="rejected"?"مرفوض":"قيد المراجعة"}</p></div></div>)}</div></section>}
 </div>;
}

export function AdminBankTransfersPage(){
 const [rows,setRows]=useState<TransferRequest[]>([]);const [status,setStatus]=useState("pending");const [busy,setBusy]=useState<number|null>(null);const [message,setMessage]=useState("");
 const load=async()=>{try{const r=await api<{requests:TransferRequest[]}>("GET","/api/admin/bank-transfer/requests?status="+status);setRows(r.requests);}catch{setMessage("تعذر تحميل الطلبات.");}};
 useEffect(()=>{load();},[status]);
 const review=async(id:number,decision:"approve"|"reject")=>{if(decision==="approve"&&!confirm("تأكدت من وصول المبلغ فعلياً إلى حساب ولي الأمر؟ لا توافق بناءً على صورة أو رسالة فقط."))return;setBusy(id);try{await api("POST",`/api/admin/bank-transfer/requests/${id}/review`,{decision});setMessage(decision==="approve"?"تم اعتماد الطلب وتفعيل المشتريات.":"تم رفض الطلب.");await load();}catch(e:any){setMessage(e?.code==="already_reviewed"?"تمت مراجعة هذا الطلب مسبقاً.":"تعذرت مراجعة الطلب.");}finally{setBusy(null);}};
 return <AdminShell title="طلبات التحويل البنكي" subtitle="مراجعة يدوية قبل إضافة النقاط أو تفعيل الاشتراكات" msg={message}><div className="space-y-4">
  <div className={box+" flex flex-wrap items-center justify-between gap-3"}><p className="text-sm text-muted-foreground">اعتمد الطلب فقط بعد مطابقة المبلغ والمرجع في حساب ولي الأمر.</p><select className={inp+" max-w-48"} value={status} onChange={e=>setStatus(e.target.value)}><option value="pending">قيد المراجعة</option><option value="approved">مقبولة</option><option value="rejected">مرفوضة</option></select></div>
  {rows.length===0?<div className={box+" text-center text-muted-foreground"}>لا توجد طلبات في هذه الحالة.</div>:rows.map(r=><article key={r.id} className={box+" space-y-3"}><div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">{r.reference} · @{r.username}</p><p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("ar-AE")}</p></div><span className="font-bold">{Number(r.amount).toFixed(2)} {r.currency}</span></div><div className="grid gap-2 text-sm sm:grid-cols-2"><p>النوع: {r.item_type==="points"?"نقاط":"اشتراك"} / {r.item_id}</p><p>اسم المحوّل: {r.sender_name}</p><p className="sm:col-span-2">مرجع التحويل: <b dir="ltr">{r.transfer_reference}</b></p></div>{r.review_note&&<p className="text-sm text-muted-foreground">ملاحظة: {r.review_note}</p>}{status==="pending"&&<div className="flex gap-2"><button className={btn} disabled={busy===r.id} onClick={()=>review(r.id,"approve")}>تأكيد وصول المبلغ واعتماد</button><button className={btn2} disabled={busy===r.id} onClick={()=>review(r.id,"reject")}>رفض</button></div>}</article>)}
 </div></AdminShell>;
}