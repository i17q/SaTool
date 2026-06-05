require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: '*' }));
app.use(express.json());

// ✅ خدمة الملفات الثابتة مع الـ MIME types الصحيحة
app.use(express.static(path.join(__dirname, 'dist'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css');
    } else if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    }
  }
}));

// API تسجيل الدخول
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === 'admin' && password === 'admin123') {
    return res.json({
      success: true,
      token: 'admin-token-' + Date.now(),
      user: {
        id: 1,
        username: 'admin',
        role: 'admin',
        points: 999999,
        displayName: 'Administrator'
      }
    });
  }
  
  if (username === 'user' && password === 'user123') {
    return res.json({
      success: true,
      token: 'user-token-' + Date.now(),
      user: {
        id: 2,
        username: 'user',
        role: 'user',
        points: 100,
        displayName: 'User'
      }
    });
  }
  
  res.status(401).json({ success: false, error: 'Invalid credentials' });
});

// API التسجيل
app.post('/api/register', (req, res) => {
  const { username, password, displayName } = req.body;
  
  res.json({
    success: true,
    token: 'new-user-token-' + Date.now(),
    user: {
      id: Date.now(),
      username,
      role: 'user',
      points: 100,
      displayName: displayName || username
    }
  });
});

// إرجاع index.html لأي مسار آخر (لـ SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Login: admin / admin123`);
});