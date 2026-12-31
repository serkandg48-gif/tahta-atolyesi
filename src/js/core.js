/* Çekirdek yardımcılar. Her şey tek bir T nesnesinde durur. */
"use strict";
const T = (window.T = {
  sections: {},     // bölüm kayıtları: id -> {title, icon, tone, render}
  widgets: {},      // ders ekranı araçları
  tools: {},        // tam ekran araçlar (manipülatif, simülasyon)
});

/* append/replaceChildren/prepend: null, false, undefined atlanır */
(function () {
  for (const name of ["append", "prepend", "replaceChildren"]) {
    for (const proto of [Element.prototype, DocumentFragment.prototype]) {
      const orig = proto[name];
      proto[name] = function (...k) { return orig.apply(this, k.flat(Infinity).filter((x) => x != null && x !== false)); };
    }
  }
})();

/* h('div.class#id', {attrs}, ...children) */
T.h = function h(tag, attrs, ...kids) {
  const m = /^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i.exec(tag) || [];
  const el = document.createElement(m[1] || "div");
  (m[2] || "").replace(/([.#])([\w-]+)/g, (_, k, v) => {
    if (k === ".") el.classList.add(v); else el.id = v;
  });
  if (attrs && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) {
    kids.unshift(attrs); attrs = null;
  }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "style" && typeof v === "object") { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith("--")) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
      else if (k === "html") el.innerHTML = v;
      else if (k === "class") el.className += " " + v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
  }
  T.append(el, kids);
  return el;
};
T.append = function (el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return el;
};
T.svg = function (tag, attrs = {}, ...kids) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v);
  }
  for (const k of kids.flat(Infinity)) if (k != null) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
};
T.$ = (s, r = document) => r.querySelector(s);
T.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
T.uid = () => Math.random().toString(36).slice(2, 9);
T.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
T.rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
T.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
T.shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
T.fmt = (n) => new Intl.NumberFormat("tr-TR").format(n);
T.money = (n) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " TL";
T.trLower = (s) => s.toLocaleLowerCase("tr-TR");
T.trUpper = (s) => s.toLocaleUpperCase("tr-TR");
T.pad = (n) => String(n).padStart(2, "0");
T.isoDate = (d = new Date()) => `${d.getFullYear()}-${T.pad(d.getMonth() + 1)}-${T.pad(d.getDate())}`;
T.GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
T.AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
T.longDate = (d = new Date()) => `${d.getDate()} ${T.AYLAR[d.getMonth()]} ${T.GUNLER[d.getDay()]}`;

/* ---------- Ses ---------- */
T.sound = (() => {
  let ctx = null;
  const ac = () => {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    return ctx;
  };
  function tone(freq, dur = 0.15, type = "sine", vol = 0.2, when = 0) {
    const c = ac(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + when); o.stop(c.currentTime + when + dur + 0.02);
    } catch (e) {}
  }
  return {
    tick: () => tone(1200, 0.03, "square", 0.05),
    pop: () => tone(660, 0.08, "triangle", 0.15),
    ok: () => { tone(660, 0.12, "triangle", 0.18); tone(990, 0.18, "triangle", 0.18, 0.1); },
    no: () => tone(180, 0.25, "sawtooth", 0.08),
    bell: () => { [0, 0.35, 0.7].forEach((t) => { tone(880, 0.6, "sine", 0.25, t); tone(1320, 0.4, "sine", 0.08, t); }); },
    drum: () => { for (let i = 0; i < 10; i++) tone(120 + Math.random() * 60, 0.05, "square", 0.05, i * 0.06); },
    unlock: () => { const c = ac(); if (c && c.state === "suspended") c.resume().catch(() => {}); return c; },
    ctx: () => { const c = ac(); if (c && c.state === "suspended") c.resume().catch(() => {}); return c; },
    /* süre bitince çalan sesler; öğretmen seçer */
    alarm(tur = "zil") {
      const c = ac(); if (!c) return; if (c.state === "suspended") c.resume().catch(() => {});
      const t0 = c.currentTime + 0.02;
      const ton = (f, bas, sure, vol, tip = "sine", f2) => { try { const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t0 + bas); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + bas + sure * 0.6); g.gain.setValueAtTime(0.0001, t0 + bas); g.gain.exponentialRampToValueAtTime(vol, t0 + bas + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + bas + sure); o.connect(g).connect(c.destination); o.start(t0 + bas); o.stop(t0 + bas + sure + 0.05); } catch (e) {} };
      const gurultu = (bas, sure, vol, frek, q = 1) => { try { const n = Math.floor(c.sampleRate * sure), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = frek; f.Q.value = q; const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start(t0 + bas); } catch (e) {} };
      if (tur === "zil") { /* okul zili: çekiç çanı hızla döver */ for (let i = 0; i < 26; i++) { const b = i * 0.075; ton(1720, b, 0.22, 0.09, "triangle"); ton(2580, b, 0.16, 0.04); ton(3440, b, 0.1, 0.025); } }
      else if (tur === "gong") { [[98, 0.35], [196.4, 0.18], [293, 0.12], [412, 0.08], [587, 0.05]].forEach(([f, v]) => ton(f, 0, 4.2, v)); }
      else if (tur === "nazik") { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { ton(f, i * 0.18, 1.6, 0.18); ton(f * 2.01, i * 0.18, 0.8, 0.04); }); [0, 1].forEach((k) => [1046.5, 783.99].forEach((f, i) => ton(f, 1.1 + k * 0.5 + i * 0.18, 1.2, 0.12))); }
      else if (tur === "dijital") { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) ton(2000, k * 0.9 + i * 0.13, 0.08, 0.12, "square"); }
      else if (tur === "kus") { for (let i = 0; i < 7; i++) { const b = i * 0.22 + (i > 3 ? 0.3 : 0); ton(2600 + Math.random() * 600, b, 0.12, 0.13, "sine", 4200); ton(3800, b + 0.1, 0.06, 0.06, "sine", 2900); } }
      else if (tur === "alkis") { for (let i = 0; i < 60; i++) gurultu(Math.random() * 2.2, 0.06, 0.5 + Math.random() * 0.4, 1200 + Math.random() * 1400, 0.8); ton(880, 0, 0.3, 0.05); }
      else if (tur === "tik") { ton(1200, 0, 0.05, 0.1, "square"); }
    },
    ALARMLAR: [["zil", "Okul zili"], ["nazik", "Nazik çan"], ["gong", "Gong"], ["kus", "Kuş cıvıltısı"], ["alkis", "Alkış"], ["dijital", "Bip bip"], ["yok", "Sessiz"]],
  };
})();

