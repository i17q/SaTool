const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3002;

// رابط قاعدة البيانات MongoDB Atlas (استبدل <db_password> بكلمة المرور الحقيقية)
const uri = "mongodb+srv://satool_admin:SaTool2025@satools.a0enlnp.mongodb.net/?retryWrites=true&w=majority&appName=SaTools";

app.use(cors());
app.use(express.json());

let db;
let client;

async function connectDB() {
    try {
        console.log('⏳ Connecting to MongoDB Atlas...');
        client = new MongoClient(uri);
        await client.connect();
        db = client.db('satool_db');
        console.log('✅ Connected to MongoDB Atlas');
        
        // Create collections if they don't exist
        const collections = await db.listCollections().toArray();
        const collectionNames = collections.map(c => c.name);
        
        if (!collectionNames.includes('users')) {
            await db.createCollection('users');
            console.log('📁 Created "users" collection');
        }
        if (!collectionNames.includes('tools')) {
            await db.createCollection('tools');
            console.log('📁 Created "tools" collection');
        }
        if (!collectionNames.includes('messages')) {
            await db.createCollection('messages');
            console.log('📁 Created "messages" collection');
        }
        if (!collectionNames.includes('channels')) {
            await db.createCollection('channels');
            console.log('📁 Created "channels" collection');
        }
        if (!collectionNames.includes('notifications')) {
            await db.createCollection('notifications');
            console.log('📁 Created "notifications" collection');
        }
        if (!collectionNames.includes('projects')) {
            await db.createCollection('projects');
            console.log('📁 Created "projects" collection');
        }
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    }
}

// ==================== Test API ====================
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!', mongodb: !!db });
});

// ==================== Users APIs ====================

// Register
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, displayName } = req.body;
        if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
        
        const users = db.collection('users');
        const existing = await users.findOne({ username });
        if (existing) return res.status(400).json({ error: 'Username exists' });
        
        const newUser = {
            id: Date.now(),
            username,
            password,
            displayName: displayName || username,
            points: 100,
            role: 'user',
            createdAt: new Date().toISOString()
        };
        await users.insertOne(newUser);
        const { password: _, ...safeUser } = newUser;
        res.json({ success: true, user: safeUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = db.collection('users');
        const user = await users.findOne({ username, password });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        
        const { password: _, ...safeUser } = user;
        res.json({ success: true, user: safeUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get current user
app.get('/api/me', async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(401).json({ error: 'No userId' });
        
        const users = db.collection('users');
        const user = await users.findOne({ id: parseInt(userId) });
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const { password, ...safeUser } = user;
        res.json(safeUser);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add points
app.post('/api/add-points', async (req, res) => {
    try {
        const { userId, amount } = req.body;
        const users = db.collection('users');
        const user = await users.findOne({ id: parseInt(userId) });
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const newPoints = (user.points || 0) + amount;
        await users.updateOne({ id: parseInt(userId) }, { $set: { points: newPoints } });
        res.json({ success: true, points: newPoints });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Remove points
app.post('/api/remove-points', async (req, res) => {
    try {
        const { userId, amount } = req.body;
        const users = db.collection('users');
        const user = await users.findOne({ id: parseInt(userId) });
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.points < amount) return res.status(400).json({ error: 'Insufficient points' });
        
        const newPoints = user.points - amount;
        await users.updateOne({ id: parseInt(userId) }, { $set: { points: newPoints } });
        res.json({ success: true, points: newPoints });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all users
app.get('/api/users', async (req, res) => {
    try {
        const users = db.collection('users');
        const allUsers = await users.find({}).toArray();
        const safeUsers = allUsers.map(({ password, ...rest }) => rest);
        res.json(safeUsers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update user (admin)
app.put('/api/users/:id', async (req, res) => {
    try {
        const { displayName, points, role } = req.body;
        const users = db.collection('users');
        await users.updateOne({ id: parseInt(req.params.id) }, { $set: { displayName, points, role } });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete user (admin)
app.delete('/api/users/:id', async (req, res) => {
    try {
        const users = db.collection('users');
        await users.deleteOne({ id: parseInt(req.params.id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== Tools APIs ====================

// Get all tools
app.get('/api/tools', async (req, res) => {
    try {
        const tools = db.collection('tools');
        const allTools = await tools.find({}).toArray();
        res.json(allTools);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add tool (admin)
app.post('/api/tools', async (req, res) => {
    try {
        const tools = db.collection('tools');
        const newTool = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        await tools.insertOne(newTool);
        res.json({ success: true, tool: newTool });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete tool
app.delete('/api/tools/:id', async (req, res) => {
    try {
        const tools = db.collection('tools');
        await tools.deleteOne({ id: parseInt(req.params.id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== Chat APIs ====================

// Get chat messages
app.get('/api/chat-messages', async (req, res) => {
    try {
        const messages = db.collection('messages');
        const allMessages = await messages.find({}).sort({ createdAt: -1 }).limit(100).toArray();
        res.json(allMessages.reverse());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send chat message
app.post('/api/chat-messages', async (req, res) => {
    try {
        const messages = db.collection('messages');
        const newMessage = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
        await messages.insertOne(newMessage);
        res.json({ success: true, message: newMessage });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== Start Server ====================
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
});