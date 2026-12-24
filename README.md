# PS5 Console

Tarayıcıda çalışan bir oyun konsolu arayüzü. Açılıştan dinlenme moduna kadar konsolun akışını taklit eder: oyun satın alırsın,
indirirsin, başlatırsın, askıya alırsın, ekran görüntüsü alırsın, kupa kazanırsın. İçinde gerçekten oynanan bir oyun da var:
**Lumen Rush**. Klavye, fare, dokunmatik ekran ve oyun kumandasıyla (DualSense, Xbox ve diğerleri) kullanılır.

Next.js + TypeScript, iki dilli (TR/EN), arayüz kütüphanesi yok. Sesler ve müzik Web Audio ile tarayıcıda üretilir. Oyun
bilgileri ve kutu görselleri IGDB'den, oyun logoları ile geniş görseller Steam ve Wikimedia Commons'tan, filmler TMDB'den gelir.

> Hayran yapımı bir demodur; Sony Interactive Entertainment ile bağlantısı yoktur. Fiyatlar temsilidir, ödeme alınmaz.
> Arkadaş listesi kurgudur. Oyun adları, logoları ve görselleri hak sahiplerine aittir; kaynağından gösterilir,
> depoda yalnızca aşağıdaki ekran görüntülerinde yer alır.

![Ana ekran: oyun kutucukları, seçili oyunun görseli, logosu, Oyna düğmesi ve kupa ilerlemesi](docs/images/03-home.jpg)

## Neler var

- **Oyun döngüsü:** satın al → indir (duraklat, sıraya al, iptal et) → oyna → askıya al ya da kapat. Yer dolunca depolamadan oyun silinir.
- **Lumen Rush:** konsolla gelen, tuval üzerinde çizilen tünel oyunu. Rekor, sıralama ve kendi kupaları var; oynarken video kaydedilir.
- **Diğer oyunlar:** kendi görselleriyle bir başlık ekranı ve gezinti açar. Oyunların kendisi burada çalışmaz.
- **Ana ekran:** her oyunun kendi logosu ve temiz görseli; aşağı inince aktiviteler, kupalar ve ekran görüntüleri. Kütüphane karosu yüklü oyunları orada gösterir.
- **PlayStation Store ve Film Mağazası:** En yeniler, Koleksiyonlar ve türe göre Göz at sekmeleri, istek listesi, demo satın alma. Yazmaya başlayınca arama açılır.
- **Filmler ve Medya:** TMDB filmleri, fragmanlar, medya galerisi ve müzik çalar.
- **Yakalamalar:** ekran görüntüsü ve video klip. Yalnızca bu cihazda (IndexedDB) saklanır; indirilebilir ve paylaşılabilir.
- **Oyuncular:** birden çok oyuncu; her birinin adı, resmi, kupaları, oynama süresi ve rekorları ayrı.
- **Game Base:** kurgu arkadaşlar, hazır yanıtlı sohbet, arkadaş profilleri.
- **Kontrol merkezi:** değiştirici, bildirimler, indirmeler, müzik, ses, aksesuarlar, erişilebilirlik, güç ve daha fazlası.
- **Kupalar:** 16 konsol kupası, 8 Lumen Rush kupası ve başlattığın her oyun için 5 kupa; seviye ve bildirimlerle.
- **Telefon düzeni:** dikey ekranda kendi yerleşimi, kaydırma hareketleri ve alttan açılan kontrol merkezi.

## Ekranlar