/* ---------- Bildirim ve pencere ---------- */
T.toast = function (msg, ms = 2600) {
  const el = T.h("div.toast", { role: "status" }, msg);
  T.$("#layer").append(el);
  setTimeout(() => el.remove(), ms);
};
T.modal = function ({ title, body, actions = [], wide = false, onClose, ust = false }) {
  const close = () => { scrim.remove(); document.removeEventListener("keydown", onKey); onClose && onClose(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  const box = T.h("div.modal", { role: "dialog", "aria-modal": "true", "aria-label": title, style: wide ? { width: "min(1100px, 100%)" } : null },
    title ? T.h("div.modal-bas", T.h("h2", title), T.h("button.modal-x", { "aria-label": "Kapat", title: "Kapat", onclick: () => close() }, T.icon("close"))) : null,
    body,
    actions.length ? T.h("div.modal-actions", actions.map((a) =>
      T.h("button.btn." + (a.tone || "c-chalk"), { onclick: () => { const r = a.onClick ? a.onClick() : null; if (r !== false) close(); } }, a.label))) : null
  );
  const scrim = T.h("div.scrim", { onclick: (e) => { if (e.target === scrim) close(); } }, box);
  if (!ust) T.$$("#layer > .scrim").forEach((x) => x._kapat ? x._kapat() : x.remove()); scrim._kapat = close; T.$("#layer").append(scrim);
  document.addEventListener("keydown", onKey);
  const f = box.querySelector("input, textarea, select, button");
  f && setTimeout(() => f.focus(), 30);
  return { close, box };
};
/* Nöbetçi: açıksa her okul günü sıradaki gelen öğrenciye geçer */
T.nobetciOto = (c = T.store.activeClass()) => ((T.store.get().nobetOto || {})[c.id] !== false);
T.nobetci = function (c = T.store.activeClass()) {
  const s = T.store.get();
  if (!T.nobetciOto(c)) { const id = (s.duties[c.id] || {})["Nöbetçi"]; return c.students.find((x) => x.id === id) || null; }
  if (!c.students.length) return null;
  const n = Math.max(1, T.cal.dayNumber()), day = (s.attendance[c.id] || {})[T.isoDate()] || {};
  for (let k = 0; k < c.students.length; k++) { const st = c.students[(n - 1 + k) % c.students.length]; if (day[st.id] !== "yok") return st; }
  return c.students[(n - 1) % c.students.length];
};
/* Görevliler: [görev adı, öğrenci] listesi. Nöbetçi kendiliğinden dönebilir. */
T.gorevliler = function (c = T.store.activeClass()) {
  const dt = T.store.get().duties[c.id] || {};
  return Object.entries(dt).map(([g, sid]) => [g, g === "Nöbetçi" ? T.nobetci(c) : c.students.find((x) => x.id === sid)]).filter((x) => x[1]);
};
T.gorevliPenceresi = function (c = T.store.activeClass(), sonra) {
  const h = T.h; let m;
  const yaz = (fn) => { T.store.update((st) => { st.duties[c.id] = st.duties[c.id] || {}; fn(st.duties[c.id]); }); };
  const govde = h("div", { style: { display: "grid", gap: "10px" } });
  const ciz = () => {
    const dt = T.store.get().duties[c.id] || {};
    const satirlar = Object.entries(dt).map(([g, sid]) => {
      const otoN = g === "Nöbetçi" && T.nobetciOto(c);
      const st = otoN ? T.nobetci(c) : c.students.find((x) => x.id === sid);
      const ad = h("input.in", { value: g, "aria-label": "Görev adı", style: { fontWeight: 800 }, onchange: (e) => {
        const yeni = e.target.value.trim(); if (!yeni || yeni === g) { e.target.value = g; return; }
        if (dt[yeni] !== undefined) { T.toast("Bu adla bir görev zaten var"); e.target.value = g; return; }
        yaz((d) => { const o = {}; Object.entries(d).forEach(([k, v]) => (o[k === g ? yeni : k] = v)); Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, o); }); ciz();
      } });
      const sec = otoN ? h("div.hint", "Bugün " + (st ? st.name : "-") + ". Her okul günü kendiliğinden değişir.") : h("select.in", { "aria-label": g + " için öğrenci", onchange: (e) => { yaz((d) => (d[g] = e.target.value)); T.adalet.ekle("gorev", e.target.value, c.id); ciz(); } }, c.students.map((x) => h("option", { value: x.id, selected: x.id === sid ? true : null }, x.name)));
      return h("div.gv-satir", st ? T.avatar(st.name, 48) : h("span.gv-bos"), h("div.gv-orta", ad, sec),
        h("button.btn.sm.icon.c-tomato", { "aria-label": g + " görevini sil", title: "Sil", onclick: () => { yaz((d) => delete d[g]); ciz(); } }, T.icon("trash")));
    });
    const yeni = h("input.in", { placeholder: "Yeni görev yaz, örneğin Pencere sorumlusu", onkeydown: (e) => { if (e.key === "Enter") ekle(); } });
    const ekle = () => { const v = yeni.value.trim(); if (!v) return; if ((T.store.get().duties[c.id] || {})[v] !== undefined) { T.toast("Bu görev zaten var"); return; } const ilk = c.students[Object.keys(T.store.get().duties[c.id] || {}).length % Math.max(1, c.students.length)]; yaz((d) => (d[v] = ilk ? ilk.id : "")); ciz(); setTimeout(() => { const f = govde.querySelector(".gv-ekle input"); f && f.focus(); }, 30); };
    govde.replaceChildren(
      satirlar.length ? h("div.gv-liste", satirlar) : h("p.hint", "Henüz görev yok. Aşağıya ilk görevi yaz."),
      h("div.gv-ekle", yeni, h("button.btn.c-leaf", { onclick: ekle }, T.icon("plus"), "Ekle")),
      h("div.row", { style: { gap: "8px", flexWrap: "wrap" } },
        h("button.btn.c-sun", { onclick: () => { yaz((d) => T.adalet.devret(c, d)); T.toast("Görevler bu dönem en az görev alanlara geçti"); ciz(); } }, T.icon("rotate"), "Görevleri devret"),
        h("label.row", { style: { gap: "8px", cursor: "pointer" } }, h("input", { type: "checkbox", checked: T.nobetciOto(c) ? true : null, onchange: (e) => { T.store.update((st) => { st.nobetOto = st.nobetOto || {}; st.nobetOto[c.id] = e.target.checked; }); ciz(); } }), h("span.hint", "Nöbetçi her gün değişsin"))));
  };
  ciz();
  m = T.modal({ title: "Görevliler", body: govde, actions: [{ label: "Tamam", tone: "c-leaf" }], onClose: () => { sonra ? sonra() : T.route(); } });
  return m;
};
/* Bugünün sayısı: varsayılan okulun kaçıncı günü; öğretmen ayın gününü ya da kendi sayısını seçebilir */
T.bugununSayisi = function (c = T.store.activeClass()) {
  const v = ((T.store.get().sabah || {})[c.id + ":" + T.isoDate()]) || {};
  if (v.kaynak === "elle" && Number.isFinite(+v.elle)) return Math.min(9999, Math.max(0, Math.round(+v.elle)));
  if (v.kaynak === "ay") return new Date().getDate();
  return Math.max(1, T.cal.dayNumber());
};
/* Görünüm: sade (her gün kullanılanlar) ya da tam; gizlenen bölümler ve kartlar. Öğretmene göre, sınıftan bağımsız. */
T.gorunum = () => { const g = T.store.get().gorunum || {}; return { mod: g.mod || "sade", bolum: g.bolum || [], kart: g.kart || [] }; };
T.gorunumYaz = (fn) => T.store.update((s) => { s.gorunum = Object.assign({ mod: "sade", bolum: [], kart: [] }, s.gorunum || {}); fn(s.gorunum); });
T.SADE_GIZLI = [];
T.bolumGorunur = (id) => { const g = T.gorunum(); if (g.bolum.includes(id)) return false; if (g.mod === "sade" && T.SADE_GIZLI.includes(id)) return false; return true; };
T.kartGizli = (route) => T.gorunum().kart.includes(route);
/* Konfeti: 2,5 saniyelik kutlama */
T.konfeti = function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.style.cssText = "position:fixed;inset:0;z-index:200;pointer-events:none"; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
  const x = c.getContext("2d"), R = ["#E9A23B", "#C2453A", "#2E8B57", "#2E6FB0", "#B8456A", "#6B55B5"];
  const p = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, c: R[Math.floor(Math.random() * R.length)] }));
  const bas = performance.now();
  const f = (t) => { x.clearRect(0, 0, c.width, c.height); p.forEach((q) => { q.x += q.vx; q.y += q.vy; q.a += 0.1; x.save(); x.translate(q.x, q.y); x.rotate(q.a); x.fillStyle = q.c; x.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); x.restore(); }); if (t - bas < 2600) requestAnimationFrame(f); else c.remove(); };
  requestAnimationFrame(f);
};
/* Doğum günleri: yalnızca gün ve ay, bu cihazda */
T.dogumlar = (c = T.store.activeClass()) => ((T.store.get().dogum || {})[c.id] || {});
T.dogumGunuOlanlar = (c = T.store.activeClass(), tarih = new Date()) => { const k = T.pad(tarih.getMonth() + 1) + "-" + T.pad(tarih.getDate()), d = T.dogumlar(c); return c.students.filter((st) => d[st.id] === k); };
T.yaklasanDogum = (c = T.store.activeClass(), gun = 7) => { const out = []; for (let i = 1; i <= gun; i++) { const t = new Date(); t.setDate(t.getDate() + i); T.dogumGunuOlanlar(c, t).forEach((st) => out.push([st, i, t])); } return out; };
T.confirm = (title, text, yesLabel = "Evet") => new Promise((res) => {
  T.modal({ title, body: T.h("p", text), actions: [
    { label: "Vazgeç", onClick: () => res(false) },
    { label: yesLabel, tone: "c-tomato", onClick: () => res(true) },
  ], onClose: () => res(false), ust: true });
});

