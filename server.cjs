require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { MongoClient } = require('mongodb');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

// ========== البيئة ==========
const uri = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'satool_super_secret_key_2025';

// ========== Middleware ==========
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// خدمة الملفات الثابتة من مجلد dist (بناء frontend)
app.use(express.static(path.join(__dirname, 'dist')));

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

let db;
let client;

// ========== Database Connection ==========
async function connectDB() {
    try {
        if (!uri) {
            console.log('⚠️ No MongoDB URI provided, using in-memory mode');
            return;
        }
        
        client = new MongoClient(uri);
        await client.connect();
        db = client.db('satool_db');
        console.log('✅ Connected to MongoDB Atlas');
        
        // إنشاء index بشكل آمن
        try {
            await db.collection('users').createIndex({ username: 1 }, { unique: true });
            console.log('📁 Created index on users.username');
        } catch (err) {
            console.log('ℹ️ Index already exists or duplicate data');
        }
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        console.log('⚠️ Continuing with in-memory mode');
        db = null;
    }
}

// ========== Middleware ==========
function auth(req, res, next) {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Unauthorized' });
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}

function adminOnly(req, res, next) {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
}

// ========== بيانات وهمية (في حال عدم وجود قاعدة بيانات) ==========
let inMemoryUsers = [
    {
        id: 1,
        username: 'admin',
        password: '$2a$10$N9qo8uLOickgx2ZMRZoMy.Mqr4K9jQpYlZqWqZqWqZqWqZqWqZqW', // admin123
        displayName: 'Administrator',
        points: 999999,
        role: 'admin',
        createdAt: new Date().toISOString()
    }
];

const inMemoryTools = [
    { id: 1, name: 'Port Scanner', slug: 'port-scanner', description: 'Scan open ports', category: 'network' },
    { id: 2, name: 'Hash Generator', slug: 'hash-generator', description: 'Generate MD5/SHA hashes', category: 'encryption' }
];

// ========== Socket.IO ==========
io.on('connection', (socket) => {
    console.log('✅ User connected via Socket.IO');
    socket.on('disconnect', () => {
        console.log('❌ User disconnected');
    });
});

// ========== Test API ==========
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!', mongodb: !!db, timestamp: new Date().toISOString() });
});

