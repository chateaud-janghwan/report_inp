// 방문자 카운터 — Cloudflare KV(HITS)에 총 방문수를 저장
// GET  /api/hits  : 현재 값 반환(증가 없음)
// POST /api/hits  : 1 증가 후 값 반환
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/hits") {
      const KEY = "total";
      const kv = env.HITS;
      if (!kv) {
        return Response.json({ count: null }, { headers: { "cache-control": "no-store" } });
      }
      let n = parseInt((await kv.get(KEY)) || "0", 10);
      if (!Number.isFinite(n)) n = 0;
      if (request.method === "POST") {
        n += 1;
        await kv.put(KEY, String(n));
      }
      return Response.json({ count: n }, { headers: { "cache-control": "no-store" } });
    }
    return env.ASSETS.fetch(request);
  },
};
