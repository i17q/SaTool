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
        const collections = ['chat_messages', 'private_messages', 'community_tools', 'users', 'recharge_codes'];
        for (const col of collections) {
            try {
                await db.createCollection(col);
            } catch(e) {}
        }
        console.log('✅ Collections ready');
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
    }
}

// ========== API الشات العام ==========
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

app.post('/api/chat/messages', async (req, res) => {
    try {
        const message = { ...req.body, timestamp: new Date().toISOString() };
        await db.collection('chat_messages').insertOne(message);
        res.json({ success: true, message });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/chat/messages/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('chat_messages').deleteOne({ id: parseInt(id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API المحادثات الخاصة ==========
app.get('/api/chat/private/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const messages = await db.collection('private_messages')
            .find({ 
                $or: [
                    { fromId: parseInt(userId) },
                    { toId: parseInt(userId) }
                ]
            })
            .sort({ timestamp: -1 })
            .limit(200)
            .toArray();
        res.json(messages.reverse());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/chat/private', async (req, res) => {
    try {
        const message = { ...req.body, timestamp: new Date().toISOString(), read: false };
        await db.collection('private_messages').insertOne(message);
        res.json({ success: true, message });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API المستخدمين ==========
app.get('/api/users', async (req, res) => {
    try {
        const users = await db.collection('users').find({}).toArray();
        const safeUsers = users.map(u => ({ 
            id: u.id, 
            username: u.username, 
            displayName: u.displayName, 
            role: u.role,
            points: u.points
        }));
        res.json(safeUsers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API أدوات المجتمع ==========
app.get('/api/community-tools', async (req, res) => {
    try {
        const tools = await db.collection('community_tools').find({}).toArray();
        res.json(tools);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/community-tools', async (req, res) => {
    try {
        const tool = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        await db.collection('community_tools').insertOne(tool);
        res.json({ success: true, tool });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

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

app.delete('/api/community-tools/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('community_tools').deleteOne({ id: parseInt(id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API أكواد الشحن ==========
app.get('/api/recharge-codes', async (req, res) => {
    try {
        const codes = await db.collection('recharge_codes').find({}).toArray();
        res.json(codes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/recharge-codes', async (req, res) => {
    try {
        const code = { ...req.body, id: Date.now(), used: false, createdAt: new Date().toISOString() };
        await db.collection('recharge_codes').insertOne(code);
        res.json({ success: true, code });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/redeem-code', async (req, res) => {
    try {
        const { code, userId } = req.body;
        
        const foundCode = await db.collection('recharge_codes').findOne({ code, used: false });
        if (!foundCode) {
            return res.status(400).json({ error: 'كود غير صالح' });
        }
        
        if (new Date(foundCode.expiresAt) < new Date()) {
            return res.status(400).json({ error: 'انتهت صلاحية الكود' });
        }
        
        await db.collection('recharge_codes').updateOne(
            { code },
            { $set: { used: true, usedBy: userId, usedAt: new Date().toISOString() } }
        );
        
        await db.collection('users').updateOne(
            { id: userId },
            { $inc: { points: foundCode.points } }
        );
        
        res.json({ success: true, points: foundCode.points });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== API تسجيل الدخول والتسجيل ==========
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    const user = await db.collection('users').findOne({ username });
    if (user) {
        return res.json({ success: true, token: 'user-token', user: { id: user.id, username: user.username, role: user.role, points: user.points, displayName: user.displayName } });
    }
    
    res.status(401).json({ success: false, error: 'Invalid credentials' });
});

app.post('/api/register', async (req, res) => {
    const { username, password, displayName } = req.body;
    
    const existing = await db.collection('users').findOne({ username });
    if (existing) {
        return res.status(400).json({ success: false, error: 'Username exists' });
    }
    
    const newUser = {
        id: Date.now(),
        username,
        password,
        role: 'user',
        points: 100,
        displayName: displayName || username,
        createdAt: new Date().toISOString()
    };
    
    await db.collection('users').insertOne(newUser);
    
    res.json({ success: true, token: 'new-user-token', user: { id: newUser.id, username: newUser.username, role: newUser.role, points: newUser.points, displayName: newUser.displayName } });
});

// ========== خدمة الملفات الثابتة ==========
app.use(express.static(path.join(__dirname, 'dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.css')) res.setHeader('Content-Type', 'text/css');
        if (filePath.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript');
    }
}));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ========== تشغيل الخادم ==========
connectDB().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`✅ MongoDB connected`);
        console.log(`📝 Login: admin / admin123`);
    });
});