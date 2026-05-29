require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { MongoClient } = require('mongodb');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const PORT = process.env.PORT || 3002;

// ========== البيئة ==========
const uri = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;

if (!uri || !JWT_SECRET) {
    console.error('❌ Missing MONGODB_URI or JWT_SECRET in .env');
    process.exit(1);
}

// ========== Middleware ==========
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

let db;
let client;

// ========== Database Connection ==========
async function connectDB() {
    try {
        client = new MongoClient(uri);
        await client.connect();
        db = client.db('satool_db');
        console.log('✅ Connected to MongoDB Atlas');
        
        // إنشاء index بشكل آمن (يتجنب الخطأ)
        try {
            await db.collection('users').createIndex({ username: 1 }, { unique: true });
            console.log('📁 Created index on users.username');
        } catch (err) {
            console.log('ℹ️ Index already exists or duplicate data');
        }
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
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

// ========== Socket.IO ==========
io.on('connection', (socket) => {
    console.log('✅ User connected via Socket.IO');
    socket.on('disconnect', () => {
        console.log('❌ User disconnected');
    });
});

// ========== Test API ==========
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!', mongodb: !!db });
});

// ========== Auth APIs ==========
app.post('/api/register', async (req, res) => {
    try {
        console.log('📝 Register attempt:', req.body.username);
        const { username, password, displayName } = req.body;
        if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
        
        const users = db.collection('users');
        const existing = await users.findOne({ username });
        if (existing) return res.status(400).json({ error: 'Username exists' });
        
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
        
        await users.insertOne(newUser);
        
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
        const users = db.collection('users');
        const user = await users.findOne({ username });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(401).json({ error: 'Invalid credentials' });
        
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        const { password: _, ...safeUser } = user;
        res.json({ success: true, user: safeUser, token });
    } catch (err) {
        console.error('❌ Login error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/me', auth, async (req, res) => {
    try {
        const users = db.collection('users');
        const user = await users.findOne({ id: req.user.userId });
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
        const users = db.collection('users');
        const user = await users.findOne({ id: req.user.userId });
        if (!user) return res.status(404).json({ error: 'User not found' });
        const newPoints = (user.points || 0) + amount;
        await users.updateOne({ id: req.user.userId }, { $set: { points: newPoints } });
        res.json({ success: true, points: newPoints });
    } catch (err) {
        console.error('❌ /api/add-points error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/remove-points', auth, async (req, res) => {
    try {
        const { amount } = req.body;
        const users = db.collection('users');
        const user = await users.findOne({ id: req.user.userId });
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.points < amount) return res.status(400).json({ error: 'Insufficient points' });
        const newPoints = user.points - amount;
        await users.updateOne({ id: req.user.userId }, { $set: { points: newPoints } });
        res.json({ success: true, points: newPoints });
    } catch (err) {
        console.error('❌ /api/remove-points error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Users APIs (Admin only) ==========
app.get('/api/users', auth, adminOnly, async (req, res) => {
    try {
        const users = db.collection('users');
        const allUsers = await users.find({}).toArray();
        const safeUsers = allUsers.map(({ password, ...rest }) => rest);
        res.json(safeUsers);
    } catch (err) {
        console.error('❌ /api/users error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Tools APIs ==========
app.get('/api/tools', async (req, res) => {
    try {
        const tools = db.collection('tools');
        const allTools = await tools.find({}).toArray();
        res.json(allTools);
    } catch (err) {
        console.error('❌ /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/tools', auth, adminOnly, async (req, res) => {
    try {
        const tools = db.collection('tools');
        const newTool = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        await tools.insertOne(newTool);
        res.json({ success: true, tool: newTool });
    } catch (err) {
        console.error('❌ POST /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/tools/:id', auth, adminOnly, async (req, res) => {
    try {
        const tools = db.collection('tools');
        await tools.deleteOne({ id: parseInt(req.params.id) });
        res.json({ success: true });
    } catch (err) {
        console.error('❌ DELETE /api/tools error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ========== Chat APIs ==========
app.get('/api/chat-messages', async (req, res) => {
    try {
        const messages = db.collection('messages');
        const allMessages = await messages.find({}).sort({ createdAt: -1 }).limit(100).toArray();
        res.json(allMessages.reverse());
    } catch (err) {
        console.error('❌ /api/chat-messages error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/chat-messages', auth, async (req, res) => {
    try {
        console.log('📩 Incoming message:', req.body);
        const messages = db.collection('messages');
        const newMessage = {
            ...req.body,
            id: Date.now(),
            createdAt: new Date().toISOString()
        };
        await messages.insertOne(newMessage);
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
        const codes = db.collection('recharge_codes');
        const allCodes = await codes.find({}).toArray();
        res.json(allCodes);
    } catch (err) {
        console.error('❌ /api/recharge-codes error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/recharge-codes', auth, adminOnly, async (req, res) => {
    try {
        const codes = db.collection('recharge_codes');
        const newCodes = req.body.codes.map(c => ({
            ...c,
            id: Date.now() + Math.random(),
            createdAt: new Date().toISOString()
        }));
        await codes.insertMany(newCodes);
        res.json({ success: true, codes: newCodes });
    } catch (err) {
        console.error('❌ POST /api/recharge-codes error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/redeem-code', auth, async (req, res) => {
    try {
        const { code } = req.body;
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

// ========== Error Handlers ==========
process.on('uncaughtException', (err) => {
    console.error('🔥 UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (err) => {
    console.error('💥 UNHANDLED REJECTION:', err);
});

// ========== Start Server ==========
connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`✅ Socket.IO ready`);
    });
});