| | |
| --- | --- |
| ![Açılış ekranı](docs/images/01-boot.jpg) | ![Kullanıcı seçimi](docs/images/02-users.jpg) |
| **Açılış** | **Kullanıcı seçimi.** Oyuncu eklenebilir; misafirin kaydı tutulmaz. |
| ![Lumen Rush](docs/images/17-lumen-rush.jpg) | ![Aktiviteler](docs/images/04-home-activities.jpg) |
| **Lumen Rush.** Işığı topla, kayalardan kaç. | **Aktiviteler.** Seçili oyunun kartları; altında kupalar ve görüntüler. |
| ![PlayStation Store](docs/images/06-store.jpg) | ![Oyun sayfası](docs/images/07-game-hub.jpg) |
| **PlayStation Store** | **Oyun sayfası.** Satın al, istek listesi, fragman. |
| ![Satın alma](docs/images/08-checkout.jpg) | ![İndirmeler](docs/images/20-downloads.jpg) |
| **Satın alma.** Demo; ödeme bilgisi istenmez. | **İndirmeler.** Duraklatma, sıra ve boş alan. |
| ![Kontrol merkezi](docs/images/09-control-center.jpg) | ![Oyun Kütüphanesi](docs/images/10-library.jpg) |
| **Kontrol merkezi** | **Oyun Kütüphanesi.** Yüklü olanlar ve tüm koleksiyon. |
| ![Arama](docs/images/11-search.jpg) | ![Medya](docs/images/05-home-media.jpg) |
| **Arama.** Kumandayla yazılan ekran klavyesi. | **Medya.** Müzik, galeri ve fragmanlar. |
| ![Kupalar](docs/images/12-trophies.jpg) | ![Profil](docs/images/16-profile.jpg) |
| **Kupalar** | **Oyuncu profili** |
| ![Kupa seti](docs/images/22-trophy-set.jpg) | ![Hoş geldin sayfası](docs/images/21-welcome.jpg) |
| **Kupa seti.** Kazanılanlar tarihiyle, kalanlar kilitli. | **Hoş geldin.** Depolama, pil, kupa ve arkadaş kutuları. |
| ![Game Base](docs/images/19-game-base.jpg) | ![Ayarlar](docs/images/13-settings.jpg) |
| **Game Base** | **Ayarlar.** On iki kategori. |
| ![Depolama](docs/images/14-settings-storage.jpg) | ![Kumanda](docs/images/15-settings-controller.jpg) |
| **Depolama** | **Aksesuarlar.** Basılan tuşlar şemada yanar. |

![Telefonda ana ekran, mağaza ve oyuncu profili](docs/images/18-mobile.jpg)

## Kontroller

| | Klavye | Kumanda | Dokunmatik |
| --- | --- | --- | --- |
| Gezin | Oklar / WASD | Yön tuşları, sol çubuk | Kaydır |
| Seç | Enter / Boşluk | ✕ | Dokun (seçili kutucuğa tekrar dokun) |
| Geri | Esc / Backspace | ○ | Sol üstteki geri oku |
| Kontrol merkezi | P | PS tuşu | Alttaki yuvarlak düğme |
| Doğrudan ana ekran | P'yi basılı tut | PS'i basılı tut | Kontrol merkezi → Ana ekran |
| Seçenekler | M | Options | `…` düğmesi |
| Oluştur menüsü | C | Create | |
| Önceki / sonraki sekme | Q / E | L1 / R1 | Sekmeye dokun |
| Ara (ana ekranda) | T | △ | Üstteki büyüteç |

PS tuşunu tarayıcıya iletmeyen kumandalarda Options, kendi menüsü olmayan ekranlarda kontrol merkezini açar.

## Çalıştırma

```bash
npm install
npm run dev          # http://localhost:3100
npm run typecheck
npm run build
npm run preview      # preview/index.html: sunucu gerektirmeyen tek dosyalık sürüm (GitHub Pages bunu yayınlar)
```

## Oyun ve film verisi

Depodaki `src/content/games.ts` IGDB'den alınmış oyunlarla gelir, yani konsol anahtarsız da çalışır. Filmler, güncel liste ve
katalog dışında arama için anahtar gerekir:

| Anahtar | Nereden | Ne sağlar |
| --- | --- | --- |
| `CLIENT_ID`, `CLIENT_SECRET` | [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps) üzerinde bir uygulama (IGDB, Twitch kimliğiyle çalışır) | Güncel oyunlar, PS4/PS5 kataloğunda arama |
| `TMDB_TOKEN` | [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) → "API Read Access Token" (uzun olan) | Filmler sekmesi, Film Mağazası, film araması |

### Kendi bilgisayarında

`.env.example` dosyasını `.env.local` adıyla kopyalayıp doldur, sonra:

