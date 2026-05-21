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
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.log(err));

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
   JWT SECRET
========================= */

const SECRET = 'SUPER_SECRET_KEY';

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

        const exists = await User.findOne({ username });

        if (exists) {
            return res.status(400).json({
                error: 'اسم المستخدم مستخدم مسبقاً'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            username,
            email,
            password: hashedPassword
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

        const user = await User.findOne({ username });

        if (!user) {
            return res.status(401).json({
                error: 'الحساب غير موجود'
            });
        }

        const match = await bcrypt.compare(password, user.password);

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

        res.status(401).json({
            error: 'Invalid Token'
        });

    }

}

/* =========================
   PROFILE
========================= */

app.get('/api/profile', auth, async (req, res) => {

    const user = await User.findById(req.user.id);

    res.json({

        username: user.username,
        points: user.points,
        isAdmin: user.isAdmin

    });

});

/* =========================
   ADMIN ONLY
========================= */

app.get('/api/admin', auth, (req, res) => {

    if (!req.user.isAdmin) {

        return res.status(403).json({
            error: 'Admin Only'
        });

    }

    res.json({
        success: true,
        message: 'Welcome Admin'
    });

});

/* =========================
   SERVER
========================= */

const PORT = 3002;

app.listen(PORT, () => {

    console.log(`✅ Server Running`);
    console.log(`http://localhost:${PORT}`);

});
