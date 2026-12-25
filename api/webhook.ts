import { Telegraf } from 'telegraf';
import { createBot } from '../src/bot';

const bot = createBot();

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    return res.status(200).json({ status: 'ok', service: 'KRYPTON FF Telegram Bot Webhook Active' });
  }

  if (req.method === 'POST') {
    if (!bot) {
      return res.status(500).json({ error: 'Bot not configured' });
    }
    try {
      await bot.handleUpdate(req.body, res);
    } catch (error: any) {
      console.error('Vercel webhook execution error:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
    return;
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
