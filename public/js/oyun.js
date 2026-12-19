// Harf Bilmecesi oyununun kodu
// (girisYapan değişkeni ortak.js dosyasından gelir)

const TOPLAM_SURE = 300; // saniye (5 dakika)

// Oyunun durumunu tutan değişkenler
let sorular = [];      // sunucudan gelen sorular (her harf için 1 tane)
let sira = [];         // henüz cevaplanmamış soruların numaraları
let yanlislar = [];    // yanlış cevaplanan sorular (oyun sonu analizi için)
let dogruSayisi = 0;
let yanlisSayisi = 0;
let kalanSure = TOPLAM_SURE;
let sayac = null;      // setInterval'in numarası (durdurmak için)

// HTML nesneleri
const baslangicEkrani = document.getElementById("baslangicEkrani");
const oyunEkrani = document.getElementById("oyunEkrani");
const sonucEkrani = document.getElementById("sonucEkrani");
const harflerKutusu = document.getElementById("harfler");
const cevapKutusu = document.getElementById("cevap");
const oyunMesaji = document.getElementById("oyunMesaji");

// Giriş yapılmadıysa oyuncuyu uyar (oyun yine oynanabilir ama skor kaydedilmez)
if (girisYapan === null) {
    document.getElementById("girisUyarisi").innerHTML =
        'Skorunun kaydedilmesi için <a href="giris.html">giriş yapmalısın</a>.';
}

// ---------- OYUNU BAŞLAT ----------
function oyunuBaslat() {
    // Soruları sunucudan (veritabanından) iste
    fetch("/api/sorular")
        .then(function (yanit) {
            return yanit.json();
        })
        .then(function (gelenSorular) {
            sorular = gelenSorular;

            // Değişkenleri sıfırla
            sira = [];
            yanlislar = [];
            dogruSayisi = 0;
            yanlisSayisi = 0;
            kalanSure = TOPLAM_SURE;

            // Harf kutularını oluştur ve sırayı doldur: 0, 1, 2, ...
            let harflerHtml = "";
            for (let i = 0; i < sorular.length; i++) {
                harflerHtml += '<span class="harf-kucuk" id="harf-' + i + '">' + sorular[i].harf + '</span>';
                sira.push(i);
            }
            harflerKutusu.innerHTML = harflerHtml;

            // Ekranları değiştir
            baslangicEkrani.className = "gizli";
            sonucEkrani.className = "gizli";
            oyunEkrani.className = "";

            sayaclariYaz();
            oyunMesaji.innerHTML = "";
            soruyuGoster();

            // Her 1 saniyede süreyi 1 azalt
            sayac = setInterval(function () {
                kalanSure = kalanSure - 1;
                document.getElementById("sure").innerHTML = kalanSure;
                if (kalanSure <= 0) {
                    oyunuBitir();
                }
            }, 1000);
        })
        .catch(function () {
            document.getElementById("girisUyarisi").innerHTML =
                '<span class="yanlis">Sorular yüklenemedi. Sunucunun çalıştığından emin ol.</span>';
        });
}

// Süre, doğru ve yanlış sayılarını ekrana yazar
function sayaclariYaz() {
    document.getElementById("sure").innerHTML = kalanSure;
    document.getElementById("dogruSayisi").innerHTML = dogruSayisi;
    document.getElementById("yanlisSayisi").innerHTML = yanlisSayisi;
}

// ---------- SIRADAKİ SORUYU GÖSTER ----------
function soruyuGoster() {
    // Sırada soru kalmadıysa oyun biter
    if (sira.length === 0) {
        oyunuBitir();
        return;
    }

    const soruNo = sira[0]; // sıranın başındaki soru
    document.getElementById("aktifHarf").innerHTML = sorular[soruNo].harf;
    document.getElementById("ipucu").innerHTML = sorular[soruNo].ipucu;
    document.getElementById("harf-" + soruNo).className = "harf-kucuk aktif";

    cevapKutusu.value = "";
    cevapKutusu.focus();
}

// ---------- CEVAPLA ----------
function cevapla() {
    const soruNo = sira[0];
    // Boşlukları sil ve Türkçe kurallarıyla küçük harfe çevir (I -> ı, İ -> i)
    const yazilan = cevapKutusu.value.trim().toLocaleLowerCase("tr");

    // Hata kontrolü: boş cevap gönderilemez
    if (yazilan === "") {
        oyunMesaji.innerHTML = "Cevap yazmadan gönderemezsin. Bilmiyorsan Pas'a bas.";
        oyunMesaji.className = "mt-3 mb-0 yanlis";
        return;
    }

    if (yazilan === sorular[soruNo].cevap) {
        dogruSayisi = dogruSayisi + 1;
        document.getElementById("harf-" + soruNo).className = "harf-kucuk harf-dogru";
        oyunMesaji.innerHTML = "Doğru!";
        oyunMesaji.className = "mt-3 mb-0 dogru";
    } else {
        yanlisSayisi = yanlisSayisi + 1;
        document.getElementById("harf-" + soruNo).className = "harf-kucuk harf-yanlis";
        // Doğru cevap burada gösterilmez (süre kaybettirmesin); oyun sonunda listelenir
        yanlislar.push({ soruNo: soruNo, yazilan: yazilan });
        oyunMesaji.innerHTML = "Yanlış!";
        oyunMesaji.className = "mt-3 mb-0 yanlis";
    }

    sira.shift(); // cevaplanan soruyu sıradan çıkar
    sayaclariYaz();
    soruyuGoster();
}

