# TROÇKİ VİTANEX — Kişisel Yaşam Yönetim Sistemi

**Hayatını Sen Yönet**

- **Geliştirici:** TROÇKİ STUDIO
- **Sürüm:** 1.8.1
- **Platform:** HTML5 / CSS3 / JavaScript / Progressive Web App (PWA)

TROÇKİ VİTANEX; sağlık, beslenme, finans, görevler, yürüyüş, eğitim, kişisel gelişim, sosyal yaşam, iş ve kariyer alanlarını tek bir çevrimdışı, sunucusuz ve gizlilik odaklı uygulamada birleştirir.

> **Önemli Bilgilendirme:** Tüm kişisel veriler varsayılan olarak tarayıcınızın `localStorage` alanında saklanır. İsterseniz üst bardaki bulut simgesinden veya **Ayarlar ve Yedek → Bulut Eşitleme** bölümünden e-posta ve şifreyle giriş yaparak bilgisayar ve telefon arasında **otomatik Supabase bulut senkronizasyonu** açabilirsiniz. Sağlık skoru kişisel kayıt ve hedeflere dayalı bir göstergedir; tıbbi teşhis niteliği taşımaz.

## Özellikler

- **Ana Ekran:** Kişiye özel karşılama, günün tarihi, sağlık skoru, aylık finans özeti, görev özeti, hatırlatmalar, bildirim merkezi, tüm modül kartları ve güncelleme bildirimi.
- **Sağlık Modülü:** Kilo, tansiyon, nabız, SpO₂, uyku, egzersiz, su tüketimi ve hedefi, ilaç kayıt/takip/hatırlatma, doktor randevuları, etkileşimli ölçüm grafikleri, sağlık geçmişi, sağlık skoru ve PDF sağlık raporu.
- **Beslenme Modülü:** Kahvaltı, öğle, akşam, ara öğün kayıtları, kalori hedefi & dağılım grafiği, günlük geçmiş, düzenlenebilir aylık yemek menüsü, öneriler ve PDF beslenme raporu.
- **Finans Modülü:** Gelir ve gider kayıtları, kategoriler, aylık bütçe takibi, net mali durum, tasarruf oranı, ödeme planları (Kredi, Kredi Kartı, KMH, Kira, Aidat, Fatura), ödeme hatırlatmaları, harcama dağılımı donut grafiği, son 6 aylık gelir-gider grafiği, CSV ve PDF raporu.
- **Görevler Modülü:** Düşük/orta/yüksek öncelik, Bekleyen / Devam Eden / Tamamlanan durumları, Kanban pano & liste & görev geçmişi görünümleri, tamamlanma oranı ve PDF raporu.
- **Yürüyüş, Eğitim, Kişisel Gelişim, Sosyal Yaşam, İş ve Kariyer:** Adım takibi ve haftalık grafik, eğitim saatleri, 7 günlük alışkanlık zinciri, kitap okuma, günlük yansıtma, özel gün hatırlatmaları, proje ilerlemesi ve odak/başarı günlüğü.
- **Raporlar ve Yedekleme:** Yazdırılabilir / PDF raporlama merkezi, tam JSON yedekleme & geri yükleme, açık/koyu tema, finansal gizlilik maskesi, çevrimdışı PWA desteği.

## Klavye Kısayolları

- `Q`: Hızlı kayıt penceresi
- `Esc`: Açık pencere veya çekmeceyi kapat

## Yerel Çalıştırma

Sıfır derleme adımı gerektirir. Yerel bir sunucu ile başlatmak için:

```bash
python3 -m http.server 8080
```

Ardından tarayıcınızda `http://localhost:8080` adresini açabilirsiniz.

## Telefona Kurulum (Mobil PWA)