T.copyText = async function (text, okMsg = "Panoya kopyalandı") {
  try { await navigator.clipboard.writeText(text); T.toast(okMsg); return true; }
  catch (e) {
    const ta = T.h("textarea.in", { readonly: true, style: { minHeight: "240px" } }); ta.value = text;
    T.modal({ title: "Metni kopyala", body: T.h("div.stack", T.h("p.hint", "Bu ortamda otomatik kopyalama kapalı. Metni seçip kopyalayabilirsin."), ta), actions: [{ label: "Kapat" }] });
    setTimeout(() => ta.select(), 50);
    return false;
  }
};
/* Dosya indirme: kendi sitende çalışır; Claude içinde kopyalama penceresine düşer. */
T.download = async function (name, text, mime = "text/plain") {
  const blob = new Blob(["\ufeff" + text], { type: mime + ";charset=utf-8" });
  if (T.cap.downloads) {
    try { await T.cap.downloads.save({ filename: name, data: blob }); return; }
    catch (e) { if (e && e.code === "declined") return; T.copyText(text, "İndirme olmadı, metin panoya kopyalandı"); return; }
  }
  try {
    const a = T.h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (window.self !== window.top) setTimeout(() => T.copyText(text, "İndirme açılmadıysa metin panoya kopyalandı"), 300);
  } catch (e) { T.copyText(text); }
};

