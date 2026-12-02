import { handleContact, methodNotAllowed, type ContactEnv } from './contact';

interface Env extends ContactEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

// 静的ファイルは Cloudflare が直接配信します。
// このコードが動くのは /api/* だけです（wrangler.jsonc の run_worker_first）。
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') {
      return request.method === 'POST' ? handleContact({ request, env }) : methodNotAllowed();
    }
    return env.ASSETS.fetch(request);
  },
};
