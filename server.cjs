require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { MongoClient, ServerApiVersion } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: '*' }));
app.use(express.json());

// رابط MongoDB (استبدل <db_password> بكلمة المرور)
const uri = process.env.MONGODB_URI || "mongodb+srv://satool_admin:<db_password>@satools.a0enlnp.mongodb.net/?appName=SaTools";

let db;
let client;

async function connectDB() {
    try {
        client = new MongoClient(uri, {
            serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
        });
        await client.connect();
        db = client.db('satool_db');
        console.log('✅ Connected to MongoDB');
        
        // إنشاء المجموعات إذا لم توجد
        await db.createCollection('chat_messages');
        await db.createCollection('community_tools');
        console.log('✅ Collections ready');
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
    }
}

// ========== API الشات ==========
// جلب رسائل الشات (للكل)
app.get('/api/chat/messages/:channel', async (req, res) => {
    try {
        const { channel } = req.params;
        const messages = await db.collection('chat_messages')
            .find({ channel })
            .sort({ timestamp: -1 })
            .limit(100)
            .toArray();
        res.json(messages.reverse());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// إرسال رسالة جديدة
app.post('/api/chat/messages', async (req, res) => {
    try {
        const message = { ...req.body, timestamp: new Date().toISOString() };
        await db.collection('chat_messages').insertOne(message);
        res.json({ success: true, message });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// حذف رسالة (للمدير فقط)
app.delete('/api/chat/messages/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('chat_messages').deleteOne({ id: parseInt(id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API أدوات المجتمع ==========
// جلب جميع الأدوات
app.get('/api/community-tools', async (req, res) => {
    try {
        const tools = await db.collection('community_tools').find({}).toArray();
        res.json(tools);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// إضافة أداة جديدة
app.post('/api/community-tools', async (req, res) => {
    try {
        const tool = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        await db.collection('community_tools').insertOne(tool);
        res.json({ success: true, tool });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// شراء أداة
app.post('/api/community-tools/:id/buy', async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, userName } = req.body;
        
        await db.collection('community_tools').updateOne(
            { id: parseInt(id) },
            { $push: { purchasedBy: { userId, userName, date: new Date().toISOString() } } }
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// حذف أداة
app.delete('/api/community-tools/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('community_tools').deleteOne({ id: parseInt(id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// خدمة الملفات الثابتة
app.use(express.static(path.join(__dirname, 'dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.css')) res.setHeader('Content-Type', 'text/css');
        if (filePath.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript');
    }
}));

// API تسجيل الدخول
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
        return res.json({ success: true, token: 'admin-token', user: { id: 1, username: 'admin', role: 'admin', points: 999999 } });
    }
    if (username === 'user' && password === 'user123') {
        return res.json({ success: true, token: 'user-token', user: { id: 2, username: 'user', role: 'user', points: 100 } });
    }
    res.status(401).json({ success: false });
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

connectDB().then(() => {
    app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server running on port ${PORT}`));
});