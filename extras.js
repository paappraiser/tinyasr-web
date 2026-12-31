"use strict";
// Dim screen and "record now, transcribe later".
(() => {
const css = document.createElement("style");
css.textContent = `
#later { display:flex; gap:10px; align-items:center; margin:10px 2px 0; cursor:pointer; }
#later input { width:22px; height:22px; flex:none; margin:0; accent-color:var(--blue); }
#later small { display:block; }
#dim { width:100%; margin-bottom:10px; }
#black { position:fixed; inset:0; z-index:100; background:#000; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; cursor:none; display:flex; align-items:center; justify-content:center; }
#black span { color:#777; font-size:15px; transition:opacity 1s; pointer-events:none; }
.clip { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:10px 12px; margin-top:8px; }
.clip small { display:block; }
.clip div { display:flex; gap:8px; margin-top:8px; }
.clip button { flex:1; padding:8px; }`;
document.head.append(css);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// ---------- dim screen ----------
const hint = el("span", { textContent: "Still recording. Double-tap to come back." });
const black = el("div", { id: "black", hidden: true }, hint);
const dimBtn = el("button", { id: "dim", textContent: "Dim screen", hidden: true });
document.body.append(black);
$("status").before(dimBtn);
const theme = document.querySelector('meta[name="theme-color"]');
let lastTap = 0, fade;
const showHint = () => { hint.style.opacity = 1; clearTimeout(fade); fade = setTimeout(() => hint.style.opacity = 0, 2500); };
dimBtn.onclick = () => {
  dimBtn.blur(); black.hidden = false; lastTap = 0; theme.content = "#000000"; showHint();
  document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
};
function undim() {
  if (black.hidden) return;
  black.hidden = true; theme.content = "#2f6fde";
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
black.addEventListener("click", e => {
  e.preventDefault();
  const now = Date.now();
  if (now - lastTap < 450) undim(); else { lastTap = now; showHint(); }
});
black.addEventListener("contextmenu", e => e.preventDefault());
addEventListener("keydown", e => { if (!black.hidden && e.key === "Escape") undim(); });
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) undim(); });

// ---------- storage for recordings ----------
const box = el("input", { type: "checkbox", id: "laterbox", checked: store.get(KEY + ".later") === "1" });
box.onchange = () => { store.set(KEY + ".later", box.checked ? "1" : "0"); buttons(); };
$("rec").after(el("label", { id: "later" }, box, el("span", {}, "Record now, transcribe later", el("small", { textContent: "Saves battery during long sessions" }))));
const clipsEl = el("div"), clipsHead = el("h2", { textContent: "Saved recordings" });
const clipsWrap = el("section", { hidden: true }, clipsHead, clipsEl);
document.querySelector("h2").before(clipsWrap);

