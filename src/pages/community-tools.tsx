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