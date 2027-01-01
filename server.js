// LOSTHAVEN store: a plain Node.js server (pages + tickets + admin). Start: node server.js      Port: PORT, or 3000
import { createServer } from "node:http";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
process.chdir(dirname(fileURLToPath(import.meta.url)));
const { ADMIN, KEY } = await import("./config.js"), { check, hash } = await import("./server/password.js"), { openStore } = await import("./server/storage.js"), { CATS, PRODUCTS } = await import("./server/products.js");

// ---------------------------------------------------------------- the pages (/public) and the pictures and fonts (/assets, kept as base64 text)
const TYPE = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg", woff2: "font/woff2" };
const files = new Map(), sum = b => createHash("sha256").update(b).digest("base64url");
function keep(name, body) { const ext = name.split(".").pop(); files.set(name, { body, gz: /^(html|js|css|svg)$/.test(ext) ? gzipSync(body) : null, type: TYPE[ext] || "application/octet-stream", tag: `"${sum(body).slice(0, 18)}"`, long: /^(webp|png|woff2)$/.test(ext) }); }
for (const f of readdirSync("public")) keep("/" + f, readFileSync(join("public", f)));
const parts = {}; for (const f of readdirSync("assets").filter(f => f.endsWith(".json")).sort()) for (const [k, v] of Object.entries(JSON.parse(readFileSync(join("assets", f), "utf8")))) { const [n, i] = k.split("#"); (parts[n] ||= [])[+i || 0] = v; }
for (const [n, p] of Object.entries(parts)) keep("/" + n, Buffer.from(p.join(""), "base64"));
const SAFE = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "permissions-policy": "camera=(), microphone=(), geolocation=()", "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'" };
function send(req, res, f) {
  const h = { ...SAFE, "content-type": f.type, etag: f.tag, "cache-control": f.long ? "public, max-age=604800" : "no-cache", vary: "accept-encoding" };
  if (req.headers["if-none-match"] === f.tag) { res.writeHead(304, h); return res.end(); }
  const gz = f.gz && /\bgzip\b/.test(req.headers["accept-encoding"] || ""), body = gz ? f.gz : f.body; if (gz) h["content-encoding"] = "gzip";
  h["content-length"] = body.length; res.writeHead(200, h); res.end(req.method === "HEAD" ? undefined : body);
}

// ---------------------------------------------------------------- what the store knows
const tickets = new Map(), byHash = new Map(); // id -> ticket      fingerprint of the customer's secret -> ticket
let products = PRODUCTS.map(p => ({ ...p, show: true })), admin = { ...ADMIN };
const learn = t => { const old = tickets.get(t.id); if (old && old.updated >= t.updated && old.msgs.length >= t.msgs.length) return; tickets.set(t.id, t); byHash.set(t.hash, t); };
const store = await openStore(async st => {
  for (const [, s] of await st.all("t-")) learn(JSON.parse(s));
  const p = await st.get("products"); if (p) products = JSON.parse(p);
  const a = await st.get("admin"); if (a) admin = { ...admin, ...JSON.parse(a) };
});
setTimeout(() => store.reload().catch(() => { }), 60000).unref(); // (what the previous copy of this server still wrote while this one started)
const saveT = t => store.save("t-" + t.id, t);

// ---------------------------------------------------------------- small helpers
class No extends Error { constructor(code, why) { super(why); this.code = code; } }
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const hits = new Map(); // limits: at most n times in a span, for each visitor
function limit(name, n, span, peek) { const t = Date.now(), l = (hits.get(name) || []).filter(x => t - x < span); if (l.length >= n) throw new No(429, "slow"); if (!peek) l.push(t); hits.set(name, l); }
setInterval(() => { const t = Date.now(); for (const [k, l] of hits) if (t - l[l.length - 1] > 36e5) hits.delete(k); }, 6e5).unref();
const who = req => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "?";
const body = (req, max) => new Promise((ok, no) => { const l = []; let n = 0; req.on("data", d => { n += d.length; if (n > max) { no(new No(413, "big")); req.destroy(); } else l.push(d); }); req.on("end", () => { try { const o = JSON.parse(Buffer.concat(l).toString("utf8") || "{}"); if (!o || typeof o !== "object") throw 0; ok(o); } catch { no(new No(400, "json")); } }); req.on("error", no); });

