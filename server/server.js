require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;
const API_KEY = process.env.API_KEY;
const BASE_URL = 'https://receive-sms.com/api/v1';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// التحقق من صحة API_KEY
if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
  console.error('❌ خطأ: يرجى إدخال API_KEY صالح في ملف .env');
  process.exit(1);
}

// ==================== 1. جلب الرصيد ====================
app.get('/api/balance', async (req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/balance`, {
      headers: { 'Authorization': `Bearer ${API_KEY}` }
    });
    
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    
    const data = await response.json();
    res.json({ success: true, balance: data.balance || 0 });
  } catch (error) {
    console.error('Error fetching balance:', error);
    res.status(500).json({ success: false, error: 'فشل في جلب الرصيد' });
  }
});

// ==================== 2. جلب الدول المتاحة ====================
app.get('/api/countries', async (req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/countries`, {
      headers: { 'Authorization': `Bearer ${API_KEY}` }
    });
    
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    
    const data = await response.json();
    res.json({ success: true, countries: data.countries || [] });
  } catch (error) {
    console.error('Error fetching countries:', error);
    res.status(500).json({ success: false, error: 'فشل في جلب الدول' });
  }
});

// ==================== 3. جلب أرقامي (المستأجرة) ====================
app.get('/api/my-numbers', async (req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/numbers`, {
      headers: { 'Authorization': `Bearer ${API_KEY}` }
    });
    
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    
    const data = await response.json();
    
    const formattedNumbers = (data.numbers || []).map((item, index) => ({
      id: index + 1,
      number: item.phone_number,
      country: item.country_code,
      flag: getFlagEmoji(item.country_code),
      serviceLabel: 'رقم مستأجر',
      isActive: true,
      rentedAt: item.rented_at,
      expiresAt: item.expiration_date,
      autoRenew: item.auto_renew,
      messageCount: item.message_count,
    }));
    
    res.json({ success: true, numbers: formattedNumbers });
  } catch (error) {
    console.error('Error fetching my numbers:', error);
    res.status(500).json({ success: false, error: 'فشل في جلب أرقامك' });
  }
});

// ==================== 4. جلب الأرقام المتاحة للشراء ====================
app.get('/api/available-numbers', async (req, res) => {
  const { country = 'US', limit = 20 } = req.query;
  
  try {
    const response = await fetch(`${BASE_URL}/numbers/available?country=${country}`, {
      headers: { 'Authorization': `Bearer ${API_KEY}` }
    });

    if (!response.ok) throw new Error(`API error: ${response.status}`);

    const data = await response.json();
    
    const formattedNumbers = (data.numbers || []).slice(0, limit).map((item, index) => ({
      id: index + 1,
      number: item.phone_number,
      country: getCountryName(item.country_code),
      flag: getFlagEmoji(item.country_code),
      serviceLabel: 'متاح للشراء',
      isActive: true,
    }));
    
    res.json({ success: true, numbers: formattedNumbers });
  } catch (error) {
    console.error('Error fetching available numbers:', error);
    res.status(500).json({ success: false, error: 'فشل في جلب الأرقام المتاحة' });
  }
});

// ==================== 5. شراء رقم جديد ====================
app.post('/api/purchase-number', async (req, res) => {
  const { duration = 'month', country = 'US' } = req.body;
  
  try {
    const response = await fetch(`${BASE_URL}/numbers/purchase`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ duration, country })
    });

    const data = await response.json();
    
    if (!response.ok) {
      return res.status(response.status).json({ success: false, error: data.message || 'فشل الشراء' });
    }
    
    res.json({ 
      success: true, 
      message: data.message,
      number: data.number,
      remainingBalance: data.remaining_balance
    });
  } catch (error) {
    console.error('Error purchasing number:', error);
    res.status(500).json({ success: false, error: 'فشل في شراء الرقم' });
  }
});

// ==================== 6. جلب رسائل رقم معين ====================
app.get('/api/messages/:number', async (req, res) => {
  const { number } = req.params;
  const { limit = 20, page = 1 } = req.query;
  
  try {
    const response = await fetch(
      `${BASE_URL}/numbers/${number}/sms?limit=${limit}&page=${page}`,
      { headers: { 'Authorization': `Bearer ${API_KEY}` } }
    );

    if (!response.ok) throw new Error(`API error: ${response.status}`);

    const data = await response.json();
    
    const formattedMessages = (data.messages || []).map((msg, idx) => ({
      id: idx + 1,
      sender: msg.from || 'خدمة',
      message: msg.message,
      receivedAt: msg.time,
      code: extractCode(msg.message),
    }));
    
    res.json({ 
      success: true, 
      messages: formattedMessages,
      pagination: data.pagination
    });
  } catch (error) {
    console.error(`Error fetching messages for ${number}:`, error);
    res.status(500).json({ success: false, error: 'فشل في جلب الرسائل' });
  }
});

// ==================== 7. تفعيل/تعطيل التجديد التلقائي ====================
app.post('/api/auto-renew/:number', async (req, res) => {
  const { number } = req.params;
  const { enabled } = req.body;
  
  try {
    const response = await fetch(`${BASE_URL}/numbers/${number}/auto-renew`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ enabled: enabled ? 'true' : 'false' })
    });

    const data = await response.json();
    
    if (!response.ok) {
      return res.status(response.status).json({ success: false, error: data.message });
    }
    
    res.json({ success: true, message: data.message, auto_renew: data.auto_renew });
  } catch (error) {
    console.error('Error toggling auto-renew:', error);
    res.status(500).json({ success: false, error: 'فشل في تحديث التجديد التلقائي' });
  }
});

// ==================== دوال مساعدة ====================
function getFlagEmoji(countryCode) {
  const flags = {
    'US': '🇺🇸', 'GB': '🇬🇧', 'CA': '🇨🇦', 'AU': '🇦🇺',
    'DE': '🇩🇪', 'FR': '🇫🇷', 'AE': '🇦🇪', 'SA': '🇸🇦',
    'EG': '🇪🇬', 'TR': '🇹🇷', 'RU': '🇷🇺', 'IN': '🇮🇳',
    'BR': '🇧🇷', 'JP': '🇯🇵', 'KR': '🇰🇷', 'CN': '🇨🇳',
    'IT': '🇮🇹', 'ES': '🇪🇸', 'MX': '🇲🇽', 'NL': '🇳🇱'
  };
  return flags[countryCode] || '🌍';
}

function getCountryName(countryCode) {
  const names = {
    'US': 'الولايات المتحدة', 'GB': 'بريطانيا', 'CA': 'كندا',
    'DE': 'ألمانيا', 'FR': 'فرنسا', 'AE': 'الإمارات',
    'SA': 'السعودية', 'EG': 'مصر', 'TR': 'تركيا'
  };
  return names[countryCode] || countryCode;
}

function extractCode(message) {
  const patterns = [/\b(\d{4,8})\b/, /[A-Z0-9]{4,10}/];
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) return match[0];
  }
  return null;
}

// ==================== تشغيل الخادم ====================
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   ✅ Receive-SMS API Proxy يعمل الآن     ║
╠════════════════════════════════════════╣
║   📡 http://localhost:${PORT}              ║
║   🔑 API_KEY: ${API_KEY.substring(0, 10)}...    ║
╠════════════════════════════════════════╣
║   📋 نقاط النهاية المتاحة:              ║
║   GET  /api/balance                    ║
║   GET  /api/countries                  ║
║   GET  /api/my-numbers                 ║
║   GET  /api/available-numbers          ║
║   POST /api/purchase-number            ║
║   GET  /api/messages/:number           ║
║   POST /api/auto-renew/:number         ║
╚════════════════════════════════════════╝
  `);
});