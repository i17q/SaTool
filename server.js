const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();

app.use(express.json());
app.use(cors());

/* =========================
   DATABASE
========================= */

mongoose.connect('mongodb://127.0.0.1:27017/myapp')
.then(() => {
    console.log('✅ MongoDB Connected');
})
.catch(err => {
    console.log(err);
});

/* =========================
   USER MODEL
========================= */

const userSchema = new mongoose.Schema({

    username: {
        type: String,
        unique: true
    },

    email: String,

    password: String,

    isAdmin: {
        type: Boolean,
        default: false
    },

    points: {
        type: Number,
        default: 100
    }

});

const User = mongoose.model('User', userSchema);

/* =========================
   SECRET KEY
========================= */

const SECRET = 'SUPER_SECRET_KEY_123';

/* =========================
   CREATE ADMIN
========================= */

async function createAdmin() {

    const adminExists = await User.findOne({
        username: 'Admin'
    });

    if (!adminExists) {

        const hashedPassword = await bcrypt.hash('Admin@123', 10);

        await User.create({

            username: 'Admin',
            email: 'admin@test.com',
            password: hashedPassword,

            isAdmin: true,

            points: 999999

        });

        console.log('✅ Admin Created');

    }

}

createAdmin();

/* =========================
   AUTH MIDDLEWARE
========================= */

function auth(req, res, next) {

    const token = req.headers.authorization;

    if (!token) {

        return res.status(401).json({
            error: 'No Token'
        });

    }

    try {

        const decoded = jwt.verify(token, SECRET);

        req.user = decoded;

        next();

    } catch {

        return res.status(401).json({
            error: 'Invalid Token'
        });

    }

}

/* =========================
   REGISTER
========================= */

app.post('/api/register', async (req, res) => {

    try {

        const { username, email, password } = req.body;

        if (!username || !password) {

            return res.status(400).json({
                error: 'يرجى تعبئة جميع الحقول'
            });

        }

        const exists = await User.findOne({
            username
        });

        if (exists) {

            return res.status(400).json({
                error: 'اسم المستخدم مستخدم مسبقاً'
            });

        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({

            username,
            email,
            password: hashedPassword,

            isAdmin: false,

            points: 100

        });

        await user.save();

        res.json({

            success: true,
            message: 'تم إنشاء الحساب'

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   LOGIN
========================= */

app.post('/api/login', async (req, res) => {

    try {

        const { username, password } = req.body;

        const user = await User.findOne({
            username
        });

        if (!user) {

            return res.status(401).json({
                error: 'الحساب غير موجود'
            });

        }

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {

            return res.status(401).json({
                error: 'كلمة المرور خطأ'
            });

        }

        const token = jwt.sign({

            id: user._id,
            username: user.username,
            isAdmin: user.isAdmin

        }, SECRET, {
            expiresIn: '7d'
        });

        res.json({

            success: true,

            token,

            user: {

                username: user.username,
                isAdmin: user.isAdmin,
                points: user.points

            }

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   PROFILE
========================= */

app.get('/api/profile', auth, async (req, res) => {

    try {

        const user = await User.findById(req.user.id);

        res.json({

            username: user.username,
            points: user.points,
            isAdmin: user.isAdmin

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }


});

/* =========================
   ADD POINTS
========================= */

app.post('/api/add-points', auth, async (req, res) => {

    try {

        const { amount } = req.body;

        const user = await User.findById(req.user.id);

        user.points += amount;

        await user.save();

        res.json({

            success: true,
            points: user.points

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   BUY SYSTEM
========================= */

app.post('/api/buy', auth, async (req, res) => {

    try {

        const { price } = req.body;

        const user = await User.findById(req.user.id);

        if (user.points < price) {

            return res.status(400).json({
                error: 'النقاط غير كافية'
            });

        }

        user.points -= price;

        await user.save();

        res.json({

            success: true,

            remainingPoints: user.points

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   TRANSFER POINTS
========================= */

app.post('/api/transfer', auth, async (req, res) => {

    try {

        const { toUsername, amount } = req.body;

        const sender = await User.findById(req.user.id);

        const receiver = await User.findOne({
            username: toUsername
        });

        if (!receiver) {

            return res.status(404).json({
                error: 'المستخدم غير موجود'
            });

        }

        if (sender.points < amount) {

            return res.status(400).json({
                error: 'نقاطك غير كافية'
            });

        }

        sender.points -= amount;

        receiver.points += amount;

        await sender.save();
        await receiver.save();

        res.json({

            success: true,

            yourPoints: sender.points

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   ADMIN PANEL
========================= */

app.get('/api/admin', auth, async (req, res) => {

    try {

        if (!req.user.isAdmin) {

            return res.status(403).json({
                error: 'Admin Only'
            });

        }

        const users = await User.find();

        res.json({

            success: true,
            totalUsers: users.length,
            users

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

/* =========================
   HOME
========================= */

app.get('/', (req, res) => {

    res.json({
        status: 'Server Online ✅'
    });

});

/* =========================
   SERVER
========================= */

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {

    console.log(`✅ Server Running`);
    console.log(`http://localhost:${PORT}`);

});
