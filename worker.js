// 실행 카운터 — Cloudflare KV(HITS)에 누적 실행 횟수 + 일별 실행 횟수를 저장
// GET  /api/hits             : 누적값 + 오늘(KST) 실행 횟수 반환
// GET  /api/hits?days=N      : 누적값 + 최근 N일(KST) 일별 실행 횟수 반환 (N<=31)
// POST /api/hits              : 누적/오늘 카운트를 1 증가시키고 반환
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const KEY_TOTAL = "total";

function kstDateKey(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return `d:${kst.toISOString().slice(0, 10)}`;
}

async function readInt(kv, key) {
  const v = parseInt((await kv.get(key)) || "0", 10);
  return Number.isFinite(v) ? v : 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/hits") {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS });
      }
      const kv = env.HITS;
      if (!kv) {
        return Response.json({ count: null }, { headers: { "cache-control": "no-store", ...CORS } });
      }

      if (request.method === "POST") {
        const n = (await readInt(kv, KEY_TOTAL)) + 1;
        await kv.put(KEY_TOTAL, String(n));
        const dKey = kstDateKey();
        const dn = (await readInt(kv, dKey)) + 1;
        await kv.put(dKey, String(dn));
        return Response.json({ count: n, today: dn }, { headers: { "cache-control": "no-store", ...CORS } });
      }

      const n = await readInt(kv, KEY_TOTAL);
      const days = Math.min(parseInt(url.searchParams.get("days") || "0", 10) || 0, 31);

      if (days > 0) {
        const daily = [];
        const now = new Date();
        for (let i = days - 1; i >= 0; i--) {
          const d = new Date(now.getTime() - i * 86400000);
          const key = kstDateKey(d);
          daily.push({ date: key.slice(2), count: await readInt(kv, key) });
        }
        return Response.json({ count: n, daily }, { headers: { "cache-control": "no-store", ...CORS } });
      }

      return Response.json(
        { count: n, today: await readInt(kv, kstDateKey()) },
        { headers: { "cache-control": "no-store", ...CORS } }
      );
    }
    return env.ASSETS.fetch(request);
  },
};
