import { $, h, money, ask, disk, toast, copy, chat, when } from "/lib.js";
const main = $("#main"), desk = $("#desk"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let shop = null, cat = "all", find = "", leave = null;
$("#year").textContent = new Date().getFullYear();

// ------------------------------------------------------------------ the products
const pic = p => p.img ? `/img/${p.img}.webp` : "/img/shield.webp";
const LABELLED = new Set(["fatboy", "supra"]); // (these pictures carry the word already)
const tag = () => h("span", { class: "tag", lang: "en" }, "blockspin");
const frame = (p, big) => h("span", { class: "pic" }, h("img", { class: "back", src: pic(p), alt: "", loading: big ? null : "lazy", "aria-hidden": "true" }), h("img", { class: "front", src: pic(p), alt: "", loading: big ? null : "lazy" }), !LABELLED.has(p.img) && tag());
const prices = p => h("p", { class: "prices" }, p.old > p.price && h("s", {}, h("span", { class: "vh" }, "السعر قبل: "), money(p.old)), h("strong", {}, money(p.price)));
const buy = p => p.link ? h("a", { class: "buy", href: p.link, target: "_blank", rel: "noopener", "aria-label": "شراء " + p.title }, "شراء") : h("button", { class: "buy ask", type: "button", onclick: () => support(p.id), "aria-label": "اطلب " + p.title + " من الدعم" }, "اطلبه من الدعم");
function card(p) {
  const e = h("article", { class: "card" }, h("a", { class: "see", href: "/p/" + p.id, "data-go": true }, frame(p), h("span", { class: "frieze thin", "aria-hidden": "true" }), h("h3", { dir: "auto" }, p.title)), prices(p), buy(p));
  if (!calm && matchMedia("(hover:hover)").matches) { e.addEventListener("pointermove", v => { const b = e.getBoundingClientRect(); e.style.setProperty("--ry", ((v.clientX - b.left) / b.width - .5) * 9 + "deg"); e.style.setProperty("--rx", (.5 - (v.clientY - b.top) / b.height) * 7 + "deg"); }); e.addEventListener("pointerleave", () => { e.style.removeProperty("--rx"); e.style.removeProperty("--ry"); }); }
  return e;
}
const plain = s => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064b-\u0652]/g, "");
function listed() { const q = plain(find.trim()); return shop.products.filter(p => (cat === "all" || p.cat === cat) && (!q || plain(p.title + " " + p.desc).includes(q))); }

function home() {
  document.title = "LOSTHAVEN | متجر بلوكسبين";
  const grid = h("div", { class: "grid" }), none = h("p", { class: "none", hidden: true }, "ما لقينا منتج بهذا الاسم. جرب كلمة ثانية، أو اسأل الدعم.");
  const fill = () => { const l = listed(); grid.replaceChildren(...l.map(card)); none.hidden = l.length > 0; };
  const chips = h("div", { class: "chips", role: "group", "aria-label": "الأقسام" }, [["all", "الكل"], ...shop.cats].map(([k, n]) => h("button", { type: "button", "aria-pressed": String(k === cat), onclick: ev => { cat = k; for (const b of chips.children) b.setAttribute("aria-pressed", String(b === ev.currentTarget)); fill(); } }, n)));
  const hero = h("section", { class: "hero" },
    h("canvas", { class: "stars", "aria-hidden": "true" }), h("div", { class: "moon", "aria-hidden": "true" }), h("img", { class: "town", src: "/img/town.webp", alt: "", fetchpriority: "high" }),
    h("div", { class: "words" }, h("img", { class: "crest", src: "/img/logo.webp", alt: "لوست هيفن", width: 620, height: 620 }), h("h1", {}, "متجر يوفر لك أرخص الأشياء اللي بروبكس في بلوكسبين"), h("p", {}, "أفضل متجر يوفر لك، وتسليم خلال 24 ساعة."), h("div", { class: "two" }, h("a", { class: "buy", href: "/#products", "data-go": true }, "شوف المنتجات"), h("button", { class: "ghost", type: "button", "data-support": true }, "تواصل مع الدعم"))));
  main.replaceChildren(hero, h("div", { class: "frieze", "aria-hidden": "true" }),
    h("section", { class: "products", id: "products" }, h("h2", {}, "أحدث المنتجات"), h("p", { class: "how" }, "اضغط شراء، وكمل الطلب في صفحة المنتج."), h("div", { class: "tools" }, chips, h("input", { type: "search", placeholder: "دور على منتج", "aria-label": "دور على منتج", value: find, oninput: e => { find = e.target.value; fill(); } })), grid, none),
    h("section", { class: "askus" }, h("div", {}, h("h2", {}, "عندك سؤال أو مشكلة في طلبك؟"), h("p", {}, "افتح تذكرة وكلمنا من هنا. الرد يوصلك في نفس المكان."), h("button", { class: "buy", type: "button", "data-support": true }, "تواصل مع الدعم"))));
  fill(); leave = scene(hero); gate(hero);
}

