import { CheckResult } from './types.js';

export async function checkFreeFireAccount(uid: string, region: string = 'ME'): Promise<CheckResult> {
  const endpoint = 'https://krypton-ff.vercel.app/api/freefire/check-account';
  
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, application/x-ndjson',
        'x-krypton-progress': '1',
        'User-Agent': 'Mozilla/5.0 (compatible; KryptonFFBot/1.0; +https://t.me/KryptonFFBot)'
      },
      body: JSON.stringify({ uid: uid.trim(), region: region.trim() }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    const contentType = response.headers.get('content-type') || '';
    let data: any = null;

    if (contentType.includes('application/json') || contentType.includes('text/')) {
      const text = await response.text();
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      if (data?.errorCode === 'VPN_OR_PROXY_DETECTED') {
        return {
          ok: false,
          errorCode: 'VPN_OR_PROXY_DETECTED',
          title: 'عذراً، تم حظر الطلب مؤقتاً',
          message: 'تم اكتشاف حماية ضد خوادم البيانات. يرجى المحاولة لاحقاً أو التحقق من صحة المعرّف.'
        };
      }
      return {
        ok: false,
        errorCode: data?.errorCode || 'HTTP_ERROR',
        error: data?.error || data?.message || `خطأ في الاتصال بالخادم (${response.status})`,
        title: data?.title,
        message: data?.message,
        featureDisabled: data?.featureDisabled
      };
    }

    if (data && data.profile) {
      return {
        ok: true,
        profile: data.profile
      };
    }

    if (data && data.ok === false) {
      return {
        ok: false,
        errorCode: data.errorCode,
        error: data.error || data.message || 'فشل في استرجاع بيانات اللاعب.',
        title: data.title,
        message: data.message
      };
    }

    return {
      ok: false,
      errorCode: 'INVALID_RESPONSE',
      error: 'لم يتم العثور على بيانات اللاعب أو أن المعرّف غير صحيح.'
    };

  } catch (error: any) {
    if (error?.name === 'AbortError') {
      return {
        ok: false,
        errorCode: 'TIMEOUT',
        error: 'انتهت مهلة الانتظار أثناء الاتصال بخادم Free Fire.'
      };
    }
    return {
      ok: false,
      errorCode: 'NETWORK_ERROR',
      error: 'حدث خطأ في الشبكة أثناء الاتصال بنظام فحص Free Fire.'
    };
  }
}