// the admin's login: an end date, signed. A new password makes every old login worthless.
const sign = s => createHmac("sha256", KEY + admin.pass).update(s).digest("base64url");
const ticketFor = days => { const e = String(Date.now() + days * 864e5); return e + "." + sign(e); };
function isAdmin(req) { const [e, s] = String(req.headers.authorization || "").replace(/^Admin /, "").split("."); if (!s || !(+e > Date.now())) return false; const a = Buffer.from(s), b = Buffer.from(sign(e)); return a.length === b.length && timingSafeEqual(a, b); }
const mine = req => { const k = String(req.headers.authorization || "").replace(/^Ticket /, ""), t = k.length > 20 && byHash.get(sum(k)); if (!t) throw new No(404, "ticket"); return t; };

const brief = t => ({ id: t.id, name: t.name, about: t.about, status: t.status, created: t.created, updated: t.updated });
const since = (t, n) => ({ ...brief(t), total: t.msgs.length, msgs: t.msgs.slice(Math.max(0, +n || 0)) });
async function say(t, f, text) {
  const x = clean(text, 1000); if (!x) throw new No(400, "empty"); if (t.msgs.length >= 400) throw new No(409, "full");
  t.msgs.push({ f, t: Date.now(), x }); t.updated = Date.now(); if (f === "a") t.seenA = t.msgs.length; else t.seenU = t.msgs.length; await saveT(t);
}
const open = p => ({ id: p.id, cat: p.cat, title: p.title, price: p.price, old: p.old, desc: p.desc, link: p.link, img: p.img });