/* ---------- Konuşma: önce Claude sesi, yoksa tarayıcı sesi ---------- */
/* Sesli okuma.
   1) Claude içinde: Claude sesi.  2) Sitede ve giriş yapılmışsa: sunucudaki doğal Türkçe ses (Gemini), bir kez üretilip saklanır.
   3) Yedek: cihazın en iyi Türkçe sesi (Edge'de "Natural", Chrome'da "Google Türkçe" sesleri tercih edilir). */
T._voice = null;
T.sesTercih = () => { try { return localStorage.getItem("ta-ses-tercih") || "dogal"; } catch (e) { return "dogal"; } };
T.pickVoice = function (lang = "tr") {
  try {
    if (lang === "tr") { let ad = null; try { ad = localStorage.getItem("ta-ses-cihaz"); } catch (e) {} if (ad) { const s = speechSynthesis.getVoices().find((v) => v.name === ad); if (s) return s; } }
    const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith(lang));
    const puan = (v) => (/natural|neural|doğal/i.test(v.name) ? 8 : 0) + (/emel|ahmet/i.test(v.name) ? 3 : 0) + (/online/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/premium|enhanced|yelda|cem/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1) - (/tolga|espeak/i.test(v.name) ? 4 : 0);
    return vs.sort((a, b) => puan(b) - puan(a))[0] || null;
  } catch (e) { return null; }
};
try { speechSynthesis.addEventListener("voiceschanged", () => { T._voice = T.pickVoice("tr"); }); } catch (e) {}
T._sesOnbellek = new Map();
T._calan = null;
/* Sesli okuma. Uzun metin cümle cümle okunur; okurken ekranda "Sesi durdur" düğmesi çıkar.
   Google ile giriş yapılmışsa doğal Türkçe ses (sunucu), yoksa cihazın en iyi Türkçe sesi. */
