import { getStore } from "@netlify/blobs";

const MAX_TEAMS = 200;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async (req) => {
  const store = getStore("hoenn-teams");
  const token = (req.headers.get("x-token") || "").slice(0, 100);
  let list = (await store.get("teams", { type: "json" })) || [];

  if (req.method === "GET") {
    return json(list.map(({ token: t, ...rest }) => ({ ...rest, mine: !!token && t === token })));
  }
  if (!token) return json({ error: "missing token" }, 400);

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
    const name = String(body.name || "").replace(/[<>]/g, "").trim().slice(0, 30);
    const ids = Array.isArray(body.team) ? [...new Set(body.team.map(Number))] : [];
    if (!name || ids.length < 1 || ids.length > 2 || ids.some((n) => !Number.isInteger(n) || n < 252 || n > 386))
      return json({ error: "invalid team" }, 400);
    list = list.filter((e) => e.token !== token);
    list.push({ name, team: ids, at: Date.now(), token });
    list = list.slice(-MAX_TEAMS);
    await store.setJSON("teams", list);
    return json({ ok: true });
  }

  if (req.method === "DELETE") {
    list = list.filter((e) => e.token !== token);
    await store.setJSON("teams", list);
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
};