function product(id) {
  const p = shop.products.find(p => p.id === id); if (!p) return missing();
  document.title = p.title + " | LOSTHAVEN"; const url = location.origin + "/p/" + p.id, more = [...shop.products.filter(x => x !== p && x.cat === p.cat), ...shop.products.filter(x => x.cat !== p.cat)].slice(0, 4);
  main.replaceChildren(h("section", { class: "one" }, h("nav", { class: "trail", "aria-label": "مسار الصفحة" }, h("a", { href: "/#products", "data-go": true }, "المنتجات"), h("span", { "aria-hidden": "true" }, "‹"), h("span", { dir: "auto" }, p.title)),
    h("div", { class: "pair" }, h("div", { class: "show" }, frame(p, true)), h("div", { class: "panel" }, h("h1", { dir: "auto" }, p.title), p.desc && h("p", { class: "desc", dir: "auto" }, p.desc), prices(p), buy(p), p.link && h("p", { class: "note" }, "زر الشراء يفتح لك صفحة المنتج، وتكمل الدفع هناك."), h("div", { class: "share" }, h("button", { type: "button", onclick: () => copy(url, "انتسخ رابط المنتج") }, "نسخ الرابط"), h("a", { href: "https://wa.me/?text=" + encodeURIComponent(p.title + "\n" + url), target: "_blank", rel: "noopener" }, "واتساب"), h("button", { type: "button", onclick: () => support(p.id) }, "اسأل عن المنتج"))))),
    h("div", { class: "frieze", "aria-hidden": "true" }), h("section", { class: "products" }, h("h2", {}, "منتجات ثانية"), h("div", { class: "grid" }, more.map(card))));
}
const missing = () => main.replaceChildren(h("section", { class: "one lost" }, h("h1", {}, "الصفحة هذي ما هي موجودة"), h("p", {}, "يمكن المنتج انشال أو الرابط ناقص."), h("a", { class: "buy", href: "/", "data-go": true }, "ارجع للمتجر")));

// ------------------------------------------------------------------ the night behind the town, and the gate that opens on it
function scene(hero) {
  const c = $(".stars", hero), g = c.getContext("2d"), town = $(".town", hero); let raf, W, H, S = [], seen = true;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = c.width = hero.clientWidth * d; H = c.height = hero.clientHeight * d; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; S = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: r() * W, y: r() ** 1.4 * H * .75, r: (.35 + r() ** 5 * 1.5) * d, p: r() * 6.3, v: .4 + r() * 1.5 })); paint(0); };
  const paint = t => { g.clearRect(0, 0, W, H); for (const s of S) { g.globalAlpha = .35 + .5 * (.5 + .5 * Math.sin(s.p + t / 1000 * s.v)); g.fillStyle = s.p > 5 ? "#ffd9a0" : "#dcd6ff"; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } };
  const tick = t => { if (seen && !document.hidden) paint(t); raf = requestAnimationFrame(tick); };
  const move = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; town.style.setProperty("--mx", -x * 22 + "px"); town.style.setProperty("--my", -y * 8 + "px"); c.style.transform = `translate(${x * 10}px,${y * 6}px)`; };
  size(); addEventListener("resize", size); const io = new IntersectionObserver(l => seen = l[0].isIntersecting); io.observe(hero);
  if (!calm) { raf = requestAnimationFrame(tick); if (matchMedia("(hover:hover)").matches) hero.addEventListener("pointermove", move); }
  return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", size); };
}
function gate(hero) {
  let been; try { been = sessionStorage.getItem("gate"); sessionStorage.setItem("gate", "1"); } catch { }
  if (calm || been || location.hash) return;
  const g = h("div", { class: "gate", "aria-hidden": "true" }, h("i", { class: "leaf r" }), h("i", { class: "leaf l" })); hero.append(g); hero.classList.add("shut"); document.documentElement.classList.add("held");
  const open = () => { if (g.classList.contains("open")) return; g.classList.add("open"); hero.classList.remove("shut"); document.documentElement.classList.remove("held"); setTimeout(() => g.remove(), 2600); };
  const ready = s => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = s; });
  Promise.race([Promise.all([ready("/img/leaf.webp"), ready("/img/town.webp"), ready("/img/logo.webp"), document.fonts.ready]), new Promise(r => setTimeout(r, 5000))]).then(() => setTimeout(open, 900)); g.addEventListener("click", open);
}

