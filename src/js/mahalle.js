/* Sınıf Mahallesi: sınıfın yıl boyunca birlikte büyüttüğü 3B mahalle (Pazar: ölçme, Fırın: kesirler).
   Kendi sayfasında (mahalle/index.html) çalışır, burada çerçeve içinde açılır.
   Kamera ve mikrofon izni yalnızca öğretmen "El ile" ya da "Söyleyerek cevapla" düğmesine basınca istenir. */
(function () {
  const { h } = T;
  T.tools["sinif-mahallesi"] = {
    cat: "oyun", ilk: 1, title: "Sınıf Mahallesi", icon: "home", tone: "sun", grades: [1, 4],
    short: "Pıtır öğrenci seçer. Pazarda tartı, fırında kesir. Mahalle sınıfla büyür.",
    render(host) {
      const fr = h("iframe", {
        src: "mahalle/index.html", title: "Sınıf Mahallesi", allow: "camera; microphone; fullscreen; autoplay",
        style: { width: "100%", height: "calc(100vh - 170px)", minHeight: "520px", border: "0", borderRadius: "18px", display: "block", background: "#9fd3e8" },
      });
      host.append(fr);
    },
  };
})();