let idb;
const openDb = () => idb ||= new Promise((ok, no) => {
  const r = indexedDB.open("voicenotes-audio", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("clips", { keyPath: "id" }); r.result.createObjectStore("parts"); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function tx(mode, f) {
  const d = await openDb();
  return new Promise((ok, no) => {
    const t = d.transaction(["clips", "parts"], mode), r = f(t.objectStore("clips"), t.objectStore("parts"));
    t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error("storage error"));
  });
}
const range = id => IDBKeyRange.bound([id, 0], [id, Infinity]);

// 8-bit mu-law: about 58 MB per hour
const enc = new Uint8Array(65536), dec = new Float32Array(256);
for (let i = 0; i < 256; i++) { const u = (i - 128) / 127; dec[i] = Math.sign(u) * (Math.pow(256, Math.abs(u)) - 1) / 255; }
for (let i = 0; i < 65536; i++) { const v = (i - 32768) / 32767; enc[i] = 128 + Math.round(Math.sign(v) * Math.log1p(255 * Math.min(1, Math.abs(v))) / Math.log(256) * 127); }

let cur = null, buf = [], bufLen = 0, clips = [], job = null, chain = Promise.resolve();
window.beginRec = () => {
  if (!box.checked) { begin(); worker.postMessage({ t: "start" }); return; }
  cur = { id: Date.now(), len: 0, n: 0, text: false }; buf = []; bufLen = 0;
  navigator.storage?.persist?.().catch(() => {});
  setTimeout(() => state === "rec" && cur && say("Recording for later… 0:00"));
};
const clock = n => { const s = Math.floor(n / 16000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`; };
function flush() {
  if (!bufLen) return chain;
  const part = new Uint8Array(bufLen); let o = 0;
  for (const b of buf) { part.set(b, o); o += b.length; }
  buf = []; bufLen = 0;
  cur.len += part.length;
  const meta = { ...cur, n: ++cur.n };
  chain = chain.then(() => tx("readwrite", (c, p) => { p.put(part.buffer, [meta.id, meta.n]); c.put(meta); }))
    .catch(() => { if (cur) finishLater(true); });
  return chain;
}
window.route = a => {
  if (!cur) return worker.postMessage({ t: "audio", a }, [a.buffer]);
  const b = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) b[i] = enc[Math.max(0, Math.min(65535, Math.round(a[i] * 32767) + 32768))];
  buf.push(b); bufLen += b.length;
  say("Recording for later… " + clock(cur.len + bufLen));
  if (bufLen >= 16000 * 5) flush();
};
window.stopLater = () => { if (!cur) return false; finishLater(); return true; };
async function finishLater(full) {
  closeMic(); set("wait");
  const p = full ? chain : flush();
  cur = null; buf = []; bufLen = 0;
  await p; await loadClips(); set("idle");
  say(full ? "Storage is full or unavailable, so recording stopped. What was captured is saved below." : "Recording saved. Tap Transcribe below whenever you're ready.");
}

async function loadClips() { try { clips = (await tx("readonly", c => c.getAll())).reverse(); } catch { clips = []; } drawClips(); }
function drawClips() {
  clipsWrap.hidden = !clips.length; clipsEl.textContent = "";
  const idle = state === "idle";
  for (const c of clips) {
    const go = el("button", { textContent: c.text ? "Transcribe again" : "Transcribe", disabled: !idle || !ready, onclick: () => transcribe(c) });
    const del = el("button", { textContent: "Delete", disabled: !idle, onclick: async () => {
      if (!confirm("Delete this recording? Any transcript stays in your notes.")) return;
      await tx("readwrite", (s, p) => { s.delete(c.id); p.delete(range(c.id)); }); loadClips();
    } });
    clipsEl.append(el("div", { className: "clip" },
      new Date(c.id).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
      el("small", { textContent: clock(c.len) + (c.text ? " · transcribed" : " · not transcribed yet") }),
      el("div", {}, go, del)));
  }
}

// ---------- transcribe in ~5 minute pieces, cut at a quiet moment ----------
const SEG = 16000 * 300;
function quietCut(a) {
  let best = a.length, low = Infinity;
  for (let i = Math.max(0, a.length - 16000 * 10); i + 4800 <= a.length; i += 1600) {
    let e = 0; for (let j = i; j < i + 4800; j++) e += a[j] * a[j];
    if (e < low) { low = e; best = i + 2400; }
  }
  return best;
}
const runSeg = a => new Promise((ok, no) => {
  job.ok = ok; job.no = no; job.seg = a.length;
  begin();
  worker.postMessage({ t: "file", a }, [a.buffer]);
});
async function transcribe(c) {
  if (ta.value.trim()) pick(null);
  job = { at: 0, total: c.len };
  worker.onmessage = onSeg;
  set("wait"); bar(0); say("Transcribing… 0%");
  try {
    let carry = new Float32Array(0);
    for (let i = 1; i <= c.n; i++) {
      const b = new Uint8Array(await tx("readonly", (s, p) => p.get([c.id, i])));
      const all = new Float32Array(carry.length + b.length); all.set(carry);
      for (let j = 0; j < b.length; j++) all[carry.length + j] = dec[b[j]];
      carry = all;
      if (carry.length >= SEG && i < c.n) { const k = quietCut(carry); await runSeg(carry.slice(0, k)); carry = carry.slice(k); }
    }
    if (carry.length) await runSeg(carry);
    c.text = true; await tx("readwrite", s => s.put(c));
    say(ta.value.trim() ? "Done. The transcript is saved in your notes." : "Done, but no speech was found.");
  } catch (err) { say("Transcription stopped: " + err.message + ". The recording is still saved."); }
  job = null; worker.onmessage = onEngine; bar(null); set("idle");
}
function onSeg({ data: m }) {
  if (m.t === "prog") { const v = Math.min(1, (job.at + m.v * job.seg) / job.total); bar(v); say(`Transcribing… ${Math.round(v * 100)}%`); }
  else if (m.t === "done") { live = []; show(); job.at += job.seg; job.ok(); }
  else if (m.t === "err") job.no(new Error(m.msg));
  else onEngine({ data: m });
}

// ---------- hooks ----------
const baseButtons = buttons;
buttons = function () {
  baseButtons();
  const idle = state === "idle";
  box.disabled = !idle;
  dimBtn.hidden = state !== "rec";
  if (state !== "rec") undim();
  if (!ready && (box.checked || !idle)) {
    $("rec").disabled = !(idle || state === "rec");
    $("rec").textContent = state === "rec" ? "■ Stop" : idle ? "● Record" : "Please wait…";
  }
  drawClips();
};
$("rec").onclick = () => {
  if (state === "rec") return stop();
  if (state !== "idle") return;
  if (box.checked || ready) return record();
  if (failed) boot();
};
const baseEngine = onEngine;
onEngine = e => { if (!ready && (cur || state !== "idle") && e.data.t === "ready") { ready = true; buttons(); return; } baseEngine(e); };
if (worker) worker.onmessage = onEngine;
addEventListener("pagehide", () => { if (cur) flush(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && cur) flush(); });
buttons(); loadClips();
})();
