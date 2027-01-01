// small helpers that every page uses. Text always goes in as text, never as HTML.
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else if (k === "value") e.value = v; else if (v === true) e.setAttribute(k, ""); else e.setAttribute(k, v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
}
export const money = n => h("span", { class: "sar" }, h("bdi", {}, Number.isInteger(n) ? String(n) : n.toFixed(2)), h("span", { class: "riyal", role: "img", "aria-label": "ريال سعودي" }, "\u20c1"));
export const WHY = { slow: "محاولات كثيرة، انتظر شوي وجرب مرة ثانية.", empty: "اكتب رسالتك أول.", name: "اكتب اسمك عشان نعرف نرد عليك.", full: "التذكرة امتلت. افتح تذكرة جديدة وكمل فيها.", ticket: "التذكرة هذي محذوفة أو رابطها غلط.", login: "الاسم أو كلمة المرور غلط.", title: "اكتب اسم المنتج.", link: "الرابط لازم يبدأ بـ https://", picture: "الصورة كبيرة أو ما تنقرا. جرب صورة ثانية.", short: "كلمة المرور لازم تكون 8 حروف أو أكثر.", net: "ما فيه اتصال بالموقع. شيك على النت وجرب مرة ثانية." };
export async function ask(path, { auth, body } = {}) {
  let r; try { r = await fetch(path, { method: body ? "POST" : "GET", headers: { ...(auth ? { authorization: auth } : {}), ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" }); } catch { throw Object.assign(Error(WHY.net), { why: "net" }); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(WHY[o.error] || "صار خطأ في الموقع. جرب مرة ثانية بعد شوي."), { why: o.error, code: r.status }); return o;
}
export const disk = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
export function when(t) { const d = new Date(t), now = new Date(), hm = d.toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }); return d.toDateString() === now.toDateString() ? hm : d.toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short" }) + "، " + hm; }
let tt; export function toast(text) { let e = $("#toast"); if (!e) document.body.append(e = h("div", { id: "toast", role: "status" })); (($("dialog[open]")) || document.body).append(e); e.textContent = text; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2800); }
export async function copy(text, done) { try { await navigator.clipboard.writeText(text); toast(done); } catch { prompt("انسخه من هنا:", text); } }

// a chat: messages, a box to write in, and new messages by themselves while it is open
export function chat({ me, load, send, onInfo, empty }) {
  const log = h("div", { class: "log", role: "log", "aria-live": "polite", tabindex: "0" }), box = h("textarea", { rows: 1, maxlength: 1000, placeholder: "اكتب رسالتك", "aria-label": "اكتب رسالتك" }), go = h("button", { class: "send", type: "submit" }, "إرسال"), err = h("p", { class: "err", role: "alert" });
  let n = 0, alive = true, timer, busy = Promise.resolve();
  const line = m => h("div", { class: "msg " + (m.f === me ? "mine" : "theirs") }, h("p", { dir: "auto" }, m.x), h("time", {}, when(m.t)));
  function take(r) { const low = log.scrollHeight - log.scrollTop - log.clientHeight < 90, from = r.total - r.msgs.length; const fresh = r.msgs.slice(Math.max(0, n - from)); if (!n) log.replaceChildren(); if (fresh.length) { log.append(...fresh.map(line)); n = r.total; if (low || fresh.some(m => m.f === me)) log.scrollTop = log.scrollHeight; } if (!n && empty) log.replaceChildren(h("p", { class: "none" }, empty)); onInfo?.(r); }
  const step = fn => busy = busy.then(fn, fn);
  async function look() { clearTimeout(timer); if (!alive) return; if (!document.hidden) await step(async () => { try { take(await load(n)); err.textContent = ""; } catch (e) { err.textContent = e.message; if (e.code === 404 || e.code === 401) { alive = false; onInfo?.({ gone: e }); } } }); if (alive) timer = setTimeout(look, 3000); }
  const size = () => { box.style.height = "auto"; box.style.height = Math.min(box.scrollHeight, 130) + "px"; };
  const form = h("form", { class: "write", onsubmit: async ev => { ev.preventDefault(); const x = box.value.trim(); if (!x || go.disabled) return box.focus(); go.disabled = true; await step(async () => { try { take(await send(x, n)); box.value = ""; size(); err.textContent = ""; } catch (e) { err.textContent = e.message; } }); go.disabled = false; box.focus(); } }, box, go);
  box.addEventListener("input", size); box.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover:hover)").matches) { e.preventDefault(); form.requestSubmit(); } });
  const wake = () => { if (!document.hidden) look(); }; document.addEventListener("visibilitychange", wake); look();
  return { el: h("div", { class: "chat" }, log, err, form), stop() { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", wake); }, focus() { box.focus(); } };
}