// ------------------------------------------------------------------ support: the customer's own tickets (their secret keys stay in his browser)
let mine = disk.get("tickets", []), talk = null, about = "";
const keep = () => disk.set("tickets", mine = mine.slice(0, 20)), bar = (title, back) => h("div", { class: "bar" }, back && h("button", { type: "button", class: "icon", "aria-label": "رجوع", onclick: back }, "›"), h("h2", {}, title), h("button", { type: "button", class: "icon", "aria-label": "إغلاق", onclick: () => desk.close() }, "×"));
function support(product) { about = typeof product === "string" ? product : ""; if (!desk.open) desk.showModal(); document.documentElement.classList.add("held"); const live = mine[0]; if (about || !live) form(); else mine.length === 1 ? room(live) : all(); }
desk.addEventListener("close", () => { talk?.stop(); talk = null; desk.replaceChildren(); document.documentElement.classList.remove("held"); badge(); });
desk.addEventListener("click", e => { if (e.target === desk) desk.close(); });
function all() {
  talk?.stop(); talk = null; const list = h("ul", { class: "mine" }, mine.map(m => h("li", {}, h("button", { type: "button", onclick: () => room(m) }, h("b", {}, m.about || "سؤال عام"), h("span", {}, "تذكرة ", h("bdi", {}, m.id), "، ", when(m.at)), m.unread > 0 && h("i", {}, "رد جديد")))));
  desk.replaceChildren(bar("تذاكرك"), h("div", { class: "body" }, list, h("button", { class: "buy", type: "button", onclick: () => form() }, "تذكرة جديدة")));
}
function form() {
  talk?.stop(); talk = null; const err = h("p", { class: "err", role: "alert" }), name = h("input", { name: "name", maxlength: 40, autocomplete: "nickname", required: true, value: disk.get("name", "") }), sel = h("select", { name: "about" }, h("option", { value: "" }, "سؤال عام"), shop.products.map(p => h("option", { value: p.id }, p.title))), text = h("textarea", { name: "text", rows: 5, maxlength: 1000, required: true }), go = h("button", { class: "buy", type: "submit" }, "افتح التذكرة"); sel.value = about;
  desk.replaceChildren(bar("تواصل مع الدعم", mine.length ? all : null), h("form", { class: "body", onsubmit: async e => { e.preventDefault(); go.disabled = true; err.textContent = ""; try { const r = await ask("/api/ticket/new", { body: { name: name.value, about: sel.value, text: text.value } }); disk.set("name", name.value.trim()); const m = { id: r.ticket.id, key: r.key, about: r.ticket.about, at: r.ticket.created }; mine.unshift(m); keep(); room(m); } catch (x) { err.textContent = x.message; go.disabled = false; } } },
    h("label", {}, "اسمك", name), h("label", {}, "عن إيش؟", sel), h("label", {}, "رسالتك", text), h("p", { class: "note" }, "لا ترسل كلمة مرور حسابك لأي أحد، حتى لنا."), err, go)); (name.value ? text : name).focus();
}
function room(m) {
  talk?.stop(); const state = h("span", { class: "state" }), auth = "Ticket " + m.key, end = h("button", { type: "button", onclick: async () => { try { await ask("/api/ticket/close", { auth, body: {} }); toast("انقفلت التذكرة. إذا كتبت فيها تنفتح من جديد."); } catch (e) { toast(e.message); } } }, "إغلاق التذكرة");
  talk = chat({ me: "u", load: n => ask(`/api/ticket?seen=1&from=${n}`, { auth }), send: (text, from) => ask("/api/ticket/say", { auth, body: { text, from } }), onInfo: r => { if (r.gone) { if (r.gone.code === 404) { mine = mine.filter(x => x !== m); keep(); } return; } m.unread = 0; state.textContent = r.status === "closed" ? "مقفلة" : "مفتوحة"; state.dataset.s = r.status; end.hidden = r.status === "closed"; } });
  desk.replaceChildren(bar("تذكرة " + m.id, mine.length > 1 ? all : null), h("div", { class: "info" }, h("span", { dir: "auto" }, m.about || "سؤال عام"), state), talk.el, h("div", { class: "under" }, h("button", { type: "button", onclick: () => copy(location.origin + "/#t=" + m.key, "انتسخ رابط التذكرة. افتحه من أي جهاز وترجع لمحادثتك.") }, "نسخ رابط التذكرة"), h("button", { type: "button", onclick: () => { about = ""; form(); } }, "تذكرة جديدة"), end)); talk.focus();
}
async function badge() {
  if (document.hidden || desk.open) return; let n = 0;
  for (const m of mine.slice(0, 5)) try { const r = await ask("/api/ticket?from=9999", { auth: "Ticket " + m.key }); m.unread = r.unread; n += r.unread; m.id = r.id; m.about = r.about; m.at = r.created; } catch (e) { if (e.code === 404) mine = mine.filter(x => x !== m); else break; }
  keep(); const b = $("#helpnew"); b.hidden = !n; b.textContent = n; b.setAttribute("aria-label", n + " رد جديد");
}
setInterval(() => { if (mine.length) badge(); }, 20000);

