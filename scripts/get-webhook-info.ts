import dotenv from 'dotenv';
dotenv.config();

async function getWebhookInfo() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.error('❌ Error: TELEGRAM_BOT_TOKEN is not defined in environment variables.');
    process.exit(1);
  }

  const url = `https://api.telegram.org/bot${token}/getWebhookInfo`;
  try {
    const response = await fetch(url);
    const data = await response.json() as any;
    if (data.ok) {
      console.log('📊 Telegram Webhook Status Info:');
      console.log(JSON.stringify(data.result, null, 2));
    } else {
      console.error('❌ Failed to get webhook info:', data.description || data);
    }
  } catch (error: any) {
    console.error('❌ Error calling Telegram getWebhookInfo API:', error?.message);
  }
}

getWebhookInfo();