T._sesNo = 0;
const sesPill = (acik) => {
  let p = document.getElementById("ses-dur");
  if (!acik) { if (p) p.remove(); return; }
  if (!p) { p = T.h("button#ses-dur", { onclick: () => T.sesDur(), "aria-label": "Sesi durdur" }, T.icon("pause"), T.h("span", "Sesi durdur")); document.body.append(p); }
};
T.sesDur = function () {
  try { T.muzik && T.muzik.kis && T.muzik.kis(false); } catch (e) {}
  T._sesNo++;
  try { if (T._calan) { T._calan.pause(); T._calan = null; } } catch (e) {}
  try { speechSynthesis.cancel(); } catch (e) {}
  try { T.cap.tts && T.cap.tts.stop && T.cap.tts.stop(); } catch (e) {}
  sesPill(false); document.dispatchEvent(new Event("ses-durdu"));
};
T.sesCaliyor = () => !!document.getElementById("ses-dur");
const cumleler = (t, max) => {
  const out = []; (String(t).replace(/\s+/g, " ").trim().match(/[^.!?…:;]+[.!?…:;]*/g) || []).map((c) => c.trim()).filter(Boolean).forEach((c) => {
    if (c.length <= max) { out.push(c); return; }
    let parca = ""; c.split(/\s+/).forEach((w) => { if ((parca + " " + w).trim().length > max) { if (parca) out.push(parca.trim()); parca = w; } else parca = (parca + " " + w).trim(); });
    if (parca) out.push(parca);
  });
  return out.filter(Boolean);
};
const sunucuSes = async (text) => {
  let url = T._sesOnbellek.get(text);
  if (!url) {
    const r = await fetch("/api/ses", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (JSON.parse(localStorage.getItem("tahta-atolyesi-oturum") || "{}").token || "") }, body: JSON.stringify({ metin: text }) });
    if (!r.ok) { T._dogalHata = (T._dogalHata || 0) + 1; if (T._dogalHata >= 2) { T._dogalYok = true; clearTimeout(T._dogalTekrar); T._dogalTekrar = setTimeout(() => { T._dogalYok = false; T._dogalHata = 0; }, r.status === 429 ? 30 * 60000 : 3 * 60000); } throw 0; }
    T._dogalHata = 0;
    url = URL.createObjectURL(await r.blob()); T._sesOnbellek.set(text, url);
  }
  return url;
};
const cihazSesi = (text, lang, hiz) => new Promise((res) => {
  let v = lang === "tr" ? (T._voice || (T._voice = T.pickVoice("tr"))) : T.pickVoice("en");
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "en" ? "en-US" : "tr-TR"; if (v) u.voice = v;
  u.rate = hiz || 0.9; u.pitch = 1.02;
  u.onend = () => res(); u.onerror = () => res();
  speechSynthesis.speak(u);
});
/* Öğrenci adı: internete hiç gitmez. Yalnızca cihazın kendi (çevrim dışı) Türkçe sesi varsa okunur, yoksa ad ekranda görünür. */
T.speakAd = function (ad) {
  ad = String(ad || "").trim(); if (!ad) return;
  T.sesDur();
  let v = null; try { v = speechSynthesis.getVoices().find((x) => /^tr/i.test(x.lang) && x.localService); } catch (e) {}
  if (!v) return;
  const u = new SpeechSynthesisUtterance(ad); u.lang = "tr-TR"; u.voice = v; u.rate = 0.9; speechSynthesis.speak(u);
};
T.speak = async function (text, lang = "tr", opt = {}) {
  text = String(text || "").trim(); if (!text) return;
  T.sesDur(); const no = T._sesNo; sesPill(true);
  const kisMuzik = (on) => { try { T.muzik && T.muzik.kis && T.muzik.kis(on); } catch (e) {} };
  kisMuzik(true); opt = Object.assign({}, opt); const eskiBitti = opt.onBitti; opt.onBitti = () => { kisMuzik(false); eskiBitti && eskiBitti(); };
  try {
    const tts = T.cap.tts;
    if (tts) { await tts.speak(text, { language: lang === "en" ? "en" : undefined }); if (no === T._sesNo) sesPill(false); kisMuzik(false); return; }
  } catch (e) { /* devam */ }
  if (lang === "tr" && !T.pickVoice("tr")) await new Promise((res) => { let n = 0; const t = setInterval(() => { if (T.pickVoice("tr") || ++n > 15) { clearInterval(t); res(); } }, 100); });
  
  const parcalar = cumleler(text, 230);
  const dogal = lang === "tr" && !T._dogalYok && T.sesTercih() !== "cihaz";
  let sonraki = dogal ? sunucuSes(parcalar[0]).catch(() => null) : null;
  for (let i = 0; i < parcalar.length; i++) {
    if (no !== T._sesNo) return;
    opt.onCumle && opt.onCumle(i, parcalar[i]);
    let url = null;
    if (dogal) { url = await sonraki; sonraki = i + 1 < parcalar.length ? sunucuSes(parcalar[i + 1]).catch(() => null) : null; }
    if (no !== T._sesNo) return;
    if (url) {
      await new Promise((res) => { const a = new Audio(url); T._calan = a; a.playbackRate = opt.hiz || 1; a.onended = res; a.onerror = res; a.play().catch(res); });
    } else {
      try { await cihazSesi(parcalar[i], lang, opt.hiz ? 0.9 * opt.hiz : 0.9); } catch (e) { T.toast("Bu cihazda sesli okuma yok"); break; }
    }
  }
  if (no === T._sesNo) { sesPill(false); opt.onBitti && opt.onBitti(); } else kisMuzik(false);
};

