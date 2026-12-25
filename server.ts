import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createBot } from './src/bot';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Initialize Telegram Bot
const bot = createBot();

if (bot) {
  const webhookSecret = process.env.WEBHOOK_SECRET || 'krypton_secret_token';
  const webhookPath = `/api/telegram-webhook/${webhookSecret}`;

  // Register webhook route for Telegram
  app.post(webhookPath, (req: Request, res: Response) => {
    bot.handleUpdate(req.body, res).catch((err) => {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook Error');
    });
  });

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'KRYPTON FF Telegram Bot API',
      timestamp: new Date().toISOString()
    });
  });

  // If running in development without webhook set up, start polling or web app preview
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    try {
      bot.launch().then(() => {
        console.log('🤖 Telegram Bot started in long-polling mode.');
      }).catch(err => {
        console.warn('⚠️ Telegram bot polling failed to start:', err.message);
      });
    } catch (e: any) {
      console.warn('⚠️ Telegram bot launch error:', e?.message);
    }
  }
} else {
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'KRYPTON FF Telegram Bot API (Bot Token not configured)',
      timestamp: new Date().toISOString()
    });
  });
}

// In production / preview, serve Vite static files if built, or mount Vite middleware in dev
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa'
      });
      app.use(vite.middlewares);
    } catch (e) {
      console.warn('Vite middleware not loaded:', e);
    }
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`🚀 KRYPTON FF Bot server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
