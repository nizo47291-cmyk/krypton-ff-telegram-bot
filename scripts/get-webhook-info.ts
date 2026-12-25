import dotenv from 'dotenv';
dotenv.config();

function maskWebhookUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl) {
    return '(not set)';
  }
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}/[HIDDEN]`;
  } catch {
    return '[HIDDEN]';
  }
}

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
    if (data.ok && data.result) {
      const sanitizedResult = {
        ...data.result,
        url: maskWebhookUrl(data.result.url)
      };
      console.log('📊 Telegram Webhook Status Info:');
      console.log(JSON.stringify(sanitizedResult, null, 2));
    } else {
      console.error('❌ Failed to get webhook info:', data.description || 'Unknown Telegram API error');
    }
  } catch {
    console.error('❌ Error calling Telegram getWebhookInfo API.');
  }
}

getWebhookInfo();
