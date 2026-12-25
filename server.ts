import crypto from 'node:crypto';
import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createBot } from './src/bot.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Initialize Telegram Bot
const bot = createBot();

function isValidSecretToken(incoming: string | string[] | undefined, expected: string): boolean {
  if (typeof incoming !== 'string') {
    return false;
  }
  const incomingBuf = Buffer.from(incoming, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (incomingBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(incomingBuf, expectedBuf);
}

if (bot) {
  const webhookPath = '/api/telegram-webhook';

  // Register webhook route for Telegram
  app.post(webhookPath, (req: Request, res: Response) => {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret) {
      console.error('Webhook Error: WEBHOOK_SECRET is not configured.');
      res.status(500).json({ error: 'Webhook secret not configured' });
      return;
    }

    const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
    if (!isValidSecretToken(incomingSecret, secret)) {
      console.warn('Webhook Warning: Unauthorized webhook request with invalid or missing secret token.');
      res.status(403).json({ error: 'Forbidden: Invalid secret token' });
      return;
    }

    bot.handleUpdate(req.body, res).catch(() => {
      console.error('Webhook execution error occurred during update handling.');
      if (!res.headersSent) {
        res.status(500).send('Webhook Error');
      }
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
