import dotenv from 'dotenv';
dotenv.config();

async function setWebhook() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.WEBHOOK_SECRET;
  const appUrl = process.env.APP_URL || process.env.VERCEL_URL;

  if (!token) {
    console.error('❌ Error: TELEGRAM_BOT_TOKEN is not defined in environment variables.');
    process.exit(1);
  }

  if (!secret) {
    console.error('❌ Error: WEBHOOK_SECRET is not defined in environment variables.');
    process.exit(1);
  }

  if (!appUrl) {
    console.error('❌ Error: APP_URL or VERCEL_URL is not defined in environment variables.');
    process.exit(1);
  }

  const baseUrl = (appUrl.startsWith('http') ? appUrl : `https://${appUrl}`).replace(/\/+$/, '');
  const webhookUrl = `${baseUrl}/api/telegram-webhook`;

  console.log(`📡 Registering static webhook endpoint: ${webhookUrl}`);

  const url = `https://api.telegram.org/bot${token}/setWebhook`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: secret,
        allowed_updates: ['message', 'callback_query']
      })
    });

    const data = await response.json() as any;
    if (data.ok) {
      console.log('✅ Webhook successfully registered with Telegram!');
      console.log('Result:', data.description);
    } else {
      console.error('❌ Failed to register webhook:', data.description || 'Unknown Telegram API error');
    }
  } catch {
    console.error('❌ Error calling Telegram setWebhook API.');
  }
}

setWebhook();
