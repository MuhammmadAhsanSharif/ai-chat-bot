import 'dotenv/config';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import { generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { SYSTEM_PROMPT, MODELS, DEFAULT_MODEL, MEMORY_LIMIT, normalizeModel, toMessages, demoReply } from './assistant.js';


const app = express();
const liveAI = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
const persistent = Boolean(process.env.MONGO_URI?.trim());
const DISPLAY_LIMIT = 100;

app.set('view engine', 'ejs');
app.set('views', path.join(import.meta.dirname, 'views'));
app.use(express.static(path.join(import.meta.dirname, 'public')));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));

// Give each browser its own conversation rather than sharing history.
app.use((req, res, next) => {
  const match = (req.headers.cookie || '').match(/(?:^|;\s*)sp_conversation=([0-9a-f-]{36})(?:;|$)/i);
  req.conversation = match?.[1] || randomUUID();
  if (!match) res.cookie('sp_conversation', req.conversation, {
    httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL),
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
  next();
});

// MongoDB saves chat exchanges, separated by conversation ID.
const chatSchema = new mongoose.Schema({
  conversation: { type: String, required: true, index: true },
  user_prompt: { type: String, required: true, trim: true },
  ai_response: { type: String, required: true, trim: true },
  model: { type: String, required: true }
}, { timestamps: true });
chatSchema.index({ conversation: 1, createdAt: -1 });
const Chat = mongoose.models.SocialPulseChat || mongoose.model('SocialPulseChat', chatSchema);
let connection;
async function connectDB() {
  if (!connection) {
    connection = mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    connection.catch(() => { connection = undefined; });
  }
  await connection;
}

// Local demo fallback: limited, temporary memory. Not suitable for production.
const sessions = new Map();
async function getChats(conversation, limit) {
  if (!persistent) return (sessions.get(conversation) || []).slice(-limit);
  await connectDB();
  return (await Chat.find({ conversation }).sort({ createdAt: -1, _id: -1 }).limit(limit).lean()).reverse();
}
async function saveChat(conversation, exchange) {
  if (persistent) {
    await connectDB();
    await Chat.create({ conversation, ...exchange });
  } else {
    if (!sessions.has(conversation) && sessions.size >= 200) sessions.delete(sessions.keys().next().value);
    sessions.set(conversation, [...(sessions.get(conversation) || []), exchange].slice(-DISPLAY_LIMIT));
  }
}
async function clearChat(conversation) {
  if (persistent) {
    await connectDB();
    await Chat.deleteMany({ conversation });
  } else sessions.delete(conversation);
}

app.get('/', async (req, res, next) => {
  try {
    const chats = await getChats(req.conversation, DISPLAY_LIMIT);
    const selectedModel = normalizeModel(chats.at(-1)?.model || DEFAULT_MODEL);
    res.render('home', { chats, models: MODELS, selectedModel, liveAI, persistent,
      error: typeof req.query.error === 'string' ? req.query.error.slice(0, 300) : '' });
  } catch (err) { next(err); }
});
app.post('/new', async (req, res) => {
  const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt || prompt.length > 4000) return res.redirect('/?error=' + encodeURIComponent('Enter a message between 1 and 4,000 characters.'));
  const model = normalizeModel(req.body.model);
  try {
    const history = await getChats(req.conversation, MEMORY_LIMIT);
    let reply;
    if (liveAI) {
      const result = await generateText({
        model: google(model),
        instructions: SYSTEM_PROMPT,
        messages: [...toMessages(history), { role: 'user', content: prompt }]
      });
      reply = result.text?.trim();
      if (!reply) throw new Error('Empty AI response');
    } else reply = demoReply(prompt, history);
    await saveChat(req.conversation, { user_prompt: prompt, ai_response: reply, model: liveAI ? model : 'local-demo' });
    res.redirect('/');
  } catch (err) {
    console.error('Chat request failed:', err?.name);
    res.redirect('/?error=' + encodeURIComponent('Could not answer. Check your API key, model availability and database connection, then try again.'));
  }
});
app.post('/clear', async (req, res, next) => {
  try { await clearChat(req.conversation); res.redirect('/'); }
  catch (err) { next(err); }
});
app.use((err, req, res, next) => {
  console.error('Request failed:', err?.name);
  res.status(500).send('SocialPulse could not complete this request. Check the server configuration and try again.');
});
if (!process.env.VERCEL && process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('SocialPulse AI is running at http://localhost:' + port));
}
export default app;