// ---------- PAS GEÇ ----------
function pasGec() {
    const soruNo = sira[0];
    document.getElementById("harf-" + soruNo).className = "harf-kucuk harf-pas";
    oyunMesaji.innerHTML = "Pas geçildi, bu harf sona eklendi.";
    oyunMesaji.className = "mt-3 mb-0";

    sira.shift();      // sıranın başından çıkar
    sira.push(soruNo); // sıranın sonuna ekle (tekrar sorulacak)
    soruyuGoster();
}

// ---------- OYUNU BİTİR ----------
function oyunuBitir() {
    if (sayac === null) return;
    clearInterval(sayac); // süreyi durdur
    sayac = null;

    const puan = dogruSayisi * 10;
    const bosSayisi = sorular.length - dogruSayisi - yanlisSayisi;

    oyunEkrani.className = "gizli";
    sonucEkrani.className = "text-center";
    document.getElementById("sonucYazisi").innerHTML =
        "Puan: <strong>" + puan + "</strong> (Doğru: " + dogruSayisi +
        ", Yanlış: " + yanlisSayisi + ", Boş: " + bosSayisi + ")";

    analiziYaz();

    const skorMesaji = document.getElementById("skorMesaji");

    // Giriş yapılmadıysa skor kaydedilmez
    if (girisYapan === null) {
        skorMesaji.innerHTML = 'Skorun kaydedilmedi. Kaydetmek için <a href="giris.html">giriş yap</a>.';
        return;
    }

    // Skoru sunucuya gönder (veritabanına yazılır)
    fetch("/api/skor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullaniciAdi: girisYapan, dogru: dogruSayisi, yanlis: yanlisSayisi })
    })
        .then(function (yanit) {
            return yanit.json();
        })
        .then(function (veri) {
            skorMesaji.innerHTML = veri.mesaj;
        })
        .catch(function () {
            skorMesaji.innerHTML = '<span class="yanlis">Skor kaydedilemedi: sunucuya ulaşılamadı.</span>';
        });
}

// ---------- OYUN SONU ANALİZİ ----------
// Yanlış ve boş kalan soruları doğru cevaplarıyla birlikte tabloya yazar
function analiziYaz() {
    let satirlar = "";

    // Yanlış cevaplananlar
    for (let i = 0; i < yanlislar.length; i++) {
        const soru = sorular[yanlislar[i].soruNo];
        satirlar += "<tr>" +
            "<td><strong>" + soru.harf + "</strong></td>" +
            "<td>" + soru.ipucu + "</td>" +
            '<td class="yanlis">' + guvenliYazi(yanlislar[i].yazilan) + "</td>" +
            '<td class="dogru">' + soru.cevap + "</td>" +
            "</tr>";
    }

    // Boş kalanlar: oyun bittiğinde hâlâ sırada bekleyen sorular
    for (let i = 0; i < sira.length; i++) {
        const soru = sorular[sira[i]];
        satirlar += "<tr>" +
            "<td><strong>" + soru.harf + "</strong></td>" +
            "<td>" + soru.ipucu + "</td>" +
            "<td>(boş)</td>" +
            '<td class="dogru">' + soru.cevap + "</td>" +
            "</tr>";
    }

    const analizBolumu = document.getElementById("analizBolumu");
    if (satirlar === "") {
        // Hepsi doğruysa tabloyu gösterme
        analizBolumu.className = "gizli";
    } else {
        analizBolumu.className = "mt-4";
        document.getElementById("analizSatirlari").innerHTML = satirlar;
    }
}

// Oyuncunun yazdığı cevap ekrana yazılırken < ve > işaretleri HTML etiketi sayılmasın
function guvenliYazi(yazi) {
    return yazi.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---------- BUTONLAR ----------
document.getElementById("baslaButonu").addEventListener("click", oyunuBaslat);
document.getElementById("tekrarButonu").addEventListener("click", oyunuBaslat);
document.getElementById("cevaplaButonu").addEventListener("click", cevapla);
document.getElementById("pasButonu").addEventListener("click", pasGec);
document.getElementById("bitirButonu").addEventListener("click", function () {
    const mesaj = "Oyunu bitirmek istiyor musun? Göndermediğin " + sira.length +
        " cevap boş sayılacak. Pas geçtiğin sorular da bu sayıya dahil.";
    if (window.confirm(mesaj)) {
        oyunuBitir();
    } else {
        cevapKutusu.focus();
    }
});

// Cevap kutusunda Enter'a basılınca da cevapla
cevapKutusu.addEventListener("keydown", function (olay) {
    if (olay.key === "Enter") {
        cevapla();
    }
});
