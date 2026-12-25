import crypto from 'node:crypto';
import { createBot } from '../src/bot.js';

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

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    return res.status(200).json({ status: 'ok', service: 'KRYPTON FF Telegram Bot Webhook Active' });
  }

  if (req.method === 'POST') {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token || !bot) {
      console.error('Webhook Error: TELEGRAM_BOT_TOKEN is missing or bot not initialized.');
      return res.status(500).json({ error: 'Bot not configured' });
    }

    const secret = process.env.WEBHOOK_SECRET;
    if (!secret) {
      console.error('Webhook Error: WEBHOOK_SECRET is not configured.');
      return res.status(500).json({ error: 'Webhook secret not configured' });
    }

    const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
    if (!isValidSecretToken(incomingSecret, secret)) {
      console.warn('Webhook Warning: Unauthorized webhook request with invalid or missing secret token.');
      return res.status(403).json({ error: 'Forbidden: Invalid secret token' });
    }

    try {
      await bot.handleUpdate(req.body, res);
      if (!res.headersSent) {
        return res.status(200).json({ ok: true });
      }
    } catch {
      console.error('Vercel webhook execution error occurred during update handling.');
      if (!res.headersSent) {
        return res.status(500).json({ error: 'Internal Server Error' });
      }
    }
    return;
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