- **Android (Chrome / Edge):** https://trocki59-byte.github.io/trocki-vitanex-pwa/ adresini açın ve üstteki **Kur** butonuna (veya **Menü ⋮ → Uygulamayı yükle**) dokunun.
- **iPhone / iPad (Safari):** Aynı adresi **Safari** ile açın → **Paylaş → Ana Ekrana Ekle → Ekle**.
- **Modüller → Telefona Kur** veya **Ayarlar ve Yedek → Telefona Uygulama Olarak Kur** satırından kurulum rehberini ve bağlantıyı kopyalama düğmesini açabilirsiniz.

## Bilgisayar ve Telefon Eşzamanlı Güncelleme

Uygulama hem bilgisayarda hem telefonda tek kaynaktan (`version.json` + ağ öncelikli Service Worker) güncellenir:

- Her yeni sürümde `version.json`, `sw.js`, `js/store.js` (`APP_VERSION`), `index.html` (`data-app-version`) ve `README.md` birlikte güncellenmelidir. `STORAGE_KEY` değiştirilmez; mevcut kullanıcı verileri korunur.
- Service Worker, aynı origin dosyalarında ağ öncelikli (`cache: "no-cache"`) çalışır; `version.json` ve `sw.js` hiçbir zaman önbellekten verilmez (`updateViaCache: "none"`).
- Uygulama açılışında, sekmeye/uygulamaya dönüşte, çevrimiçi olunca ve 15 dakikada bir sürüm kontrol edilir; yeni sürüm bulunduğunda üstte sürüm numarası ve notuyla güncelleme şeridi gösterilir.
- Eski `v1.7.0` önbellek öncelikli Service Worker kurulu cihazlarda ilk geçişte bir kez sayfayı sert yenilemek veya uygulamayı kapatıp açmak gerekebilir; `v1.7.1` sonrasında tüm güncellemeler otomatik eşitlenir.
- **Bulut veri senkronizasyonu (`v1.8.0`):** Uygulama güncelleme mekanizmasına ek olarak **Bulut Eşitleme** ile kişisel kayıtlarınız da bilgisayar ve telefon arasında eşitlenir.

## Supabase Bulut Senkronizasyonu

- **Proje:** `trocki-vitanex` (`eu-central-1` — Frankfurt), veritabanı şeması: [`supabase/setup.sql`](supabase/setup.sql).
- **Güvenlik:** Yalnızca herkese açık `publishable` anahtar istemcide kullanılır. `public.vitanex_sync` tablosu `authenticated` rolüne ve `(select auth.uid()) = user_id` RLS kurallarına kilitlidir; anonim kullanıcıların ve başka hesapların erişimi yoktur. Supabase API ve oturum yanıtları Service Worker önbelleğine yazılmaz.
- **Eşitleme davranışı:** Değişiklikler ~1,2 saniye sonra buluta gönderilir; Supabase Realtime (`postgres_changes`) ile açık diğer cihaza anında iletilir. Çevrimdışı değişiklikler kaydedilir, bağlantı gelince çakışma/birleştirme motoru (`rev` iyimser eşzamanlılık kontrolü) ile güvenle eşitlenir. İlk eşitlemeden önce cihazda yerel güvenlik yedeği (`trocki_vitanex_pre_sync_backup`) saklanır.
- **Dashboard ayarı:** E-posta doğrulama ve şifre sıfırlama bağlantılarının doğru çalışması için Supabase Dashboard → **Authentication → URL Configuration** altında `Site URL` olarak `https://trocki59-byte.github.io/trocki-vitanex-pwa/` ve Redirect URL olarak `https://trocki59-byte.github.io/trocki-vitanex-pwa/**` tanımlanmalıdır.

## GitHub Pages Yayını

`.github/workflows/deploy.yml` dosyası `main` dalına her push sonrasında sürüm tutarlılığını (`version.json`, `sw.js`, `js/store.js`, `index.html`) ve JS sözdizimini doğrulayıp siteyi otomatik olarak GitHub Pages üzerinde yayınlar. Depo ayarlarında **Settings → Pages → Source: GitHub Actions** seçeneğini etkinleştirmeniz yeterlidir.