// ---------------------------------------------------------------- the addresses
const api = {
  "GET /api/health": () => ({ ok: true, storage: store.state.kind, saved: store.state.saved, error: store.state.error }),
  "GET /api/store": () => ({ cats: CATS, products: products.filter(p => p.show).map(open) }),

  "POST /api/ticket/new": async (req, q) => {
    const ip = who(req), b = await body(req, 20000), name = clean(b.name, 40).replace(/\n/g, " "), text = clean(b.text, 1000); if (!name) throw new No(400, "name"); if (!text) throw new No(400, "empty");
    limit("new " + ip, 4, 6e5); limit("new", 300, 36e5);
    let id; do id = Array.from(randomBytes(5), x => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join(""); while (tickets.has(id));
    const key = randomBytes(24).toString("base64url"), p = products.find(p => p.id === b.about), t = { id, hash: sum(key), name, about: p ? p.title : "", status: "open", created: Date.now(), updated: 0, seenA: 0, seenU: 0, msgs: [] };
    tickets.set(id, t); byHash.set(t.hash, t); await say(t, "u", text); return { key, ticket: since(t, 0) };
  },
  "GET /api/ticket": (req, q) => { const t = mine(req); if (q.get("seen") && t.seenU < t.msgs.length) { t.seenU = t.msgs.length; } return { ...since(t, q.get("from")), unread: t.msgs.length - t.seenU }; },
  "POST /api/ticket/say": async (req, q) => { const t = mine(req), b = await body(req, 20000); limit("say " + t.id, 15, 6e4); if (t.status === "closed") t.status = "open"; await say(t, "u", b.text); return since(t, b.from); },
  "POST /api/ticket/close": async req => { const t = mine(req); t.status = "closed"; t.updated = Date.now(); await saveT(t); return brief(t); },

  "POST /api/admin/login": async req => {
    const ip = who(req), b = await body(req, 4000); limit("bad " + ip, 6, 6e5, true); limit("bad", 60, 6e5, true);
    const ok = check(String(b.pass || "").slice(0, 200), admin.pass) & (String(b.name || "").trim().toLowerCase() === admin.name.toLowerCase());
    if (!ok) { limit("bad " + ip, 6, 6e5); limit("bad", 60, 6e5); throw new No(401, "login"); }
    return { token: ticketFor(14), name: admin.name };
  },
};
const adminApi = {
  "GET /api/admin/tickets": () => ({ storage: store.state.kind, error: store.state.error, tickets: [...tickets.values()].sort((a, b) => b.updated - a.updated).slice(0, 500).map(t => ({ ...brief(t), unread: t.msgs.slice(t.seenA).filter(m => m.f === "u").length, last: t.msgs[t.msgs.length - 1]?.x.slice(0, 90), lastBy: t.msgs[t.msgs.length - 1]?.f })) }),
  "GET /api/admin/ticket": async (req, q) => { const t = one(q.get("id")); if (t.seenA < t.msgs.length) { t.seenA = t.msgs.length; saveT(t); } return since(t, q.get("from")); },
  "POST /api/admin/say": async (req, q, b) => { const t = one(b.id); await say(t, "a", b.text); return since(t, b.from); },
  "POST /api/admin/status": async (req, q, b) => { const t = one(b.id); t.status = b.status === "closed" ? "closed" : "open"; t.updated = Date.now(); await saveT(t); return brief(t); },
  "POST /api/admin/delete": async (req, q, b) => { const t = one(b.id); tickets.delete(t.id); byHash.delete(t.hash); await store.remove("t-" + t.id); return {}; },
  "GET /api/admin/products": () => ({ cats: CATS, products }),
  "POST /api/admin/product": async (req, q, b) => {
    const num = v => { const n = Math.round(parseFloat(v) * 100) / 100; return n >= 0 && n < 1e6 ? n : 0; }, old = products.find(p => p.id === b.id), link = clean(b.link, 400), title = clean(b.title, 120).replace(/\n/g, " ");
    if (!title) throw new No(400, "title"); if (link) { let u; try { u = new URL(link); } catch { } if (u?.protocol !== "https:") throw new No(400, "link"); }
    const p = { ...(old || { id: "p" + randomBytes(5).toString("hex"), img: "" }), title, cat: CATS.some(c => c[0] === b.cat) ? b.cat : "game", price: num(b.price), old: num(b.old), desc: clean(b.desc, 600), link, show: b.show !== false };
    if (b.picture) { const m = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(b.picture); if (!m || m[1].length > 9e5) throw new No(400, "picture"); const n = "up-" + randomBytes(6).toString("hex"); await store.save(n, m[1]); if (/^up-/.test(p.img)) store.remove(p.img); p.img = n; }
    products = old ? products.map(x => x.id === p.id ? p : x) : [p, ...products]; await store.save("products", products); return { products };
  },
  "POST /api/admin/product/move": async (req, q, b) => { const i = products.findIndex(p => p.id === b.id), j = i + (b.up ? -1 : 1); if (i < 0 || !products[j]) return { products }; products = [...products]; [products[i], products[j]] = [products[j], products[i]]; await store.save("products", products); return { products }; },
  "POST /api/admin/product/delete": async (req, q, b) => { const p = products.find(p => p.id === b.id); products = products.filter(x => x !== p); if (/^up-/.test(p?.img)) store.remove(p.img); await store.save("products", products); return { products }; },
  "POST /api/admin/password": async (req, q, b) => {
    limit("bad pw", 10, 6e5); if (!check(String(b.old || ""), admin.pass)) throw new No(403, "login"); const n = String(b.pass || ""); if (n.length < 8 || n.length > 200) throw new No(400, "short");
    admin = { ...admin, pass: hash(n) }; await store.save("admin", { pass: admin.pass }); return { token: ticketFor(14) };
  },
};
const one = id => { const t = tickets.get(String(id)); if (!t) throw new No(404, "ticket"); return t; };

const server = createServer(async (req, res) => {
  const json = (c, o) => { if (res.headersSent) return res.end(); res.writeHead(c, { ...SAFE, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); res.end(JSON.stringify(o)); };
  try {
    const u = new URL(req.url, "http://x"), path = decodeURIComponent(u.pathname), at = req.method + " " + path;
    if (path.startsWith("/api/")) {
      if (api[at]) return json(200, await api[at](req, u.searchParams));
      if (!adminApi[at]) throw new No(404, "address"); if (!isAdmin(req)) throw new No(401, "login");
      return json(200, await adminApi[at](req, u.searchParams, req.method === "POST" ? await body(req, 1.5e6) : null));
    }
    if (req.method !== "GET" && req.method !== "HEAD") throw new No(405, "method");
    const up = /^\/img\/(up-[0-9a-f]{12})\.webp$/.exec(path); // a picture the admin sent
    if (up) { const s = await store.read(up[1]); if (!s) throw new No(404, "picture"); const b = Buffer.from(JSON.parse(s), "base64"); return send(req, res, { body: b, type: "image/webp", tag: `"${up[1]}"`, long: true }); }
    const f = files.get(path); if (f && path !== "/index.html") return send(req, res, f);
    if (/\.[a-z0-9]+$/i.test(path)) throw new No(404, "file");
    send(req, res, files.get("/index.html"));
  } catch (e) { if (!(e instanceof No)) console.error(e); json(e instanceof No ? e.code : e instanceof URIError ? 400 : 500, { error: e instanceof No ? e.message : "server" }); }
});
server.keepAliveTimeout = 65e3; server.requestTimeout = 60e3;
server.listen(+process.env.PORT || 3000, "0.0.0.0", () => console.log("LOSTHAVEN: http://localhost:" + server.address().port));
const stop = async () => { try { await store.flush(); } finally { process.exit(0); } }; process.on("SIGTERM", stop); process.on("SIGINT", stop);
