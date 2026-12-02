// POST /api/contact の処理（worker/index.ts から呼ばれる）
// 必要な環境変数（Cloudflare Workers の Settings → Variables and Secrets に設定）
//   RESEND_API_KEY   Resend の API キー（Secret）
//   CONTACT_TO       問い合わせの受信先メールアドレス
//   CONTACT_FROM     送信元（Resend で認証したドメインのアドレス。例: 株式会社SCO <noreply@your-domain>）
//   TURNSTILE_SECRET Turnstile のシークレット（任意。設定するとボット判定が有効）

export interface ContactEnv {
  RESEND_API_KEY: string;
  CONTACT_TO: string;
  CONTACT_FROM: string;
  TURNSTILE_SECRET?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const handleContact = async ({ request, env }: { request: Request; env: ContactEnv }) => {
  // 同一サイトからの送信のみ受け付ける
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: '不正なリクエストです。' }, 403);
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error('contact: required environment variables are missing');
    return json({ ok: false, error: '現在フォームをご利用いただけません。' }, 500);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: '送信内容を読み取れませんでした。' }, 400);
  }
  const get = (k: string) => String(form.get(k) ?? '').trim();

  // ハニーポット：人間は入力しない欄。埋まっていれば成功を装って捨てる
  if (get('website')) return json({ ok: true });

  const name = get('name');
  const email = get('email');
  const message = get('message');

  if (!name || !email || !message) return json({ ok: false, error: '未入力の項目があります。' }, 400);
  if (name.length > 100 || email.length > 254 || message.length > 5000) {
    return json({ ok: false, error: '入力が長すぎます。' }, 400);
  }
  if (!EMAIL_RE.test(email)) return json({ ok: false, error: 'メールアドレスの形式をご確認ください。' }, 400);

  if (env.TURNSTILE_SECRET) {
    const token = get('cf-turnstile-response');
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: request.headers.get('CF-Connecting-IP') ?? '',
      }),
    });
    const result = (await verify.json().catch(() => ({}))) as { success?: boolean };
    if (!result.success) return json({ ok: false, error: 'ボット判定に失敗しました。もう一度お試しください。' }, 400);
  }

  const text = `お名前: ${name}\nメール: ${email}\n\n${message}\n`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: email,
      subject: `【サイト問い合わせ】${name.slice(0, 50).replace(/[\r\n]+/g, ' ')}`,
      text,
    }),
  });

  if (!res.ok) {
    console.error('contact: resend failed', res.status, await res.text().catch(() => ''));
    return json({ ok: false, error: '送信に失敗しました。時間をおいて、もう一度お試しください。' }, 502);
  }
  return json({ ok: true });
};

export const methodNotAllowed = () => json({ ok: false, error: 'Method Not Allowed' }, 405);
