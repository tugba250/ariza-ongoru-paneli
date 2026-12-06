# Dijital İkiz Bakım Paneli (Temsili Prototip)

▶️ Canlı demoyu aç
https://tugba250.github.io/ariza-ongoru-paneli/

**Yapay Zekâ Destekli Arıza Öngörü ve Finansal Etki Analizi Platformu** projesinin web panelini tanıtan etkileşimli bir demodur. Proje, TÜBİTAK 2209-A Üniversite Öğrencileri Araştırma Projeleri Destekleme Programı (2026 Yılı 1. Dönem) kapsamında hazırlanan araştırma önerisine dayanır.

> ⚠️ **Not:** Bu demo **simüle veri** kullanır ve gerçek bir ölçüm ya da model sonucu değildir. Platformun nasıl çalışacağını göstermek için hazırlanmış temsili bir prototiptir. Gerçek prototip, projenin 12 aylık iş planının çıktısıdır.

## Ne gösteriyor?

Düşük maliyetli bir sensör düğümüyle (ESP32, ivmeölçer, sıcaklık sensörü) izlenen bir motor/fan düzeneğinin durumunu ve buna göre önerilen bakım kararını canlı olarak gösterir:

- **Dijital ikiz**: motor, mil, ön ve arka rulman ve fandan oluşan makinenin canlı çizimi. Her parça sağlık durumuna göre renk değiştirir (yeşil: sağlıklı, turuncu: dikkat, kırmızı: kritik); titreşim arttıkça makine titrer, ısınan rulmanın çevresi kızarır. Bir parçaya tıklayınca o parçanın sağlık yüzdesi, sıcaklığı ve kalan ömrü görünür.
- **Titreşim sinyali** ve **sıcaklık** grafiği
- **Anomali skoru** (0–1)
- **Kalan ömür tahmini**: tek bir sayı yerine %90 güven aralığı (gün)
- **Bakım kararı**: üç kademeli öneri
  - 🔵 İzlemeye devam
  - 🟠 Parça siparişi ver
  - 🔴 Planlı durdur ve değiştir
- **Finansal etki**: müdahale edilmezse beklenen kayıp ile planlı müdahale maliyetinin Türk Lirası cinsinden karşılaştırması
- **Teknisyen bildirimleri**: karar değiştiğinde düşen Türkçe mesajlar

## Nasıl çalıştırılır?

Kurulum gerekmez. Depoyu indirip `index.html` dosyasını bir tarayıcıda açmanız yeterlidir.

### GitHub Pages ile yayınlama

1. Depoyu GitHub'a yükleyin.
2. **Settings → Pages** bölümüne gidin.
3. **Source** olarak `Deploy from a branch`, dal olarak `main` ve klasör olarak `/ (root)` seçin.
4. Birkaç dakika içinde demo `https://<kullanıcı-adı>.github.io/<depo-adı>/` adresinde yayında olur.

## Kullanım

| Düğme | İşlevi |
|---|---|
| **Arıza ekle: Ön rulman / Arka rulman / Fan dengesizliği** | Seçilen parçada bozulmayı başlatır (tekrar basınca durdurur) |
| **Hızlandır ×5** | Simülasyon zamanını 5 kat hızlandırır |
| **Arızalı parçayı değiştir** | Bozulmuş parçaları yeniler, makine sağlıklı duruma döner |
| **Sıfırla** | Her şeyi başa alır |

Alttaki **işletme maliyet girdileri** (planlı değişim maliyeti, arıza sonrası değişim maliyeti, saatlik duruş maliyeti, arızada duruş süresi, parça tedarik süresi) değiştirildiğinde karar anında güncellenir. Örneğin tedarik süresini uzatmak, sistemin parça siparişini ve değişimi daha erken önermesine yol açar.

## Simülasyon modeli (basitleştirilmiş)

Demo, gerçek projedeki yöntemin sadeleştirilmiş bir taklididir:

- **Bozulma:** Her parça için 0 (sağlıklı) ile 1 (arıza) arasında bir bozulma düzeyi `d`; o parçaya arıza eklendiğinde her simülasyon saatinde artar. Karar, en riskli parçaya göre verilir.
- **Titreşim:** Genliği rulman bozulmasıyla büyüyen sinüs bileşenleri + gürültü; rulman kusurunda darbeler, fan dengesizliğinde düşük frekanslı salınım eklenir.
- **Anomali skoru:** Titreşim RMS değerinin lojistik fonksiyonu.
- **Kalan ömür:** Medyan `90 × (1 − d)^1,6` gün; belirsizlik normal dağılımla modellenir ve %90 aralık gösterilir.
- **Karar kuralı:**
  - Tedarik süresi içinde arıza olasılığı ≥ %30 ya da medyan kalan ömür ≤ tedarik süresi ise → **Planlı durdur ve değiştir**
  - Tedarik süresi + 10 gün içinde arıza olasılığı ≥ %15 ya da anomali skoru > 0,7 ise → **Parça siparişi ver**
  - Aksi halde → **İzlemeye devam**
- **Beklenen kayıp:** `P(tedarik süresi içinde arıza) × (arıza sonrası değişim maliyeti + duruş süresi × saatlik duruş maliyeti)`

Gerçek projede karar motoru, Chen vd. (2017) tarafından önerilen ortak değişim ve yedek parça siparişi modelinden uyarlanacak ve uzun dönem beklenen maliyet oranını en aza indirecektir.

## Klasör yapısı

```
├── index.html   # Sayfa yapısı
├── style.css    # Görünüm
├── app.js       # Simülasyon ve karar mantığı
└── README.md
```

Harici bağımlılık yoktur; yalnızca Google Fonts'tan Rubik ve Inter yazı tipleri yüklenir.

## Ekip

- Yüsra DİNÇ
- Tuğba ÇİFTCİ
- Aisana SERİKZHANOVA

**Akademik Danışman:** Melek ŞENTÜRK · Karabük Üniversitesi
