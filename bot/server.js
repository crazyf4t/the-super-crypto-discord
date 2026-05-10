import express from 'express';
import cors from 'cors';
import { createClient } from 'redis';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory store (use Redis in production)
let trendingData = {
  updatedAt: null,
  totalMessages: 0,
  totalWords: 0,
  trending: [],
  lastMessages: []
};

// GET /api/trending — dashboard fetches this
app.get('/api/trending', (req, res) => {
  res.json(trendingData);
});

// POST /api/update — bot pushes data here
app.post('/api/update', (req, res) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== process.env.RAPID_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  trendingData = req.body;
  console.log(`✅ Updated at ${new Date().toISOString()} — ${trendingData.totalMessages} messages`);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`📊 Dashboard API running on port ${PORT}`);
});