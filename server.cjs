require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const { MongoClient, ServerApiVersion } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: '*' }));
app.use(express.json());

// ================= MONGODB =================
const uri =
  process.env.MONGODB_URI ||
  "mongodb+srv://satool_admin:<db_password>@satools.a0enlnp.mongodb.net/?appName=SaTools";

let db;
let client;

const SALT_ROUNDS = 10;

// 🔐 Admin credentials
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD_HASH = bcrypt.hashSync('Saeed@Alkaabi', SALT_ROUNDS);

// ================= CONNECT DB =================
async function connectDB() {
  try {
    client = new MongoClient(uri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true
      }
    });

    await client.connect();
    db = client.db('satool_db');

    console.log('✅ MongoDB Connected');

    const collections = [
      'chat_messages',
      'private_messages',
      'community_tools',
      'users',
      'recharge_codes',
      'tools'
    ];

    for (const col of collections) {
      try {
        await db.createCollection(col);
      } catch (e) {}

    }

    console.log('✅ Collections ready');

  } catch (err) {
    console.error('❌ DB Error:', err.message);
  }
}

// ================= TOOLS =================
app.get('/api/tools', async (req, res) => {
  try {
    const tools = await db.collection('tools').find({}).toArray();
    res.json(tools);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= BUY TOOL =================
app.post('/api/tools/:id/buy', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, userName } = req.body;

    const tool = await db.collection('tools').findOne({ id: parseInt(id) });
    if (!tool) return res.status(404).json({ error: 'Tool not found' });

    await db.collection('tools').updateOne(
      { id: parseInt(id) },
      {
        $inc: { purchases: 1 },
        $push: {
          purchasedBy: {
            userId,
            userName,
            date: new Date().toISOString()
          }
        }
      }
    );

    await db.collection('users').updateOne(
      { id: userId },
      { $inc: { points: -tool.pointsCost } }
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= CHAT =================
app.get('/api/chat/messages/:channel', async (req, res) => {
  try {
    const messages = await db
      .collection('chat_messages')
      .find({ channel: req.params.channel })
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
    const message = {
      ...req.body,
      timestamp: new Date().toISOString()
    };

    await db.collection('chat_messages').insertOne(message);
    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= REGISTER =================
app.post('/api/register', async (req, res) => {
  try {
    const { username, password, displayName } = req.body;

    const exists = await db.collection('users').findOne({ username });
    if (exists) {
      return res.status(400).json({ error: 'Username exists' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = {
      id: Date.now(),
      username,
      password: hashedPassword,
      role: 'user',
      points: 100,
      displayName: displayName || username,
      createdAt: new Date().toISOString()
    };

    await db.collection('users').insertOne(newUser);

    res.json({
      success: true,
      user: {
        id: newUser.id,
        username,
        role: newUser.role,
        points: newUser.points,
        displayName: newUser.displayName
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= LOGIN =================
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // 🔑 ADMIN LOGIN
    if (username === ADMIN_USERNAME) {
      let admin = await db.collection('users').findOne({ username });

      if (!admin) {
        admin = {
          id: 1,
          username: ADMIN_USERNAME,
          password: ADMIN_PASSWORD_HASH,
          role: 'admin',
          points: 999999,
          displayName: 'Administrator'
        };

        await db.collection('users').insertOne(admin);
      }

      const ok = bcrypt.compareSync(password, admin.password);

      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      return res.json({
        success: true,
        token: 'admin-token',
        user: {
          id: admin.id,
          username: admin.username,
          role: admin.role,
          points: admin.points,
          displayName: admin.displayName
        }
      });
    }

    // 👤 NORMAL USER
    const user = await db.collection('users').findOne({ username });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({
      success: true,
      token: 'user-token',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        points: user.points,
        displayName: user.displayName
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= STATIC FRONTEND =================
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ================= START =================
connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🔑 Admin password: Saeed@Alkaabi`);
  });
});
