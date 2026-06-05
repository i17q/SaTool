require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { MongoClient, ServerApiVersion } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: '*' }));
app.use(express.json());

// ✅ رابط MongoDB الخاص بك (ضع كلمة المرور الصحيحة)
const uri = "mongodb+srv://satool_admin:<db_password>@satools.a0enlnp.mongodb.net/?appName=SaTools";

// استبدل <db_password> بكلمة المرور الحقيقية
// مثال: const uri = "mongodb+srv://satool_admin:123456@satools.a0enlnp.mongodb.net/?appName=SaTools";

const JWT_SECRET = process.env.JWT_SECRET || 'satool_secret_key_2025';

let db;
let client;

async function connectDB() {
    try {
        client = new MongoClient(uri, {
            serverApi: {
                version: ServerApiVersion.v1,
                strict: true,
                deprecationErrors: true,
            }
        });
        
        await client.connect();
        db = client.db('satool_db');
        console.log('✅ Connected to MongoDB Atlas');
        
        // التأكد من وجود المجموعات
        const tools = db.collection('tools');
        const toolsCount = await tools.countDocuments();
        
        if (toolsCount === 0) {
            // إضافة أدوات افتراضية
            await tools.insertMany([
                { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        return response.json()\n    except:\n        return {"error": "حدث خطأ"}`, pointsCost: 0, createdAt: new Date() },
                { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", code: `import dns.resolver\n\ndef dns_lookup(domain):\n    answers = dns.resolver.resolve(domain, 'A')\n    return [str(r) for r in answers]`, pointsCost: 0, createdAt: new Date() },
                { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", code: `import subprocess\n\ndef ping(host):\n    result = subprocess.run(['ping', '-c', '4', host], capture_output=True)\n    return result.stdout.decode()`, pointsCost: 0, createdAt: new Date() }
            ]);
            console.log('✅ Added default tools');
        }
        
        // التأكد من وجود مستخدم admin
        const users = db.collection('users');
        const adminExists = await users.findOne({ username: 'admin' });
        if (!adminExists) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await users.insertOne({
                id: 1,
                username: 'admin',
                password: hashedPassword,
                role: 'admin',
                points: 999999,
                displayName: 'Administrator',
                createdAt: new Date()
            });
            console.log('✅ Added admin user');
        }
        
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    }
}

// Middleware للتحقق من المدير
function authAdmin(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}

// ========== APIs ==========

// جلب جميع الأدوات (للكل)
app.get('/api/tools', async (req, res) => {
    try {
        const tools = db.collection('tools');
        const allTools = await tools.find({}).toArray();
        res.json(allTools);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// إضافة أداة جديدة (للمدير فقط)
app.post('/api/tools', authAdmin, async (req, res) => {
    try {
        const tools = db.collection('tools');
        const newTool = {
            ...req.body,
            id: Date.now(),
            createdAt: new Date()
        };
        await tools.insertOne(newTool);
        res.json({ success: true, tool: newTool });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// حذف أداة (للمدير فقط)
app.delete('/api/tools/:id', authAdmin, async (req, res) => {
    try {
        const tools = db.collection('tools');
        const id = parseInt(req.params.id);
        await tools.deleteOne({ id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// تسجيل الدخول
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = db.collection('users');
        
        const user = await users.findOne({ username });
        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        const { password: _, ...safeUser } = user;
        res.json({ success: true, token, user: safeUser });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// تسجيل مستخدم جديد
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, displayName } = req.body;
        const users = db.collection('users');
        
        const existing = await users.findOne({ username });
        if (existing) {
            return res.status(400).json({ success: false, error: 'Username exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: Date.now(),
            username,
            password: hashedPassword,
            role: 'user',
            points: 100,
            displayName: displayName || username,
            createdAt: new Date()
        };
        
        await users.insertOne(newUser);
        
        const token = jwt.sign(
            { userId: newUser.id, username: newUser.username, role: newUser.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        const { password: _, ...safeUser } = newUser;
        res.json({ success: true, token, user: safeUser });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// الحصول على بيانات المستخدم
app.get('/api/me', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const users = db.collection('users');
        const user = await users.findOne({ id: decoded.userId });
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const { password, ...safeUser } = user;
        res.json(safeUser);
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// إضافة نقاط
app.post('/api/add-points', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const { amount } = req.body;
        const users = db.collection('users');
        
        await users.updateOne(
            { id: decoded.userId },
            { $inc: { points: amount } }
        );
        
        const updated = await users.findOne({ id: decoded.userId });
        res.json({ success: true, points: updated?.points });
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// حذف نقاط
app.post('/api/remove-points', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const { amount } = req.body;
        const users = db.collection('users');
        
        await users.updateOne(
            { id: decoded.userId },
            { $inc: { points: -amount } }
        );
        
        const updated = await users.findOne({ id: decoded.userId });
        res.json({ success: true, points: updated?.points });
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// ========== تشغيل الخادم ==========
connectDB().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`✅ MongoDB connected`);
        console.log(`📝 Login: admin / admin123`);
    });
});