/* ---------- Claude yetenekleri (yalnızca Claude içinde açıksa) ---------- */
T.cap = { sample: null, tts: null, downloads: null };
(function () {
  let tries = 0;
  const probe = () => {
    try {
      if (window.claude && typeof window.claude.use === "function") {
        window.claude.use("sample").then((s) => { if (s) { T.cap.sample = s; document.dispatchEvent(new Event("cap")); } }).catch(() => {});
        window.claude.use("tts").then((s) => { if (s) T.cap.tts = s; }).catch(() => {});
        window.claude.use("downloads").then((s) => { if (s) T.cap.downloads = s; }).catch(() => {});
        return;
      }
    } catch (e) {}
    if (++tries < 20) setTimeout(probe, 250);
  };
  probe();
})();

/* ---------- Sürükleme ---------- */
/* el'i handle'dan tutup taşır. onMove(x,y) yoksa style.left/top yazar. */
T.dragMove = function (handle, { onStart, onMove, onEnd } = {}) {
  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("button, input, textarea, select, [data-nodrag]")) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const ctx = onStart ? onStart(e) : null;
    handle.setPointerCapture(e.pointerId);
    const mv = (ev) => onMove && onMove(ev.clientX - sx, ev.clientY - sy, ev, ctx);
    const up = (ev) => {
      handle.removeEventListener("pointermove", mv);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      onEnd && onEnd(ev, ctx, Math.hypot(ev.clientX - sx, ev.clientY - sy));
    };
    handle.addEventListener("pointermove", mv);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });
};
/* Alan büyütülmüş ya da küçültülmüşse (T.sigdir) parmağın gittiği yolu alanın kendi ölçüsüne çevirmek için kat sayı */
T.zum = (el) => (el && el.currentCSSZoom) || 1;
/* SVG içinde istemci koordinatını SVG koordinatına çevirir. */
T.svgPoint = function (svg, cx, cy) {
  const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
  const m = svg.getScreenCTM(); if (!m) return { x: cx, y: cy };
  const p = pt.matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
};

