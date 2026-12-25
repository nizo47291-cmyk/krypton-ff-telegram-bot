import { Telegraf, Markup, Context } from 'telegraf';
import { checkFreeFireAccount } from './checker.js';
import { db } from './db.js';
import { handleAdminCommand, handleStatsCommand, handleUsersCommand, handleStatusCommand } from './admin.js';

const token = process.env.TELEGRAM_BOT_TOKEN || '';

export function createBot(): Telegraf | null {
  if (!token) {
    console.warn('⚠️ TELEGRAM_BOT_TOKEN is not set. Telegram bot will not start.');
    return null;
  }

  const bot = new Telegraf(token);

  // Store user awaiting UID input state
  const awaitingUid = new Set<number>();

  // Middleware to register users
  bot.use(async (ctx, next) => {
    if (ctx.from) {
      db.addUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    }
    return next();
  });

  // /start command
  bot.start(async (ctx) => {
    awaitingUid.delete(ctx.from.id);
    const welcomeText = `
🔥 *أهلاً بك في بوت KRYPTON FF الرسمي*

المنصة الاحترافية الأولى لفحص حسابات Free Fire مباشرة عبر التيليجرام بدقة عالية وربط مباشر بالخادم الرسمي.

اختر من الأزرار بالأسفل للبدء:
    `.trim();

    await ctx.reply(welcomeText, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔍 فحص حساب Free Fire', 'btn_check')],
        [Markup.button.callback('📜 سجل عمليات الفحص', 'btn_history'), Markup.button.callback('ℹ️ معلومات البوت', 'btn_help')]
      ])
    });
  });

  // /help command
  const helpHandler = async (ctx: Context) => {
    const helpText = `
ℹ️ *دليل استخدام KRYPTON FF Bot:*

• \`/start\` - القائمة الرئيسية والترحيب.
• \`/check\` - بدء فحص حساب Free Fire جديد عبر إدخال الـ UID.
• \`/history\` - عرض سجل آخر عمليات الفحص التي قمت بها.
• \`/help\` - عرض هذه الرسالة التعليمية.

🎮 *طريقة الاستخدام:*
1. اضغط على زر "فحص حساب Free Fire" أو أرسل أمر \`/check\`.
2. أدخل معرف اللاعب (UID) الصحيح المكون من 6 إلى 12 رقماً.
3. انتظر لحظات ليتم جلب كافة معلومات الحساب (الاسم، المستوى، الإعجابات، الرتبة، إلخ).
    `.trim();

    await ctx.reply(helpText, { parse_mode: 'Markdown' });
  };

  bot.help(helpHandler);
  bot.action('btn_help', async (ctx) => {
    await ctx.answerCbQuery();
    await helpHandler(ctx);
  });

  // /check command
  const checkPromptHandler = async (ctx: Context) => {
    if (ctx.from) {
      awaitingUid.add(ctx.from.id);
    }
    await ctx.reply('🔍 *أدخل معرف اللاعب (Free Fire UID):*\n\nالرجاء إرسال رقم الـ UID الصحيح (من 6 إلى 12 رقماً) في الرسالة القادمة:', {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('❌ إلغاء', 'btn_cancel')]
      ])
    });
  };

  bot.command('check', checkPromptHandler);
  bot.action('btn_check', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from) {
      awaitingUid.add(ctx.from.id);
    }
    await ctx.editMessageText('🔍 *أدخل معرف اللاعب (Free Fire UID):*\n\nالرجاء إرسال رقم الـ UID الصحيح (من 6 إلى 12 رقماً):', {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('❌ إلغاء', 'btn_cancel')]
      ])
    });
  });

  bot.action('btn_cancel', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from) {
      awaitingUid.delete(ctx.from.id);
    }
    await ctx.editMessageText('✅ تم إلغاء العملية.', {
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔍 فحص حساب Free Fire', 'btn_check')],
        [Markup.button.callback('🏠 القائمة الرئيسية', 'btn_start')]
      ])
    });
  });

  bot.action('btn_start', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.editMessageText('🔥 *أهلاً بك في بوت KRYPTON FF الرسمي*\n\nاختر من الأزرار بالأسفل للبدء:', {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔍 فحص حساب Free Fire', 'btn_check')],
        [Markup.button.callback('📜 سجل عمليات الفحص', 'btn_history'), Markup.button.callback('ℹ️ معلومات البوت', 'btn_help')]
      ])
    });
  });

  // /history command
  const historyHandler = async (ctx: Context) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const history = db.getUserHistory(userId);
    if (history.length === 0) {
      await ctx.reply('📜 *سجل الفحص فارغ.*\nلم تقم بإجراء أي عمليات فحص حتى الآن.', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🔍 فحص حساب الآن', 'btn_check')]
        ])
      });
      return;
    }

    let text = '📜 *سجل آخر عمليات الفحص الخاصة بك:*\n\n';
    for (const h of history) {
      text += `• *UID:* \`${h.uid}\`\n  الاسم: *${h.nickname}* | المستوى: \`${h.level}\` | المنطقة: \`${h.region}\`\n  🕒 ${h.timestamp}\n\n`;
    }

    await ctx.reply(text, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔍 فحص حساب جديد', 'btn_check')],
        [Markup.button.callback('🏠 القائمة الرئيسية', 'btn_start')]
      ])
    });
  };

  bot.command('history', historyHandler);
  bot.action('btn_history', async (ctx) => {
    await ctx.answerCbQuery();
    await historyHandler(ctx);
  });

  // Admin Commands
  bot.command('admin', handleAdminCommand);
  bot.command('stats', handleStatsCommand);
  bot.command('users', handleUsersCommand);
  bot.command('status', handleStatusCommand);

  // Handle text messages (UID input)
  bot.on('text', async (ctx) => {
    const userId = ctx.from.id;
    const text = ctx.message.text.trim();

    // If text is a command, let telegraf handle it or ignore
    if (text.startsWith('/')) {
      return;
    }

    if (!awaitingUid.has(userId)) {
      // If not expecting UID, prompt user or guide them
      await ctx.reply('الرجاء استخدام الأزرار أدناه أو إرسال الأمر /check لبدء فحص حساب Free Fire.', {
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🔍 فحص حساب Free Fire', 'btn_check')]
        ])
      });
      return;
    }

    // Validate UID format (6-12 digits)
    if (!/^\d{6,12}$/.test(text)) {
      await ctx.reply('⚠️ *معرّف غير صالح!*\nالرجاء إدخال رقم UID صحيح يتكون من 6 إلى 12 رقماً.', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('❌ إلغاء', 'btn_cancel')]
        ])
      });
      return;
    }

    awaitingUid.delete(userId);

    const processingMsg = await ctx.reply('⏳ *جارِ الاتصال بخادم KRYPTON FF وفحص الحساب...*', { parse_mode: 'Markdown' });

    const result = await checkFreeFireAccount(text);

    try {
      await ctx.telegram.deleteMessage(ctx.chat.id, processingMsg.message_id);
    } catch {}

    if (!result.ok || !result.profile) {
      db.recordFailure();
      const errorMsg = `❌ *عذراً، فشل فحص الحساب*\n\n${result.error || result.message || 'تعذر جلب بيانات الحساب. تأكد من صحة الـ UID وحاول مرة أخرى.'}`;
      await ctx.reply(errorMsg, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🔄 إعادة المحاولة', 'btn_check')],
          [Markup.button.callback('🏠 القائمة الرئيسية', 'btn_start')]
        ])
      });
      return;
    }

    db.recordSuccess();
    const p = result.profile;

    db.addHistory(userId, {
      uid: String(p.uid || text),
      nickname: p.nickname || 'غير معروف',
      level: p.level || 'N/A',
      region: p.region || 'ME',
      timestamp: new Date().toLocaleTimeString('ar-SA')
    });

    const cardText = `
🔥 *نتيجة فحص حساب Free Fire* 🔥

👤 *اسم اللاعب:* \`${p.nickname || 'N/A'}\`
🆔 *معرّف UID:* \`${p.uid || text}\`
⭐ *المستوى:* \`${p.level || 'N/A'}\`
🌍 *المنطقة:* \`${p.region || 'N/A'}\`
❤️ *الإعجابات:* \`${p.likes ?? 'غير متوفر'}\`
🎖️ *الرتبة:* \`${p.rank || 'غير متوفر'}\`
⚔️ *رتبة كلاش سكواد:* \`${p.csRank || 'غير متوفر'}\`
🛡️ *اسم النقابة (Guild):* \`${p.guildName || 'بدون نقابة'}\`
    `.trim();

    await ctx.reply(cardText, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔍 فحص حساب آخر', 'btn_check')],
        [Markup.button.callback('📜 السجل', 'btn_history'), Markup.button.callback('🏠 الرئيسية', 'btn_start')]
      ])
    });
  });

  return bot;
}