```bash
npm run sync:games   # src/content/games.ts
npm run sync:art     # src/content/art.ts: yeni oyunların logosu ve geniş görseli (Steam, anahtar istemez)
npm run sync:movies  # src/content/movies.ts
npm run sync:store   # preview/store.json ve preview/movies.json (Pages araması)
```

`sync:art` yalnızca dosyada olmayan oyunları arar; elle seçtiğin görselleri ve kırpma ayarlarını değiştirmez.
`.env.local` git'e girmez. Kütüphanede baştan bulunan oyunları ve filmleri `scripts/sync-igdb.mjs` ile `scripts/sync-tmdb.mjs`
içindeki `TITLES` listeleri belirler.

### GitHub Pages'te

Pages'te sunucu yoktur ve sayfaya konan her anahtarı herkes görebilir. Bu yüzden veri tarayıcıda değil, yayın sırasında çekilir:
workflow oyunları, logolarını ve filmleri indirir, sayfayı derler, aramanın kullandığı `store.json` ve `movies.json` dosyalarını yanına koyar.
Anahtarlar yalnızca GitHub Actions'ta kalır.

1. Depoda **Settings → Secrets and variables → Actions → New repository secret** ile `CLIENT_ID`, `CLIENT_SECRET` ve
   `TMDB_TOKEN` adlı üç secret ekle.
2. **Actions → Pages → Run workflow** ile yayını başlat. Sonrasında her push'ta ve her gün 04.00'te (UTC) kendiliğinden yenilenir.

Secret eksikse site yine yayınlanır, ama çalışmanın özetinde bir uyarı çıkar. IGDB ya da TMDB yanıt vermezse depodaki son
`games.ts` ve `movies.ts` kullanılır; `sync:movies` çıktısını bir kez commit'lemek filmler için de bu yedeği sağlar.

Sunuculu bir yayında (ör. Vercel) arama canlıdır: `/api/games` ve `/api/movies` rotaları IGDB ve TMDB'ye sorar. Aynı üç
anahtarı orada ortam değişkeni olarak tanımla.

Ayarlar → Kullanım kılavuzu ve diğer bilgiler → Diğer bilgiler, IGDB ve TMDB'nin istediği kaynak bilgisini ve
görsellerin geldiği yerleri gösterir.

## Proje yapısı

```
src/
  app/                  Next.js giriş noktası, stiller (globals.css, apps.css, pages.css) ve arama rotaları (api/)
  components/
    Console.tsx         Ekranlar arası geçiş, geri yığını, çalışan oyun
    Overlays.tsx        Kontrol merkezi, Oluştur menüsü, video oynatıcı
    PageShell.tsx       Tam ekran sayfaların ortak çerçevesi
    games/              Lumen Rush ve sıralaması
    screens/            Ana ekran, mağaza, oyun sayfası, kütüphane, kupalar, ayarlar, arama, Game Base, medya…
  content/              Oyunlar, logoları ve görselleri (art.ts), filmler, kupalar, arkadaşlar, profil resimleri
  lib/                  Durum, girdi, ses, indirmeler, yakalamalar, çeviriler, IGDB ve TMDB erişimi
scripts/                Veri senkronu ve tek dosyalık derleme
```

## Teknik notlar

- **Girdi katmanları:** her ekran ve pencere bir katman kaydeder; tuşları yalnızca en üstteki alır.
- **Arka plan:** sistem ekranlarının ışık kumaşı WebGL ile noktalardan çizilir (`lib/threads.ts`); WebGL yoksa ekran düz siyah kalır.
- **Ölçek:** ölçüler 16:9'a göre ayarlanan tek bir birimle (`--u`) verilir; "Büyük" yazı boyutu bu birimi büyütür. Telefonun ayrı ölçüleri var.
- **Kalıcılık:** ayarlar, oyuncular ve ilerleme `localStorage`'da, yakalamalar IndexedDB'de durur. Hiçbiri cihazdan çıkmaz.
- **Alınan oyunlar:** satın alınan ya da istek listesine eklenen her başlığın verisi saklanır; günlük senkron onu katalogdan düşürse bile kaybolmaz.
