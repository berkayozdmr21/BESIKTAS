# Kara Kartal'ın uçuşu

<img src="video/acilis.webp" width="100%" alt="8.600 tüyden oluşan kartal uçuyor, BEŞİKTAŞ yazısının harfleri fareyle genişleyip daralıyor">

Beşiktaş'ı baştan sona animasyonla anlatan bir taraftar sitesi. Sayfayı kaydırdıkça kartalın peşinden 1903'e, Dolmabahçe'ye, Nevzat Demir Tesisleri'ne, futbolcuların formalarına ve Kapalı'ya gidiyorsun.

## Tam tur

Sitenin baştan sona iki dakikalık, sessiz videosu:

https://github.com/user-attachments/assets/a6d62eb9-0c04-48a5-bfdc-2ac5fb579356

## Siteyi aç

[besiktas.html](besiktas.html) dosyasını indirip çift tıkla. Sitenin tamamı bu tek dosyada; kurulum da internet de gerekmiyor.

## Tarih

<img src="video/tarih.webp" width="100%" alt="Kartalın tüyleri dağılıp sırayla 1903, 1992, 2003 ve 2021 yazıyor">

Kartalı oluşturan tüyler dağılıyor ve kulübün dönüm noktalarını yazıyor: 1903, 1992, 2003, 2021. Arada "Kara Kartal" adının 1941'de Şeref Stadı'nda nasıl doğduğu da var.

## Stat

<img src="video/stat.webp" width="100%" alt="Gece Boğaz kıyısındaki stadın tribünleri ışık noktalarıyla doluyor, kamera sahaya iniyor">

Tribünde 42.684 ışık noktası yanıyor, her koltuk için bir tane. Sayaç dolarken kamera çatının üstünden süzülüp çimlere iniyor.

## Nevzat Demir Tesisleri

<img src="video/tesisler.webp" width="100%" alt="Tesisler mürekkep çizimi gibi beliriyor, sahalarda futbolcular rondo ve şut çalışıyor">

Tesisler beyaz kâğıda mürekkeple çizilir gibi beliriyor. Sahalarda rondo ve şut antrenmanı sürüyor, güneş gün boyu yer değiştiriyor. Yerleşim temsilidir.

## Kadro

<img src="video/kadro.webp" width="100%" alt="İlk on birin formaları sahaya diziliyor, ardından tek forma fareyle çevriliyor">

30 futbolcunun her birinin kumaş gibi dalgalanan 3D forması var. Formayı fareyle çevir, ok tuşlarıyla ya da numaralara basarak oyuncu değiştir.

## Tribün

<img src="video/tribun.webp" width="100%" alt="Yazılan KARA KARTAL yazısı tribünde koreografiye dönüşüyor, ardından meşaleler yanıyor">

Ne yazarsan tribün onu kartonlarla açıyor. "Basılı tut, bağır" düğmesine bastıkça ses 132 desibele tırmanıyor ve meşaleler yanıyor. Sitedeki tek renk o kırmızı.

## Telefonda

<img src="video/telefon.webp" width="100%" alt="Sitenin telefon görünümünde açılış, stat, kadro ve tribün bölümleri">

Telefon ekranına göre ayrı kamera açıları ve daha az tüy kullanılıyor. Cihazında "hareketi azalt" ayarı açıksa animasyonlar sadeleşiyor.

## Kadroyu güncelle

Oyuncular [js/data.js](js/data.js) dosyasında. Orayı değiştirdikten sonra tek dosyalık sürümü yenile:

```
python birlestir.py
```

## Nasıl yapıldı

Kütüphane yok; sahneler doğrudan WebGL2 ile çiziliyor, tribün uğultusu tarayıcıda üretiliyor.

| Dosya | İşi |
| --- | --- |
| [index.html](index.html) | Sayfa yapısı ve bütün metinler |
| [js/main.js](js/main.js) | Kaydırmayı sahnelere bağlar, kadro ve tribün etkileşimlerini yürütür |
| [js/feathers.js](js/feathers.js) | Tüylerden kartal ve yıllar |
| [js/stadium.js](js/stadium.js) | Stat, Boğaz ve tribün ışıkları |
| [js/facility.js](js/facility.js) | Nevzat Demir çizimi ve antrenman |
| [js/jersey.js](js/jersey.js) | Kumaş formalar |
| [js/tifo.js](js/tifo.js) | Karton koreografi ve meşaleler |
| [js/core.js](js/core.js) | Matematik, çizim altyapısı ve çubuklu geçişler |

## Kaynaklar

Kadro ve lig bilgileri 20 Aralık 2026 tarihli.

- Sezon ve kadro: [Vikipedi (EN)](https://en.wikipedia.org/wiki/2026%E2%80%9327_Be%C5%9Fikta%C5%9F_J.K._season), [Vikipedi (TR)](https://tr.wikipedia.org/wiki/Be%C5%9Fikta%C5%9F_(futbol_tak%C4%B1m%C4%B1)_2026-27_sezonu), [Kartalix](https://kartalix.com/kadro), [Fotomaç](https://www.fotomac.com.tr/besiktas/2026/12/20/iste-trendyol-super-ligde-guncel-puan-durumu)
- Stat ve tesisler: [Beşiktaş Stadyumu](https://en.wikipedia.org/wiki/Be%C5%9Fikta%C5%9F_Stadium), [Nevzat Demir Tesisleri](https://tr.wikipedia.org/wiki/BJK_Nevzat_Demir_Tesisleri), [CNN Türk](https://www.cnnturk.com/spor/futbol/besiktas-altyapisi-umraniyedeki-yeni-sahasina-kavustu)
- Tarih ve tribün: [Hakkı Yeten](https://tr.wikipedia.org/wiki/Hakk%C4%B1_Yeten), [Süleyman Seba](https://tr.wikipedia.org/wiki/S%C3%BCleyman_Seba), [Çarşı](https://tr.wikipedia.org/wiki/%C3%87ar%C5%9F%C4%B1_(taraftar_grubu))

## Lisans

Kod [Apache 2.0](LICENSE) ile lisanslı. Yazı tipleri Anybody ve Schibsted Grotesk, SIL Open Font License ile dağıtılıyor ([Anybody](fonts/Anybody-OFL.txt), [Schibsted Grotesk](fonts/SchibstedGrotesk-OFL.txt)).

Bu bir taraftar çalışmasıdır, Beşiktaş JK'nin resmî sitesi değildir. Kulüp arması ve sponsor logosu kullanılmadı.
