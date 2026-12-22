import { buildIcs } from '../src/lib/schedule-ics';
import holidayList from '../src/data/holidays.json';
import { handleContact, methodNotAllowed, type ContactEnv } from './contact';

interface Env extends ContactEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

// 静的ファイルは Cloudflare が直接配信します。
// このコードが動くのは /api/* と /schedule/ics だけです（wrangler.jsonc の run_worker_first）。
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') {
      return request.method === 'POST' ? handleContact({ request, env }) : methodNotAllowed();
    }
    if (pathname === '/schedule/ics') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed();
      const jst = new Date(Date.now() + 9 * 3600 * 1000);
      const today = { y: jst.getUTCFullYear(), m: jst.getUTCMonth() + 1, d: jst.getUTCDate() };
      const body = buildIcs(new URL(request.url).searchParams, new Set<string>(holidayList), today);
      return new Response(request.method === 'HEAD' ? null : body, {
        headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'public, max-age=3600' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