/* ---------- Basit gezinme: #bolum veya #bolum-arac ---------- */
T.go = function (hash) { if (location.hash.slice(1) === hash) T.route(); else location.hash = hash; };
T.cleanups = [];
T.onLeave = (fn) => T.cleanups.push(fn);

/* Türkçe sayı okuma (0 - 999 999) */
T.sayiOku = function (n) {
  const b = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
  const o = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
  if (n === 0) return "sıfır";
  if (n < 0) return "eksi " + T.sayiOku(-n);
  const uc = (x) => {
    const y = Math.floor(x / 100), r = x % 100;
    return [(y ? (y === 1 ? "" : b[y]) + "yüz" : ""), o[Math.floor(r / 10)], b[r % 10]].join("");
  };
  const bin = Math.floor(n / 1000), kalan = n % 1000;
  let s = "";
  if (bin) s += (bin === 1 ? "" : uc(bin)) + "bin";
  s += uc(kalan);
  // Boşluklu okunuş
  return s.replace(/(yüz|bin|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan)(?=[a-zçğışöü])/g, "$1 ").trim();
};

/* ---------- Yeni sürüm uyarısı: açık kalan sekme eski sürümde takılı kalmasın ---------- */
(function () {
  if (!/^https?:/.test(location.protocol)) return;
  let uyarildi = false;
  const bak = async () => {
    if (uyarildi || document.hidden) return;
    try {
      const t = await (await fetch(location.pathname, { cache: "no-store" })).text();
      const m = /window\.SURUM="([0-9a-f]+)"/.exec(t);
      if (m && window.SURUM && m[1] !== window.SURUM) {
        uyarildi = true;
        const bar = document.createElement("div");
        bar.className = "surum-bar";
        bar.innerHTML = 'Sitenin yeni sürümü hazır. <button type="button">Şimdi yenile</button>';
        bar.querySelector("button").onclick = () => location.reload();
        document.body.append(bar);
      }
    } catch (e) {}
  };
  setTimeout(bak, 20000); setInterval(bak, 5 * 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) bak(); });
})();

