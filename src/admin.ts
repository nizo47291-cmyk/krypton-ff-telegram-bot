import { Context } from 'telegraf';
import { db } from './db.js';

export function getAdminIds(): number[] {
  const envAdmins = process.env.ADMIN_USER_IDS || process.env.ADMIN_ID || '';
  if (!envAdmins) return [];
  return envAdmins
    .split(',')
    .map(id => parseInt(id.trim(), 10))
    .filter(id => !isNaN(id));
}

export function isAdmin(userId: number): boolean {
  const admins = getAdminIds();
  // If no admins configured in env, allow developer ID or fallback to false (secure by default)
  if (admins.length === 0) {
    // Default fallback admin check if needed, or secure check
    return false;
  }
  return admins.includes(userId);
}

export async function handleAdminCommand(ctx: Context) {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    return ctx.reply('⚠️ عذراً، هذا الأمر مخصص للمشرفين فقط.');
  }

  const stats = db.getStats();
  const text = `
🛠️ *لوحة تحكم المشرفين - KRYPTON FF*

📊 *الإحصائيات العامة:*
• إجمالي المستخدمين: \`${stats.totalUsers}\`
• إجمالي عمليات الفحص: \`${stats.totalChecks}\`
• العمليات الناجحة: \`${stats.successfulChecks}\`
• العمليات الفاشلة: \`${stats.failedChecks}\`
• وقت التشغيل: \`${new Date(stats.startTime).toLocaleString('ar-SA')}\`

📌 *الأوامر المتاحة للإدارة:*
• \`/stats\` - عرض إحصائيات النظام
• \`/users\` - قائمة المستخدمين المسجلين
• \`/status\` - حالة الاتصال بخادم الموقع
  `.trim();

  await ctx.reply(text, { parse_mode: 'Markdown' });
}

export async function handleStatsCommand(ctx: Context) {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    return ctx.reply('⚠️ عذراً، هذا الأمر مخصص للمشرفين فقط.');
  }

  const stats = db.getStats();
  await ctx.reply(`📈 *إحصائيات البوت الدقيقة:*
- إجمالي المستخدمين: ${stats.totalUsers}
- إجمالي عمليات الفحص: ${stats.totalChecks}
- نسبة النجاح: ${stats.totalChecks > 0 ? ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(1) : 0}%`, { parse_mode: 'Markdown' });
}

export async function handleUsersCommand(ctx: Context) {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    return ctx.reply('⚠️ عذراً، هذا الأمر مخصص للمشرفين فقط.');
  }

  const users = db.getAllUsers();
  const recentUsers = users.slice(-15).reverse();
  
  let msg = `👥 *آخر المستخدمين مسجلين (${recentUsers.length} من ${users.length}):*\n\n`;
  for (const u of recentUsers) {
    msg += `• ID: \`${u.userId}\` | @${u.username || 'بدون'} | انضم: ${new Date(u.joinedAt).toLocaleDateString('ar-SA')}\n`;
  }

  await ctx.reply(msg, { parse_mode: 'Markdown' });
}

export async function handleStatusCommand(ctx: Context) {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    return ctx.reply('⚠️ عذراً، هذا الأمر مخصص للمشرفين فقط.');
  }

  try {
    const start = Date.now();
    const res = await fetch('https://krypton-ff.vercel.app/api/health');
    const latency = Date.now() - start;
    
    await ctx.reply(`🟢 *حالة الاتصال بالمنصة:*
- موقع Krypton FF: \`متصل (${res.status})\`
- زمن الاستجابة: \`${latency}ms\`
- حالة البوت: \`تعمل بكفاءة\``, { parse_mode: 'Markdown' });
  } catch (e) {
    await ctx.reply(`🔴 *حالة الاتصال بالمنصة:*
- تعذر الاتصال بموقع Krypton FF API.`, { parse_mode: 'Markdown' });
  }
}
