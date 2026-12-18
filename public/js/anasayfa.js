// Ana sayfadaki örnek sorunun kontrolü

const dogruCevap = "araba";

// HTML nesnelerini id ile seçiyoruz
const cevapKutusu = document.getElementById("ornekCevap");
const kontrolButonu = document.getElementById("ornekButon");
const sonucYazisi = document.getElementById("ornekSonuc");

// Butona tıklanınca cevabı kontrol et
kontrolButonu.addEventListener("click", function () {
    // trim: baştaki/sondaki boşlukları siler
    // toLocaleLowerCase("tr"): Türkçe kurallarıyla küçük harfe çevirir (I -> ı, İ -> i)
    const yazilan = cevapKutusu.value.trim().toLocaleLowerCase("tr");

    // Hata kontrolü: boş cevap
    if (yazilan === "") {
        sonucYazisi.innerHTML = "Lütfen bir cevap yaz.";
        sonucYazisi.className = "mt-3 mb-0 yanlis";
        return;
    }

    if (yazilan === dogruCevap) {
        sonucYazisi.innerHTML = "Doğru! Gerçek oyunda 20'den fazla harf seni bekliyor.";
        sonucYazisi.className = "mt-3 mb-0 dogru";
    } else {
        sonucYazisi.innerHTML = "Yanlış, tekrar dene. İpucu: A ile başlıyor.";
        sonucYazisi.className = "mt-3 mb-0 yanlis";
    }
});
