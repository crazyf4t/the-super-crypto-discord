import { Client, GatewayIntentBits, ChannelType } from 'discord.js';
import axios from 'axios';

const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const RAPID_API_KEY = process.env.RAPID_API_KEY;
const CHANNEL_IDS = (process.env.CHANNEL_IDS || '').split(',').map(id => id.trim()).filter(Boolean);
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || '3600000'); // 1 hour default

// Word frequency tracking (in-memory)
const wordCount = {};
const messageLog = [];
let lastProcessedId = {};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

client.once('ready', async () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);
  
  // Fetch recent messages from all channels
  for (const channelId of CHANNEL_IDS) {
    await fetchChannelMessages(channelId);
  }
  
  console.log(`📊 Total messages processed: ${messageLog.length}`);
  console.log(`📊 Unique words tracked: ${Object.keys(wordCount).length}`);
  
  // Push to dashboard
  await pushToDashboard();
  
  // Set up recurring updates
  setInterval(async () => {
    for (const channelId of CHANNEL_IDS) {
      await fetchNewMessages(channelId);
    }
    await pushToDashboard();
  }, POLL_INTERVAL);
});

async function fetchChannelMessages(channelId) {
  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel || channel.type !== ChannelType.GuildText) {
      console.log(`Channel ${channelId} not found or not text channel`);
      return;
    }

    // Fetch last 100 messages
    const messages = await channel.messages.fetch({ limit: 100 });
    lastProcessedId[channelId] = messages.first()?.id;

    processMessages(messages, channelId);
    console.log(`Fetched ${messages.size} messages from #${channel.name}`);
  } catch (err) {
    console.error(`Error fetching channel ${channelId}:`, err.message);
  }
}

async function fetchNewMessages(channelId) {
  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel) return;

    const options = { limit: 50 };
    if (lastProcessedId[channelId]) {
      options.after = lastProcessedId[channelId];
    }

    const messages = await channel.messages.fetch(options);
    if (messages.size > 0) {
      processMessages(messages, channelId);
      lastProcessedId[channelId] = messages.first().id;
      console.log(`New messages from #${channel.name}: ${messages.size}`);
    }
  } catch (err) {
    console.error(`Error fetching new messages from ${channelId}:`, err.message);
  }
}

function processMessages(messages, channelId) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can',
    'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
    'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'its', 'our', 'their',
    'what', 'which', 'who', 'whom', 'whose', 'when', 'where', 'why', 'how',
    'not', 'no', 'nor', 'so', 'yet', 'both', 'each', 'few', 'more', 'most', 'other',
    'some', 'such', 'only', 'own', 'same', 'than', 'too', 'very', 'just', 'also',
    'now', 'here', 'there', 'then', 'once', 'if', 'or', 'about', 'after', 'before',
    'between', 'into', 'through', 'during', 'because', 'while', 'although',
    'it', "it's", 'its', "i'm", 'im', 'thats', "that's", 'youre', "you're",
    'lol', 'lmao', 'lol', 'wtf', 'omg', 'idk', 'btw', 'tbh', 'imo', 'fyi'
  ]);

  for (const [id, msg] of messages) {
    if (msg.author.bot) continue; // Skip bot messages

    const text = msg.content.toLowerCase().replace(/[^\w\s]/g, ' ');
    const words = text.split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));

    for (const word of words) {
      wordCount[word] = (wordCount[word] || 0) + 1;
    }

    messageLog.push({
      id: msg.id,
      author: msg.author.username,
      content: msg.content,
      channelId,
      timestamp: msg.createdAt.toISOString()
    });
  }
}

async function pushToDashboard() {
  if (!RAPID_API_KEY) {
    console.log('No RapidAPI key configured, skipping push');
    return;
  }

  // Get top 50 trending words
  const trending = Object.entries(wordCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([word, count]) => ({ word, count }));

  const summary = {
    updatedAt: new Date().toISOString(),
    totalMessages: messageLog.length,
    totalWords: Object.keys(wordCount).length,
    trending,
    lastMessages: messageLog.slice(-20).reverse()
  };

  try {
    // Push to your Render backend (you'll deploy this)
    await axios.post('https://your-render-backend.onrender.com/api/update', summary, {
      headers: { 'x-api-key': RAPID_API_KEY }
    });
    console.log('📤 Pushed to dashboard');
  } catch (err) {
    console.error('Push failed:', err.message);
  }
}

client.login(DISCORD_BOT_TOKEN);