/* Simge büyüklüğü: alt menü, üst çubuk ve araç kartları birlikte ölçeklenir. Cihaza özgüdür. */
T.uiOlcek = (function () {
  const A = "ta-ui-olcek";
  const secim = () => { try { return localStorage.getItem(A) || "oto"; } catch (e) { return "oto"; } };
  /* otomatik: geniş ekranlarda (akıllı tahta) biraz küçült, dar ekranlarda dokunma */
  const deger = () => { const s = secim(); if (s !== "oto") return +s || 1; const w = innerWidth; return w >= 1800 ? 0.78 : w >= 1500 ? 0.86 : 1; };
  const uygula = () => document.documentElement.style.setProperty("--ui-olcek", innerWidth <= 760 ? 1 : deger());
  addEventListener("resize", uygula); uygula();
  return { secim, uygula, yaz: (v) => { try { localStorage.setItem(A, v); } catch (e) {} uygula(); } };
})();
/* 3B yedeği: WebGL açılmayan tahtalarda (eski Pardus ETAP vb.) boş ekran yerine düz sürüm ya da benzer 2B etkinlik. */
T.webglVar = (() => { let v; return () => { if (v === undefined) { try { const c = document.createElement("canvas"); v = !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { v = false; } } return v; }; })();
T.uc3dYedek = function (host, eski) {
  host.replaceChildren(T.h("p.hint", { style: { margin: "0 0 8px", color: "var(--chalk)" } }, "Bu tahta 3B çizimi açamadı, oyunun düz sürümü açıldı."));
  try { eski(host); } catch (e) { console.error(e); host.append(T.h("p", "Oyun açılamadı.")); }
};
T.uc3dYok = function (el, secenekler) {
  el.replaceChildren(T.h("div", { style: { display: "grid", gap: "12px", justifyItems: "center", textAlign: "center", padding: "12px" } },
    T.h("b", { style: { fontSize: "22px" } }, "Bu tahta 3B çizimi açamadı."),
    T.h("span", "Aynı beceriyi çalışan düz etkinliklerden birini açabilirsiniz:"),
    T.h("div.row", { style: { justifyContent: "center", gap: "10px" } }, secenekler.map(([hash, ad]) => T.h("button.btn.big.c-leaf", { onclick: () => T.go(hash) }, ad)))));
};
/* Kısa ad: genelde ilk ad; sınıfta karışabilecek biri varsa ("Ali Can" ile "Can", iki "Ali") tam ad. */
T.kisaAd = function (ad, liste) {
  const p = String(ad || "").trim().split(/\s+/); if (p.length < 2) return p[0] || "";
  const ilkler = (liste || []).filter((x) => x && x !== ad).map((x) => String(x).trim().split(/\s+/)[0]);
  return p.some((w) => ilkler.includes(w)) ? p.join(" ") : p[0];
};

/* Taban blokları (düz çizim): her basamak ayrı renk, yüzlükler beşli sıralarda ve aralarında boşluk,
   onluklar ayrı ayrı ve beşte bir ek boşluk, birlikler onluk çerçevede. Tahtadan bakınca saymadan görülsün diye. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const RENK = { y: ["#4C86E8", "#1E4BA8"], o: ["#34B55A", "#16752C"], b: ["#E8544E", "#9C1E1A"] };
  T.tabanBloklari = function (n, op = {}) {
    const H = Math.floor(n / 100), O = Math.floor((n % 100) / 10), B = n % 10, U = 12, P = U * 10;
    const pAra = 26, cAra = 10, bes = 16, grupAra = 34, hucre = 22, BU = 15;
    const sut = Math.min(H, 5), sat = Math.ceil(H / 5);
    const pW = H ? sut * P + (sut - 1) * pAra : 0, oW = O ? O * U + (O - 1) * cAra + (O > 5 ? bes : 0) : 0, bW = B ? 5 * hucre : 0;
    const W = pW + oW + bW + ((pW && (oW || bW)) ? grupAra : 0) + ((oW && bW) ? grupAra : 0), Hh = Math.max(sat * P + Math.max(0, sat - 1) * pAra, O ? P : 0, B ? 2 * hucre : 0);
    const pad = 6, s = el("svg", { viewBox: `${-pad} ${-pad} ${Math.max(W, 60) + 2 * pad} ${Hh + 2 * pad}`, role: "img", "aria-label": (H ? H + " yüzlük, " : "") + O + " onluk, " + B + " birlik" });
    if (op.stil) s.setAttribute("style", op.stil);
    const izgara = (x, y, gw, gh, koyu) => { for (let k = 1; k < gw; k++) s.append(el("line", { x1: x + k * U, y1: y, x2: x + k * U, y2: y + gh * U, stroke: koyu, "stroke-width": k === 5 ? 1.6 : 0.6, opacity: k === 5 ? 0.9 : 0.45 }));
      for (let k = 1; k < gh; k++) s.append(el("line", { x1: x, y1: y + k * U, x2: x + gw * U, y2: y + k * U, stroke: koyu, "stroke-width": k === 5 ? 1.6 : 0.6, opacity: k === 5 ? 0.9 : 0.45 })); };
    let x = 0;
    for (let i = 0; i < H; i++) { const px = (i % 5) * (P + pAra), py = Math.floor(i / 5) * (P + pAra); s.append(el("rect", { x: px, y: py, width: P, height: P, rx: 3, fill: RENK.y[0], stroke: RENK.y[1], "stroke-width": 2.5 })); izgara(px, py, 10, 10, RENK.y[1]); }
    if (H) x = pW + ((oW || bW) ? grupAra : 0);
    for (let i = 0; i < O; i++) { const cx = x + i * (U + cAra) + (i >= 5 ? bes : 0); s.append(el("rect", { x: cx, y: 0, width: U, height: P, rx: 2, fill: RENK.o[0], stroke: RENK.o[1], "stroke-width": 2 })); izgara(cx, 0, 1, 10, RENK.o[1]); }
    if (O) x += oW + (bW ? grupAra : 0);
    if (B) { const fy = P - 2 * hucre; s.append(el("rect", { x, y: fy, width: 5 * hucre, height: 2 * hucre, rx: 3, fill: "none", stroke: "#9AA6B8", "stroke-width": 1.2 }));
      s.append(el("line", { x1: x, y1: fy + hucre, x2: x + 5 * hucre, y2: fy + hucre, stroke: "#9AA6B8", "stroke-width": 1 }));
      for (let k = 1; k < 5; k++) s.append(el("line", { x1: x + k * hucre, y1: fy, x2: x + k * hucre, y2: fy + 2 * hucre, stroke: "#9AA6B8", "stroke-width": 1 }));
      for (let i = 0; i < B; i++) s.append(el("rect", { x: x + (i % 5) * hucre + (hucre - BU) / 2, y: fy + Math.floor(i / 5) * hucre + (hucre - BU) / 2, width: BU, height: BU, rx: 2, fill: RENK.b[0], stroke: RENK.b[1], "stroke-width": 1.8 })); }
    return s;
  };
})();
