/* Kadro: 20 Aralık 2026 itibarıyla. Yeni transferde yalnız bu dosyayı düzenlemek yeter.
   no: forma numarası, ad: tam ad, sirt: formadaki yazı, grup: K/D/O/F, not: isteğe bağlı kısa bilgi */
window.BJK = window.BJK || {};
BJK.KADRO = [
  { no: 1, ad: "Alexander Nübel", sirt: "NÜBEL", grup: "K", ulke: "Almanya", yas: 29, not: "Temmuz 2026'da Bayern Münih'ten geldi." },
  { no: 80, ad: "Doğan Alemdar", sirt: "ALEMDAR", grup: "K", ulke: "Türkiye", yas: 23, not: "Temmuz 2026'da Başakşehir'den geldi." },
  { no: 96, ad: "Emir Yaşar", sirt: "YAŞAR", grup: "K", ulke: "Türkiye", yas: 20 },
  { no: 11, ad: "Kassoum Ouattara", sirt: "OUATTARA", grup: "D", ulke: "Fildişi Sahili", yas: 21, not: "Temmuz 2026'da Monaco'dan geldi." },
  { no: 12, ad: "Emmanuel Agbadou", sirt: "AGBADOU", grup: "D", ulke: "Fildişi Sahili", yas: 29 },
  { no: 22, ad: "Taylan Bulut", sirt: "BULUT", grup: "D", ulke: "Almanya", yas: 20 },
  { no: 33, ad: "Rıdvan Yılmaz", sirt: "YILMAZ", grup: "D", ulke: "Türkiye", yas: 25 },
  { no: 35, ad: "Tiago Djaló", sirt: "DJALÓ", grup: "D", ulke: "Portekiz", yas: 26 },
  { no: 50, ad: "Ümit Akdağ", sirt: "AKDAĞ", grup: "D", ulke: "Romanya", yas: 22 },
  { no: 53, ad: "Emirhan Topçu", sirt: "TOPÇU", grup: "D", ulke: "Türkiye", yas: 26 },
  { no: 58, ad: "Yasin Özcan", sirt: "ÖZCAN", grup: "D", ulke: "Türkiye", yas: 20 },
  { no: 62, ad: "Michael Murillo", sirt: "MURILLO", grup: "D", ulke: "Panama", yas: 30 },
  { no: 63, ad: "Mustafa Azem Yortaç", sirt: "YORTAÇ", grup: "D", ulke: "Türkiye", yas: 18 },
  { no: 4, ad: "Wilfred Ndidi", sirt: "NDIDI", grup: "O", ulke: "Nijerya", yas: 29 },
  { no: 6, ad: "Salih Özcan", sirt: "ÖZCAN", grup: "O", ulke: "Türkiye", yas: 28, not: "Temmuz 2026'da Dortmund'dan geldi." },
  { no: 7, ad: "Milot Rashica", sirt: "RASHICA", grup: "O", ulke: "Kosova", yas: 30 },
  { no: 8, ad: "Kartal Kayra Yılmaz", sirt: "YILMAZ", grup: "O", ulke: "Türkiye", yas: 25 },
  { no: 10, ad: "Orkun Kökçü", sirt: "KÖKÇÜ", grup: "O", ulke: "Türkiye", yas: 25, not: "Takım kaptanı. Bonservisi Temmuz 2026'da Benfica'dan alındı." },
  { no: 15, ad: "Junior Olaitan", sirt: "OLAITAN", grup: "O", ulke: "Benin", yas: 24 },
  { no: 18, ad: "Václav Černý", sirt: "ČERNÝ", grup: "O", ulke: "Çekya", yas: 28 },
  { no: 21, ad: "Fabio Miretti", sirt: "MIRETTI", grup: "O", ulke: "İtalya", yas: 22, not: "Juventus'tan kiralık." },
  { no: 29, ad: "İlhan Fakılı", sirt: "FAKILI", grup: "O", ulke: "Türkiye", yas: 20, not: "Temmuz 2026'da Clermont'dan geldi." },
  { no: 9, ad: "Oh Hyeon-gyu", sirt: "OH", grup: "F", ulke: "Güney Kore", yas: 25 },
  { no: 17, ad: "Ernest Poku", sirt: "POKU", grup: "F", ulke: "Hollanda", yas: 22, not: "Bayer Leverkusen'den kiralık." },
  { no: 19, ad: "Leandro Trossard", sirt: "TROSSARD", grup: "F", ulke: "Belçika", yas: 31, not: "Temmuz 2026'da Arsenal'dan geldi." },
  { no: 23, ad: "Mustafa Hekimoğlu", sirt: "HEKİMOĞLU", grup: "F", ulke: "Türkiye", yas: 19 },
  { no: 28, ad: "Dušan Vlahović", sirt: "VLAHOVIĆ", grup: "F", ulke: "Sırbistan", yas: 26, not: "Ligin ilk 16 haftasında 14 gol attı." },
  { no: 66, ad: "Ozan Sevim", sirt: "SEVİM", grup: "F", ulke: "Türkiye", yas: 19 },
  { no: 70, ad: "Ahmet Sami Bircan", sirt: "BİRCAN", grup: "F", ulke: "Türkiye", yas: 19 },
  { no: 90, ad: "Semih Kılıçsoy", sirt: "KILIÇSOY", grup: "F", ulke: "Türkiye", yas: 20 },
];
BJK.GRUP = { K: "Kaleci", D: "Defans", O: "Orta saha", F: "Hücum" };
/* örnek diziliş (4-2-3-1): [forma no, x, z] */
BJK.DIZILIS = [[1, 0, 5.2], [33, -6.4, 1.6], [53, -2.2, 2.3], [12, 2.2, 2.3], [62, 6.4, 1.6], [4, -2.4, -1.9], [10, 2.4, -1.9], [19, -6.2, -5.6], [21, 0, -5.9], [18, 6.2, -5.6], [28, 0, -10]];
