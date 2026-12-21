# Tahta Atölyesi (çalışma adı)

Akıllı tahta için ders ekranı, yoklama, sınıf yönetimi, matematik manipülatifleri, ders araçları ve yapay zekayla plan.

## Klasörler

- `src/index.html`: sayfa iskeleti
- `src/styles.css` ve `src/theme.css`: bütün görünüm
- `src/js/`: modüller. Yükleme sırası `build.py` içinde yazılı.
- `dist/index.html`: tek dosyalık derlenmiş sürüm

## Derleme

```
python3 build.py
```

## Kendi sitende yayınlama (ücretsiz)

1. GitHub'da yeni bir depo aç, bu klasörü yükle.
2. Cloudflare Pages'te depoyu bağla. Yayın klasörü: `dist`.
3. Adres `projeadi.pages.dev` olur. Alan adını sonra bağlarsın.

## Dış bağımlılık yok

Yazı tipleri (Andika, Onest), QR, PDF ve 3B kütüphaneleri `src/vendor/` içindedir. Okul ağı dış adresleri kapatsa da site açılır.
İnternet isteyen yerler: Google ile giriş, yapay zekâ, doğal ses, MEB kitapları, Openverse görsel arama, Spotify.

## Tahtada boyut

`T.sigdir` (src/js/math-sense.js) etkinliği ekrana göre küçültür ya da geniş ekranda büyütür. Parmakla taşınan parçalarda
piksel farkı `T.zum(el)` ile bölünmelidir.

## Gizlilik kuralı

Öğrenci adı `T.speak` ile okunmaz (internetteki sese gider). Ad için yalnızca `T.speakAd` kullanılır.

## Google ile giriş ve yapay zekâ

Öğretmen Google ile giriş yapar; yapay zekâ istekleri `worker/index.js` üzerinden Gemini'ye gider.
Gemini anahtarı yalnızca Cloudflare panelinde `GEMINI_API_KEY` adlı Secret olarak durur.
`GOOGLE_CLIENT_ID` ve öğretmen başına günlük hak (`DAILY_LIMIT`) `wrangler.jsonc` içindedir.
Yerelde denemek için `.dev.vars` dosyası kullanılır (GitHub'a gönderilmez).
