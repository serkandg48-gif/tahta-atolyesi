/* Yapay zekâ köprüsü ve Google ile giriş.
   1) Sayfa Claude içinde açıldıysa: Claude.
   2) Sitede: öğretmen Google ile giriş yapar, istek sitenin sunucusuna gider.
      Gemini anahtarı yalnızca sunucuda durur; öğretmen anahtar görmez, girmez.
   Öğrenci adları hiçbir zaman gönderilmez. */
T.auth = (function () {
  const KEY = "tahta-atolyesi-oturum";
  let cfg = null;            // { clientId, ready } ya da sunucu yoksa false
  let sess = null;           // { token, user, quota }
  try { sess = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { sess = null; }
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => { try { f(); } catch (e) {} });
  const save = () => { try { sess ? localStorage.setItem(KEY, JSON.stringify(sess)) : localStorage.removeItem(KEY); } catch (e) {} emit(); };
  const onWeb = /^https?:$/.test(location.protocol) && window.self === window.top;

  async function call(path, opts = {}) {
    const headers = { "content-type": "application/json" };
    if (sess && sess.token) headers.authorization = "Bearer " + sess.token;
    const r = await fetch(path, Object.assign({ headers }, opts));
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (j.quota && sess) { sess.quota = j.quota; save(); }
    if (r.status === 401 && path !== "/api/login") { sess = null; save(); }
    if (!r.ok) throw Object.assign({ status: r.status }, j.error || { code: "http", message: "Sunucu yanıt vermedi (" + r.status + ")." });
    return j;
  }

  const ready = (async () => {
    if (!onWeb) { cfg = false; return; }
    try { const r = await fetch("/api/config", { headers: { accept: "application/json" } }); cfg = r.ok ? await r.json() : false; }
    catch (e) { cfg = false; }
    if (cfg && !cfg.ready) cfg = false;
    if (cfg && sess) call("/api/me").catch(() => {});
    emit();
  })();

  let gsi = null;
  function loadGsi() {
    if (gsi) return gsi;
    gsi = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = () => {
        window.google.accounts.id.initialize({
          client_id: cfg.clientId, auto_select: false, cancel_on_tap_outside: true, use_fedcm_for_prompt: true,
          callback: async (resp) => {
            try {
              const j = await call("/api/login", { method: "POST", body: JSON.stringify({ credential: resp.credential }) });
              sess = { token: j.token, user: j.user, quota: j.quota }; save();
              T.toast("Hoş geldin " + (j.user.name || j.user.email));
            } catch (e) { T.toast(e.message || "Giriş yapılamadı"); }
          },
        });
        res(window.google);
      };
      s.onerror = () => { gsi = null; rej(new Error("gsi")); };
      document.head.append(s);
    });
    return gsi;
  }

  /* Google'ın kendi düğmesi: görünümü Google kurallarına uygun, tıklayınca hesap seçme penceresi açılır. */
  function button() {
    const box = T.h("div.gbtn", { style: { minHeight: "44px" } });
    loadGsi().then((g) => g.accounts.id.renderButton(box, { theme: "outline", size: "large", text: "signin_with", shape: "pill", locale: "tr" }))
      .catch(() => box.replaceChildren(T.h("span.hint", "Google girişi yüklenemedi. İnternet bağlantını kontrol et.")));
    return box;
  }
  function signOut() {
    sess = null; save();
    try { window.google && window.google.accounts.id.disableAutoSelect(); } catch (e) {}
    T.toast("Çıkış yapıldı");
  }
  return {
    ready, call, button, signOut,
    on: (f) => { listeners.add(f); return () => listeners.delete(f); },
    available: () => Boolean(cfg),
    user: () => (cfg && sess ? sess.user : null),
    quota: () => (sess && sess.quota) || null,
    token: () => (sess && sess.token) || "",
    depo: () => !!(cfg && cfg.depo),
  };
})();

