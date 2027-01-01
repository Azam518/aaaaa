// The admin's panel: tickets, products, password. Everything here is checked again on the server.
import { h, ask, toast, chat, when } from "/lib.js";
export function panel(main, staff) {
  document.title = "لوحة الأدمن | LOSTHAVEN"; let talk = null, timer, alive = true, tab = "tickets", chosen = null, filter = "open", find = "", last = null;
  const call = async (path, body) => { const used = staff.token; try { return await ask(path, { auth: "Admin " + used, body }); } catch (e) { if (e.code === 401 && alive) { await new Promise(r => setTimeout(r, 1500)); if (staff.token && staff.token !== used) return call(path, body); if (!alive) throw e; /* (a new password gives a new login: an older call may come back refused) */ toast("انتهى تسجيل الدخول، ادخل مرة ثانية."); staff.out(); } throw e; } };
  const room = h("div", { class: "room" }), warn = h("p", { class: "warn", role: "alert", hidden: true });
  const tabs = h("div", { class: "chips", role: "group", "aria-label": "أقسام اللوحة" }, [["tickets", "التذاكر"], ["products", "المنتجات"], ["settings", "الإعدادات"]].map(([k, n]) => h("button", { type: "button", "aria-pressed": String(k === tab), onclick: () => show(k) }, n, k === "tickets" && h("i", { class: "count", hidden: true }))));
  main.replaceChildren(h("section", { class: "staff" }, h("div", { class: "head" }, h("h1", {}, "لوحة الأدمن"), tabs, h("button", { class: "ghost", type: "button", onclick: () => staff.out() }, "تسجيل خروج")), warn, room));
  function show(k) { tab = k; talk?.stop(); talk = null; [...tabs.children].forEach((b, i) => b.setAttribute("aria-pressed", String(["tickets", "products", "settings"][i] === k))); ({ tickets, products, settings })[k](); }

  // ---------------------------------------------------------------- tickets
  let list, side;
  function tickets() {
    list = h("ul", { class: "mine" }); side = h("div", { class: "side" }, h("p", { class: "none" }, "اختر تذكرة عشان تقرأها وترد عليها."));
    const f = h("div", { class: "chips small", role: "group", "aria-label": "حالة التذاكر" }, [["open", "المفتوحة"], ["closed", "المقفلة"], ["all", "الكل"]].map(([k, n]) => h("button", { type: "button", "aria-pressed": String(k === filter), onclick: ev => { filter = k; for (const b of f.children) b.setAttribute("aria-pressed", String(b === ev.currentTarget)); draw(); } }, n)));
    room.replaceChildren(h("div", { class: "split" + (chosen ? " picked" : "") }, h("div", { class: "queue" }, f, h("input", { type: "search", placeholder: "دور بالاسم أو الرقم", "aria-label": "دور بالاسم أو الرقم", value: find, oninput: e => { find = e.target.value; draw(); } }), list), side));
    if (last) draw(); if (chosen) openOne(chosen);
  }
  function draw() {
    if (!list?.isConnected || !last) return; const q = find.trim().toLowerCase(), l = last.filter(t => (filter === "all" || t.status === filter) && (!q || (t.id + " " + t.name + " " + t.about).toLowerCase().includes(q)));
    const had = document.activeElement?.dataset?.id;
    list.replaceChildren(...(l.length ? l.map(t => h("li", {}, h("button", { type: "button", "data-id": t.id, "aria-current": t.id === chosen ? "true" : null, onclick: () => openOne(t.id) }, h("b", { dir: "auto" }, t.name), h("span", { class: "about", dir: "auto" }, t.about || "سؤال عام"), h("span", { class: "last", dir: "auto" }, (t.lastBy === "a" ? "أنت: " : "") + (t.last || "")), h("time", {}, when(t.updated)), t.unread > 0 && h("i", {}, String(t.unread))))) : [h("li", { class: "none" }, last.length ? "ما فيه تذاكر هنا." : "ما وصلتك تذاكر للحين.")]));
    if (had) list.querySelector(`[data-id="${CSS.escape(had)}"]`)?.focus();
  }
  function openOne(id) {
    talk?.stop(); chosen = id; const t = last?.find(t => t.id === id); if (t) t.unread = 0; draw(); room.firstChild.classList.add("picked");
    const back = () => { talk?.stop(); talk = null; chosen = null; room.firstChild.classList.remove("picked"); side.replaceChildren(h("p", { class: "none" }, "اختر تذكرة عشان تقرأها وترد عليها.")); draw(); };
    const name = h("h2", { dir: "auto" }, t?.name || ""), what = h("span", { dir: "auto" }), lock = h("button", { type: "button" }), state = h("span", { class: "state" }); let status = "open";
    const info = r => { if (r.gone) return back(); status = r.status; name.textContent = r.name; what.textContent = (r.about || "سؤال عام") + " ، " + r.id; state.textContent = status === "closed" ? "مقفلة" : "مفتوحة"; state.dataset.s = status; lock.textContent = status === "closed" ? "فتح التذكرة" : "إغلاق التذكرة"; };
    lock.addEventListener("click", async () => { try { info({ ...(await call("/api/admin/status", { id, status: status === "closed" ? "open" : "closed" })) }); look(); } catch (e) { toast(e.message); } });
    let sure = false; const kill = h("button", { type: "button", class: "danger", onclick: async () => { if (!sure) { sure = true; kill.textContent = "متأكد؟ اضغط مرة ثانية للحذف"; setTimeout(() => { sure = false; kill.textContent = "حذف"; }, 4000); return; } try { await call("/api/admin/delete", { id }); back(); look(); toast("انحذفت التذكرة"); } catch (e) { toast(e.message); } } }, "حذف");
    talk = chat({ me: "a", load: n => call(`/api/admin/ticket?id=${id}&from=${n}`), send: (text, from) => call("/api/admin/say", { id, text, from }), onInfo: info });
    side.replaceChildren(h("div", { class: "bar" }, h("button", { type: "button", class: "icon back", "aria-label": "رجوع للتذاكر", onclick: back }, "›"), name, state), h("div", { class: "info" }, what, h("span", { class: "acts" }, lock, kill)), talk.el); if (matchMedia("(hover:hover)").matches) talk.focus();
  }
  async function look() {
    clearTimeout(timer); if (!alive) return;
    if (!document.hidden) try { const r = await call("/api/admin/tickets"); if (!alive) return; last = r.tickets; if (chosen) { const t = last.find(t => t.id === chosen); if (t) t.unread = 0; } const n = last.reduce((a, t) => a + t.unread, 0), c = tabs.querySelector(".count"); c.hidden = !n; c.textContent = n; document.title = (n ? `(${n}) ` : "") + "لوحة الأدمن | LOSTHAVEN"; warn.hidden = r.storage !== "temporary" && !r.error; warn.textContent = r.storage === "temporary" ? "انتبه: التذاكر ما تنحفظ الحين، وتروح إذا أعاد الموقع التشغيل. السبب: " + (r.error || "قاعدة البيانات ما انربطت") : r.error ? "آخر حفظ ما نجح: " + r.error : ""; draw(); } catch (e) { if (!alive) return; }
    if (alive) timer = setTimeout(look, 5000);
  }

  // ---------------------------------------------------------------- products
  let goods = null;
  async function products() {
    room.replaceChildren(h("p", { class: "none" }, "لحظة...")); try { goods = await call("/api/admin/products"); } catch (e) { return room.replaceChildren(h("p", { class: "err" }, e.message)); }
    if (tab === "products") shelf();
  }
  const saved = async r => { goods.products = r.products; await staff.refresh().catch(() => { }); };
  function shelf() {
    room.replaceChildren(h("button", { class: "buy new", type: "button", onclick: () => edit(null) }, "منتج جديد"), h("ul", { class: "shelf" }, goods.products.map((p, i) => h("li", { class: p.show ? "" : "off" }, h("img", { src: p.img ? `/img/${p.img}.webp` : "/img/shield.webp", alt: "", loading: "lazy" }), h("div", {}, h("b", { dir: "auto" }, p.title), h("span", {}, p.price + " ريال" + (p.old > p.price ? `، قبل ${p.old}` : "") + (p.show ? "" : "، مخفي")), !p.link && h("span", { class: "err" }, "ما له رابط شراء")), h("div", { class: "acts" }, h("button", { type: "button", "aria-label": "ارفع " + p.title, disabled: !i, onclick: () => shift(p, true) }, "فوق"), h("button", { type: "button", "aria-label": "نزل " + p.title, disabled: i === goods.products.length - 1, onclick: () => shift(p, false) }, "تحت"), h("button", { type: "button", onclick: () => edit(p) }, "تعديل"))))));
  }
  async function shift(p, up) { try { await saved(await call("/api/admin/product/move", { id: p.id, up })); shelf(); } catch (e) { toast(e.message); } }
  async function shrink(file) { const b = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = h("canvas", { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); let u = c.toDataURL("image/webp", .86); if (u.length > 8e5) u = c.toDataURL("image/webp", .6); return u; }
  function edit(p) {
    let picture = null, sure = false; const err = h("p", { class: "err", role: "alert" }), f = { title: h("input", { maxlength: 120, required: true, dir: "auto", value: p?.title || "" }), price: h("input", { type: "number", min: 0, step: "0.01", required: true, value: p?.price ?? "" }), old: h("input", { type: "number", min: 0, step: "0.01", value: p?.old || "" }), link: h("input", { type: "url", dir: "ltr", placeholder: "https://", value: p?.link || "" }), desc: h("textarea", { rows: 4, maxlength: 600, dir: "auto", value: p?.desc || "" }), cat: h("select", {}, goods.cats.map(([k, n]) => h("option", { value: k }, n))), show: h("input", { type: "checkbox" }) };
    f.cat.value = p?.cat || "game"; f.show.checked = p ? p.show : true; const look = h("img", { class: "look", alt: "", src: p?.img ? `/img/${p.img}.webp` : "/img/shield.webp" }), ok = h("button", { class: "buy", type: "submit" }, "حفظ");
    const kill = p && h("button", { type: "button", class: "danger", onclick: async () => { if (!sure) { sure = true; kill.textContent = "متأكد؟ اضغط مرة ثانية للحذف"; setTimeout(() => { sure = false; kill.textContent = "حذف المنتج"; }, 4000); return; } try { await saved(await call("/api/admin/product/delete", { id: p.id })); shelf(); toast("انحذف المنتج"); } catch (e) { toast(e.message); } } }, "حذف المنتج");
    room.replaceChildren(h("form", { class: "edit", onsubmit: async e => { e.preventDefault(); ok.disabled = true; err.textContent = ""; try { await saved(await call("/api/admin/product", { id: p?.id, title: f.title.value, price: f.price.value, old: f.old.value || 0, link: f.link.value, desc: f.desc.value, cat: f.cat.value, show: f.show.checked, picture })); shelf(); toast("انحفظ المنتج"); } catch (x) { err.textContent = x.message; ok.disabled = false; } } },
      h("h2", {}, p ? "تعديل المنتج" : "منتج جديد"), h("div", { class: "cols" }, h("label", { class: "drop" }, look, h("span", {}, "غير الصورة"), h("input", { type: "file", accept: "image/*", class: "vh", onchange: async e => { const x = e.target.files[0]; if (!x) return; try { picture = await shrink(x); look.src = picture; } catch { err.textContent = "الصورة هذي ما تنقرا. جرب صورة ثانية."; } } })), h("div", { class: "fields" }, h("label", {}, "اسم المنتج", f.title), h("div", { class: "row" }, h("label", {}, "السعر بالريال", f.price), h("label", {}, "السعر قبل (اختياري)", f.old), h("label", {}, "القسم", f.cat)), h("label", {}, "رابط الشراء", f.link), h("label", {}, "الوصف", f.desc), h("label", { class: "tick" }, f.show, "يظهر في المتجر"))), err, h("div", { class: "acts" }, ok, h("button", { class: "ghost", type: "button", onclick: shelf }, "إلغاء"), kill)));
  }

  // ---------------------------------------------------------------- password
  function settings() {
    const err = h("p", { class: "err", role: "alert" }), a = h("input", { type: "password", autocomplete: "current-password", required: true }), b = h("input", { type: "password", autocomplete: "new-password", minlength: 8, required: true }), ok = h("button", { class: "buy", type: "submit" }, "غير كلمة المرور");
    room.replaceChildren(h("form", { class: "edit narrow", onsubmit: async e => { e.preventDefault(); ok.disabled = true; err.textContent = ""; try { staff.token = (await call("/api/admin/password", { old: a.value, pass: b.value })).token; a.value = b.value = ""; toast("تغيرت كلمة المرور"); } catch (x) { err.textContent = x.why === "login" ? "كلمة المرور الحالية غلط." : x.message; } ok.disabled = false; } }, h("h2", {}, "كلمة المرور"), h("p", { class: "note" }, "خلها طويلة وما تستخدمها في مكان ثاني. الأجهزة الثانية تطلع من اللوحة بعد التغيير."), h("label", {}, "كلمة المرور الحالية", a), h("label", {}, "كلمة المرور الجديدة", b), err, h("div", { class: "acts" }, ok)));
  }
  show("tickets"); look(); return () => { alive = false; clearTimeout(timer); talk?.stop(); };
}
