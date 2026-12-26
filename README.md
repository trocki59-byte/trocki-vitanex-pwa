# TROÇKİ VİTANEX — Kişisel Yaşam Yönetim Sistemi

**Hayatını Sen Yönet**

- **Geliştirici:** TROÇKİ STUDIO
- **Sürüm:** 1.7.0
- **Platform:** HTML5 / CSS3 / JavaScript / Progressive Web App (PWA)

TROÇKİ VİTANEX; sağlık, beslenme, finans, görevler, yürüyüş, eğitim, kişisel gelişim, sosyal yaşam, iş ve kariyer alanlarını tek bir çevrimdışı, sunucusuz ve gizlilik odaklı uygulamada birleştirir.

> **Önemli Bilgilendirme:** Tüm kişisel veriler yalnızca tarayıcınızın `localStorage` alanında saklanır. Harici sunucu, üyelik veya ücretli abonelik gerekmez. Sağlık skoru kişisel kayıt ve hedeflere dayalı bir göstergedir; tıbbi teşhis niteliği taşımaz.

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

## GitHub Pages Yayını

`.github/workflows/deploy.yml` dosyası `main` dalına her push sonrasında siteyi otomatik olarak GitHub Pages üzerinde yayınlar. Depo ayarlarında **Settings → Pages → Source: GitHub Actions** seçeneğini etkinleştirmeniz yeterlidir.
