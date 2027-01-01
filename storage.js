// Where tickets and edited products are kept. A container's own disk is wiped when it sleeps or is published again,
// so the published site keeps them in Cloud Firestore.
//
// It uses the normal Firebase Web SDK ("firebase") and NOT firebase-admin: in Google AI Studio the server's own service
// account has no right to the database (7 PERMISSION_DENIED). Strangers are kept out by KEY: firestore.rules opens one
// folder only, and only this server knows its name.
//
// A store needs: all(prefix) -> [[name, text]], get(name) -> text or null, set(name, text), del(name)
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KEY } from "../config.js";

const CONFIG = "firebase-applet-config.json"; // AI Studio writes it when Firebase is set up for this app
const SPACE = process.argv.includes("--preview") ? "preview" : "live"; // the preview never touches the real tickets

function folder(dir) {
  dir = join(dir, SPACE); mkdirSync(dir, { recursive: true });
  const f = n => join(dir, n + ".json");
  return {
    kind: "folder",
    async all(p) { return readdirSync(dir).filter(n => n.startsWith(p) && n.endsWith(".json")).map(n => [n.slice(0, -5), readFileSync(join(dir, n), "utf8")]); },
    async get(n) { return existsSync(f(n)) ? readFileSync(f(n), "utf8") : null; },
    async set(n, s) { writeFileSync(f(n) + ".tmp", s); renameSync(f(n) + ".tmp", f(n)); },
    async del(n) { rmSync(f(n), { force: true }); },
  };
}

async function firestore() {
  const c = JSON.parse(readFileSync(CONFIG, "utf8")), { initializeApp, getApps } = await import("firebase/app"), F = await import("firebase/firestore/lite");
  const fs = F.getFirestore(getApps()[0] || initializeApp(c), c.firestoreDatabaseId || "(default)");
  if (process.env.FIRESTORE_EMULATOR_HOST) { const [h, p] = process.env.FIRESTORE_EMULATOR_HOST.split(":"); F.connectFirestoreEmulator(fs, h, +p); }
  const col = F.collection(fs, "losthaven_store", KEY, SPACE), id = F.documentId();
  return {
    kind: "firestore",
    async all(p) { const q = await F.getDocs(F.query(col, F.where(id, ">=", p), F.where(id, "<", p + "\uf8ff"), F.orderBy(id))); return q.docs.map(d => [d.id, d.get("d")]); },
    async get(n) { const d = await F.getDoc(F.doc(col, n)); return d.exists() ? d.get("d") : null; },
    async set(n, s) { await F.setDoc(F.doc(col, n), { d: s }); },
    async del(n) { await F.deleteDoc(F.doc(col, n)); },
  };
}

// state.kind: "firestore" or "folder" = kept; "temporary" = lost at the next restart (state.error says why)
export async function openStore(onReady) {
  const state = { kind: "temporary", error: null, saved: null }; let st = null;
  const waiting = new Map(), busy = new Map(); // what is not in the store yet, and what is being written
  async function connect() {
    try {
      if (process.env.DATA_DIR) st = folder(process.env.DATA_DIR);
      else if (existsSync(CONFIG)) st = await firestore();
      else if (process.env.K_SERVICE) throw Error(`there is no ${CONFIG}: set up Firebase (Cloud Firestore) for this app, then publish again`);
      else st = folder("data");
      await st.set("probe", String(Date.now())); // (it can be written, not only read)
      await onReady(st); state.kind = st.kind; state.error = null; state.saved = Date.now();
      for (const n of waiting.keys()) write(n);
      console.log(`[store] ${st.kind} (${SPACE}): ready`);
    } catch (e) {
      st = null; state.kind = "temporary"; state.error = String(e?.message || e).slice(0, 300); console.error("[store] NOT SAVING:", state.error);
      setTimeout(connect, 30000).unref?.();
    }
  }
  // one write at a time for each name; only the newest text counts
  function write(n) {
    if (busy.has(n) || !st || state.kind === "temporary") return busy.get(n) || Promise.resolve();
    const go = (async () => {
      let tries = 0;
      while (waiting.has(n)) {
        const v = waiting.get(n);
        try { await (v === null ? st.del(n) : st.set(n, v)); if (waiting.get(n) === v) waiting.delete(n); state.saved = Date.now(); state.error = null; tries = 0; }
        catch (e) { state.error = String(e?.message || e).slice(0, 300); console.error("[store]", state.error); if (++tries > 4) break; await new Promise(r => setTimeout(r, 400 * 2 ** tries)); }
      }
    })().finally(() => busy.delete(n));
    busy.set(n, go); return go;
  }
  const put = (n, v) => { waiting.set(n, v); return write(n); };
  await connect();
  setInterval(() => { for (const n of waiting.keys()) write(n); }, 20000).unref();
  return { state, save: (n, o) => put(n, JSON.stringify(o)), remove: n => put(n, null), read: async n => waiting.has(n) ? waiting.get(n) : st ? st.get(n) : null, reload: async () => { if (st) await onReady(st); }, flush: () => Promise.all([...waiting.keys()].map(write)) };
}