T.ai = (function () {
  /* Tahtanın kendi yapay zekâsı: yeni Chrome sürümlerinde bilgisayarda çalışan küçük Gemini modeli (Prompt API).
     Kota yok, veri cihazdan çıkmaz. Kısa işler (kısa metin, soru, çeviri) önce burada denenir;
     uzun işler (ders planı) ve fotoğraflı istekler sitenin paylaşılan anahtarına gider.
     Model yoksa, Türkçe desteklemiyorsa ya da hata verirse sessizce paylaşılan anahtara geçilir. */
  const YEREL_OPT = { expectedInputs: [{ type: "text", languages: ["tr"] }], expectedOutputs: [{ type: "text", languages: ["tr"] }] };
  let yerelVar = false, yerelDurum = "yok"; // yok | unavailable | downloadable | downloading | available
  const chromeMu = (() => { try { const b = navigator.userAgentData && navigator.userAgentData.brands; if (b) return b.some((x) => /Google Chrome/.test(x.brand)); } catch (e) {} return /Chrome\//.test(navigator.userAgent) && !/Edg\/|OPR\/|YaBrowser|SamsungBrowser/.test(navigator.userAgent); })();
  const yerelHazir = (async () => {
    try { const LM = self.LanguageModel; if (LM && LM.availability) { yerelDurum = await LM.availability(YEREL_OPT); yerelVar = yerelDurum === "available"; } }
    catch (e) { yerelVar = false; yerelDurum = "unavailable"; }
    return yerelVar;
  })();
  /* Model indirilebilir durumdaysa öğretmen bir kez dokunarak indirir (Chrome indirmeyi ancak bir dokunuştan sonra başlatır). */
  async function yerelIndir(ilerleme) {
    yerelDurum = "downloading";
    const s = await self.LanguageModel.create(Object.assign({ monitor(m) { m.addEventListener("downloadprogress", (e) => ilerleme && ilerleme(e.loaded)); } }, YEREL_OPT));
    try { s.destroy(); } catch (e) {}
    yerelDurum = "available"; yerelVar = true;
  }
  const NOT_KEY = "ta-chrome-notu-kapali";
  /* Chrome önerisi ve tahtanın kendi modeli hakkında kısa not; kapatılabilir, siteyi engellemez. */
  function yerelNot(yenile) {
    let kapali = false; try { kapali = localStorage.getItem(NOT_KEY) === "1"; } catch (e) {}
    if (yerelVar) return null;
    const kapat = T.h("button.btn.sm.c-chalk", { onclick: () => { try { localStorage.setItem(NOT_KEY, "1"); } catch (e) {} yenile(); } }, "Kapat");
    if (yerelDurum === "downloadable" || yerelDurum === "downloading") {
      const dur = T.h("span.hint");
      const dug = T.h("button.btn.sm.c-leaf", { disabled: yerelDurum === "downloading", onclick: async () => { dug.disabled = true; dur.textContent = "İndiriliyor..."; try { await yerelIndir((x) => (dur.textContent = "İndiriliyor: %" + Math.round(x * 100))); dur.textContent = ""; yenile(); } catch (e) { dur.textContent = "İndirilemedi. İnternet bağlantısını ve diskte boş yer olduğunu kontrol et."; dug.disabled = false; } } }, "Tahtanın yapay zekâsını indir");
      return T.h("p.hint.ai-not", "Bu Chrome kendi yapay zekâsını çalıştırabilir. Bir kez indirirsen kısa işler kotasız ve internete veri göndermeden yapılır. İndirme birkaç GB tutar, okul ağında uzun sürebilir. ", dug, " ", dur);
    }
    if (kapali) return null;
    if (!chromeMu) return T.h("p.hint.ai-not", "Kısa yapay zekâ işlerini kotasız yapmak için siteyi güncel Google Chrome ile açmanı öneririz. Bu tarayıcıda site çalışır, yapay zekâ sitenin ortak hakkını kullanır. ", kapat);
    return T.h("p.hint.ai-not", "Bu bilgisayar Chrome'un kendi yapay zekâsını çalıştıramıyor (donanım yetmiyor, Chrome eski ya da model Türkçeyi henüz desteklemiyor). Yapay zekâ sitenin ortak hakkıyla çalışmaya devam eder. ", kapat);
  }
  async function yerelSor(prompt) {
    const s = await self.LanguageModel.create(Object.assign({ initialPrompts: [{ role: "system", content: "Türkiye'deki ilkokul öğretmenlerine yardım ediyorsun. Türkiye Türkçesiyle, TDK yazım kurallarına uygun yaz." }] }, YEREL_OPT));
    try {
      return await Promise.race([s.prompt(prompt), new Promise((_, no) => setTimeout(() => no(new Error("zaman")), 90000))]);
    } finally { try { s.destroy(); } catch (e) {} }
  }
  function mode() {
    if (T.cap.sample) return "claude";
    if (T.auth.user()) return "site";
    if (yerelVar) return "yerel";
    return null;
  }
  /* agir: true → uzun iş (ders planı); paylaşılan anahtar varsa ona gider. */
  async function ask(prompt, { onText, images, json, agir } = {}) {
    const m = mode();
    if (m === "claude") {
      const o = { modelTier: "default", onText: onText ? ({ text }) => onText(text) : undefined };
      if (images && images.length) o.images = images;
      const r = await T.cap.sample(prompt, o);
      return r.text;
    }
    const fotolu = !!(images && images.length), site = !!T.auth.user();
    const yerelDene = async () => { const t = await yerelSor(prompt); if (!t || !String(t).trim()) throw new Error("bos"); onText && onText(t); return t; };
    if (yerelVar && !fotolu && (!site || (!agir && prompt.length <= 6000))) {
      try { return await yerelDene(); }
      catch (e) { if (!site) throw { code: "yerel", message: T.auth.available() ? "Bu tahtanın kendi yapay zekâsı yanıt veremedi. Google ile giriş yaparsan sitenin yapay zekâsıyla devam edebilirsin." : "Bu tahtanın kendi yapay zekâsı yanıt veremedi. Biraz sonra yeniden dene." }; }
    }
    if (site) {
      const imgs = await Promise.all((images || []).map(async (b) => ({ mime: b.type || "image/jpeg", data: await blobB64(await shrink(b)) })));
      try {
        const j = await T.auth.call("/api/ai", { method: "POST", body: JSON.stringify({ prompt, images: imgs, json: !!json }) });
        onText && onText(j.text);
        return j.text;
      } catch (e) {
        /* paylaşılan hak dolduysa ve tahtanın kendi modeli varsa onunla dene */
        if (e && (e.code === "limit" || e.code === "global_limit" || e.code === "busy") && yerelVar && !fotolu) { try { return await yerelDene(); } catch (e2) {} }
        throw e;
      }
    }
    throw { code: "none", message: T.auth.available() ? "Yapay zekâyı kullanmak için Google ile giriş yap." : "Yapay zekâ bu ortamda kullanılamıyor." };
  }
  const blobB64 = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(b); });
  /* Büyük fotoğrafları göndermeden önce küçültür (en uzun kenar 1280 px). */
  async function shrink(b) {
    if (!b.type || !/^image\/(jpeg|png|webp)$/.test(b.type) || b.size < 600e3) return b;
    try {
      const bmp = await createImageBitmap(b);
      const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob((x) => res(x || b), "image/jpeg", 0.85));
    } catch (e) { return b; }
  }
  /* Bozuk JSON'u onarır: dizgi içindeki satır sonları, kaçırılmamış tırnaklar, sondaki virgüller */
  function onar(t) {
    let o = "", ic = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (ic) {
        if (c === "\\") { o += c + (t[i + 1] || ""); i++; continue; }
        if (c === "\n") { o += "\\n"; continue; }
        if (c === "\r") continue;
        if (c === "\t") { o += "\\t"; continue; }
        if (c === '"') {
          let j = i + 1; while (j < t.length && /\s/.test(t[j])) j++;
          if (j >= t.length || ",}]:".includes(t[j])) { ic = false; o += c; } else o += '\\"';
          continue;
        }
        o += c;
      } else { if (c === '"') ic = true; o += c; }
    }
    return o.replace(/,\s*([}\]])/g, "$1");
  }
  function parseJSON(text) {
    const t = text.replace(/```json|```/g, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b < a) throw { code: "parse", message: "Yanıt okunamadı. Bir kez daha dene." };
    const govde = t.slice(a, b + 1);
    try { return JSON.parse(govde); } catch (e) {}
    try { return JSON.parse(onar(govde)); } catch (e) { throw { code: "parse", message: "Yapay zekânın yanıtı okunamadı. Bir kez daha dene." }; }
  }
  async function askJSON(prompt, opts) {
    const o = Object.assign({}, opts, { json: true });
    try { return parseJSON(await ask(prompt + "\n\nYalnızca geçerli JSON döndür. Açıklama ekleme. Metinlerin içinde çift tırnak kullanma.", o)); }
    catch (e) { if (e && e.code === "parse") return parseJSON(await ask(prompt + "\n\nYalnızca geçerli JSON döndür. Metinlerin içinde çift tırnak ve satır sonu kullanma.", o)); throw e; }
  }

  /* Durum kutusu: oturum değişince kendini yeniler. */
  function statusEl() {
    const kutu = T.h("div.ai-status-kap"), box = T.h("div.ai-status"), not = T.h("div");
    kutu.append(box, not);
    const draw = () => { not.replaceChildren(...[yerelNot(draw)].filter(Boolean)); draw0(); };
    const draw0 = () => {
      const m = mode(), q = T.auth.quota(), u = T.auth.user();
      if (m === "claude") return box.replaceChildren(T.icon("spark"), T.h("span", "Yapay zekâ hazır: Claude bu sayfada çalışıyor."));
      if (m === "site") return box.replaceChildren(T.icon("spark"),
        T.h("span", "Yapay zekâ hazır. ", u.name ? u.name + " olarak giriş yaptın. " : "", q ? "Bugün kalan hakkın: " + q.left + " / " + q.limit + ". " : "", yerelVar ? "Kısa işler bu tahtanın kendi yapay zekâsıyla yapılır, hakkından düşmez." : ""));
      if (m === "yerel") return box.replaceChildren(T.icon("spark"), T.h("span", "Kısa işler için bu tahtanın kendi yapay zekâsı hazır, giriş gerekmez. Ders planı gibi uzun işler için Google ile giriş yap."), T.auth.available() ? T.auth.button() : null);
      if (T.auth.available()) return box.replaceChildren(T.icon("spark"), T.h("span", "Yapay zekâyı kullanmak için Google ile giriş yap. Anahtar ya da şifre gerekmez."), T.auth.button());
      box.replaceChildren(T.icon("spark"), T.h("span", navigator.onLine === false ? "İnternet bağlantısı yok. Bağlanınca yeniden dene. Bu arada örnekleri inceleyebilirsin." : "Yapay zekâ sunucusu şu an yanıt vermiyor. Biraz sonra yeniden dene. Bu arada örnekleri inceleyebilirsin."));
    };
    draw();
    const off = T.auth.on(() => { if (!box.isConnected) return off(); draw(); });
    T.auth.ready.then(draw); yerelHazir.then(draw);
    return kutu;
  }
  return { mode, ask, askJSON, parseJSON, statusEl, yerelHazir, yerel: () => yerelVar, yerelDurum: () => yerelDurum, chromeMu };
})();