// ------------------------------------------------------------------ the admin
const keeper = $("#gatekeeper"), login = $("#login"), staff = { get token() { return disk.get("admin", null); }, set token(v) { disk.set("admin", v); mark(); }, out() { staff.token = null; go("/"); }, refresh: async () => { shop = await ask("/api/store"); } };
const mark = () => { login.textContent = staff.token ? "لوحة الأدمن" : "تسجيل دخول"; };
login.addEventListener("click", () => {
  if (staff.token) return go("/admin"); const err = h("p", { class: "err", role: "alert" }), name = h("input", { name: "username", autocomplete: "username", required: true }), pass = h("input", { type: "password", name: "password", autocomplete: "current-password", required: true }), ok = h("button", { class: "buy", type: "submit" }, "دخول");
  keeper.replaceChildren(h("div", { class: "bar" }, h("h2", {}, "دخول الأدمن"), h("button", { type: "button", class: "icon", "aria-label": "إغلاق", onclick: () => keeper.close() }, "×")), h("form", { class: "body", onsubmit: async e => { e.preventDefault(); ok.disabled = true; err.textContent = ""; try { staff.token = (await ask("/api/admin/login", { body: { name: name.value, pass: pass.value } })).token; keeper.close(); go("/admin"); } catch (x) { err.textContent = x.message; ok.disabled = false; pass.select(); } } }, h("label", {}, "اسم المستخدم", name), h("label", {}, "كلمة المرور", pass), err, ok)); keeper.showModal(); name.focus();
});
keeper.addEventListener("click", e => { if (e.target === keeper) keeper.close(); });

// ------------------------------------------------------------------ going from page to page
async function page(first) {
  leave?.(); leave = null; const path = location.pathname, key = /^#t=([\w-]{20,80})$/.exec(location.hash)?.[1]; document.body.classList.toggle("admin", path === "/admin"); document.body.classList.toggle("home", path === "/");
  if (path === "/admin") { if (!staff.token) { history.replaceState(null, "", "/"); await page(first); return login.click(); } leave = (await import("/admin.js")).panel(main, staff); } else if (path === "/") home(); else if (path.startsWith("/p/")) product(path.slice(3)); else missing();
  if (key) { history.replaceState(null, "", path); let m = mine.find(x => x.key === key); if (!m) { m = { id: "", key, about: "", at: Date.now() }; try { const r = await ask("/api/ticket?from=9999", { auth: "Ticket " + key }); m.id = r.id; m.about = r.about; m.at = r.created; mine.unshift(m); keep(); } catch (e) { return toast(e.message); } } desk.showModal(); document.documentElement.classList.add("held"); room(m); }
  else if (location.hash) $(CSS.escape(location.hash.slice(1)) && "#" + CSS.escape(location.hash.slice(1)))?.scrollIntoView({ behavior: first || calm ? "auto" : "smooth" }); else if (!first) scrollTo(0, 0);
}
function go(to) { const same = new URL(to, location).pathname === location.pathname; history.pushState(null, "", to); if (same && location.hash) return $(location.hash)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" }); page(); }
document.addEventListener("click", e => { const a = e.target.closest("a[data-go]"); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(a.getAttribute("href")); } if (e.target.closest("[data-support]")) support(); });
addEventListener("popstate", () => page()); const head = () => document.body.classList.toggle("down", scrollY > innerHeight * .55); addEventListener("scroll", head, { passive: true });
mark();
try { shop = await ask("/api/store"); await page(true); head(); badge(); } catch (e) { console.error(e); main.replaceChildren(h("section", { class: "one lost" }, h("h1", {}, "المتجر ما فتح"), h("p", {}, e.message), h("button", { class: "buy", type: "button", onclick: () => location.reload() }, "جرب مرة ثانية"))); }