// ========== Auth APIs ==========
app.post('/api/register', async (req, res) => {
    try {
        console.log('📝 Register attempt:', req.body.username);
        const { username, password, displayName } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Missing fields' });
        }
        
        // التحقق من وجود المستخدم
        let existingUser = null;
        
        if (db) {
            const users = db.collection('users');
            existingUser = await users.findOne({ username });
        } else {
            existingUser = inMemoryUsers.find(u => u.username === username);
        }
        
        if (existingUser) {
            return res.status(400).json({ error: 'Username exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = {
            id: Date.now(),
            username,
            password: hashedPassword,
            displayName: displayName || username,
            points: 100,
            role: 'user',
            createdAt: new Date().toISOString()
        };
        
        if (db) {
            await db.collection('users').insertOne(newUser);
        } else {
            inMemoryUsers.push(newUser);
        }
        
        const token = jwt.sign(
            { userId: newUser.id, username: newUser.username, role: newUser.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        const { password: _, ...safeUser } = newUser;
        res.json({ success: true, user: safeUser, token });
        
    } catch (err) {
        console.error('❌ Register error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        console.log('🔐 Login attempt:', req.body.username);
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }
        
        // حساب admin ثابت دائماً (حتى لو فشلت قاعدة البيانات)
        if (username === 'admin' && password === 'admin123') {
            console.log('✅ Admin login successful (hardcoded)');
            const token = jwt.sign(
                { userId: 1, username: 'admin', role: 'admin' },
                JWT_SECRET,
                { expiresIn: '30d' }
            );
            
            return res.json({
                success: true,
                token: token,
                user: {
                    id: 1,
                    username: 'admin',
                    displayName: 'Administrator',
                    role: 'admin',
                    points: 999999,
                    email: 'admin@satool.com'
                }
            });
        }
        
        // البحث في قاعدة البيانات أو الذاكرة
        let user = null;
        
        if (db) {
            const users = db.collection('users');
            user = await users.findOne({ username });
        } else {
            user = inMemoryUsers.find(u => u.username === username);
        }
        
        if (!user) {
            console.log('❌ User not found:', username);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            console.log('❌ Invalid password for:', username);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        const { password: _, ...safeUser } = user;
        console.log('✅ Login successful:', username);
        res.json({ success: true, user: safeUser, token });
        
    } catch (err) {
        console.error('❌ Login error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/me', auth, async (req, res) => {
    try {
        let user = null;
        
        if (db) {
            const users = db.collection('users');
            user = await users.findOne({ id: req.user.userId });
        } else {
            user = inMemoryUsers.find(u => u.id === req.user.userId);
        }
        
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const { password, ...safeUser } = user;
        res.json(safeUser);
        
    } catch (err) {
        console.error('❌ /api/me error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Points APIs ==========
app.post('/api/add-points', auth, async (req, res) => {
    try {
        const { amount } = req.body;
        
        if (db) {
            const users = db.collection('users');
            const user = await users.findOne({ id: req.user.userId });
            if (!user) return res.status(404).json({ error: 'User not found' });
            const newPoints = (user.points || 0) + amount;
            await users.updateOne({ id: req.user.userId }, { $set: { points: newPoints } });
            res.json({ success: true, points: newPoints });
        } else {
            const user = inMemoryUsers.find(u => u.id === req.user.userId);
            if (!user) return res.status(404).json({ error: 'User not found' });
            user.points = (user.points || 0) + amount;
            res.json({ success: true, points: user.points });
        }
        
    } catch (err) {
        console.error('❌ /api/add-points error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/remove-points', auth, async (req, res) => {
    try {
        const { amount } = req.body;
        
        if (db) {
            const users = db.collection('users');
            const user = await users.findOne({ id: req.user.userId });
            if (!user) return res.status(404).json({ error: 'User not found' });
            if ((user.points || 0) < amount) return res.status(400).json({ error: 'Insufficient points' });
            const newPoints = (user.points || 0) - amount;
            await users.updateOne({ id: req.user.userId }, { $set: { points: newPoints } });
            res.json({ success: true, points: newPoints });
        } else {
            const user = inMemoryUsers.find(u => u.id === req.user.userId);
            if (!user) return res.status(404).json({ error: 'User not found' });
            if ((user.points || 0) < amount) return res.status(400).json({ error: 'Insufficient points' });
            user.points = (user.points || 0) - amount;
            res.json({ success: true, points: user.points });
        }
        
    } catch (err) {
        console.error('❌ /api/remove-points error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Users APIs (Admin only) ==========
app.get('/api/users', auth, adminOnly, async (req, res) => {
    try {
        let users;
        
        if (db) {
            users = await db.collection('users').find({}).toArray();
        } else {
            users = inMemoryUsers;
        }
        
        const safeUsers = users.map(({ password, ...rest }) => rest);
        res.json(safeUsers);
        
    } catch (err) {
        console.error('❌ /api/users error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Tools APIs ==========
app.get('/api/tools', async (req, res) => {
    try {
        let tools;
        
        if (db) {
            tools = await db.collection('tools').find({}).toArray();
        } else {
            tools = inMemoryTools;
        }
        
        res.json(tools);
        
    } catch (err) {
        console.error('❌ /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/tools', auth, adminOnly, async (req, res) => {
    try {
        const newTool = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        
        if (db) {
            await db.collection('tools').insertOne(newTool);
        } else {
            inMemoryTools.push(newTool);
        }
        
        res.json({ success: true, tool: newTool });
        
    } catch (err) {
        console.error('❌ POST /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/tools/:id', auth, adminOnly, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        if (db) {
            await db.collection('tools').deleteOne({ id });
        } else {
            const index = inMemoryTools.findIndex(t => t.id === id);
            if (index !== -1) inMemoryTools.splice(index, 1);
        }
        
        res.json({ success: true });
        
    } catch (err) {
        console.error('❌ DELETE /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Chat APIs ==========
app.get('/api/chat-messages', async (req, res) => {
    try {
        let messages = [];
        
        if (db) {
            messages = await db.collection('messages').find({}).sort({ createdAt: -1 }).limit(100).toArray();
            messages = messages.reverse();
        }
        
        res.json(messages);
        
    } catch (err) {
        console.error('❌ /api/chat-messages error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/chat-messages', auth, async (req, res) => {
    try {
        console.log('📩 Incoming message:', req.body);
        
        const newMessage = {
            ...req.body,
            id: Date.now(),
            createdAt: new Date().toISOString()
        };
        
        if (db) {
            await db.collection('messages').insertOne(newMessage);
        }
        
        io.emit('newMessage', newMessage);
        res.json({ success: true, message: newMessage });
        
    } catch (err) {
        console.error('❌ POST /api/chat-messages error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Recharge Codes APIs ==========
app.get('/api/recharge-codes', auth, adminOnly, async (req, res) => {
    try {
        let codes = [];
        
        if (db) {
            codes = await db.collection('recharge_codes').find({}).toArray();
        }
        
        res.json(codes);
        
    } catch (err) {
        console.error('❌ /api/recharge-codes error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/recharge-codes', auth, adminOnly, async (req, res) => {
    try {
        const newCodes = req.body.codes.map(c => ({
            ...c,
            id: Date.now() + Math.random(),
            used: false,
            createdAt: new Date().toISOString()
        }));
        
        if (db) {
            await db.collection('recharge_codes').insertMany(newCodes);
        }
        
        res.json({ success: true, codes: newCodes });
        
    } catch (err) {
        console.error('❌ POST /api/recharge-codes error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/redeem-code', auth, async (req, res) => {
    try {
        const { code } = req.body;
        
        if (!db) {
            return res.status(400).json({ error: 'Database not available' });
        }
        
        const codes = db.collection('recharge_codes');
        const foundCode = await codes.findOne({ code, used: false });
        
        if (!foundCode) return res.status(400).json({ error: 'Invalid code' });
        if (foundCode.expiresAt && new Date(foundCode.expiresAt) < new Date()) {
            return res.status(400).json({ error: 'Code expired' });
        }
        
        await codes.updateOne({ code }, { $set: { used: true, usedBy: req.user.userId, usedAt: new Date().toISOString() } });
        
        if (foundCode.type === 'points') {
            const users = db.collection('users');
            const user = await users.findOne({ id: req.user.userId });
            await users.updateOne({ id: req.user.userId }, { $set: { points: (user.points || 0) + foundCode.value } });
            res.json({ success: true, message: `Added ${foundCode.value} points` });
        } else {
            res.json({ success: true, message: `Plan ${foundCode.planName} activated` });
        }
        
    } catch (err) {
        console.error('❌ /api/redeem-code error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== إرجاع ملف index.html لأي مسار آخر (SPA) ==========
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ========== Error Handlers ==========
process.on('uncaughtException', (err) => {
    console.error('🔥 UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (err) {
    console.error('💥 UNHANDLED REJECTION:', err);
});

// ========== Start Server ==========
connectDB().then(() => {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`✅ Socket.IO ready`);
        console.log(`📝 Login with: admin / admin123`);
    });
});