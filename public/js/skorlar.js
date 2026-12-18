// Skor tablosu sayfası: skorları sunucudan alıp tablolara yazar
// (girisYapan değişkeni ortak.js dosyasından gelir)

const enIyilerTablosu = document.getElementById("enIyiler");
const benimTablom = document.getElementById("benimSkorlarim");

// ---------- EN İYİ 10 SKOR ----------
fetch("/api/skorlar")
    .then(function (yanit) {
        return yanit.json();
    })
    .then(function (skorlar) {
        if (skorlar.length === 0) {
            enIyilerTablosu.innerHTML = '<tr><td colspan="6" class="text-center">Henüz skor yok. İlk sen ol!</td></tr>';
            return;
        }

        let satirlar = "";
        for (let i = 0; i < skorlar.length; i++) {
            satirlar += "<tr>" +
                "<td>" + (i + 1) + "</td>" +
                "<td>" + skorlar[i].kullanici_adi + "</td>" +
                "<td>" + skorlar[i].puan + "</td>" +
                "<td>" + skorlar[i].dogru + "</td>" +
                "<td>" + skorlar[i].yanlis + "</td>" +
                "<td>" + skorlar[i].tarih + "</td>" +
                "</tr>";
        }
        enIyilerTablosu.innerHTML = satirlar;
    })
    .catch(function () {
        enIyilerTablosu.innerHTML = '<tr><td colspan="6" class="text-center yanlis">Skorlar yüklenemedi.</td></tr>';
    });

// ---------- BENİM SKORLARIM ----------
if (girisYapan === null) {
    // Giriş yapılmadıysa sunucuya hiç sorma
    benimTablom.innerHTML = '<tr><td colspan="4" class="text-center">Skorlarını görmek için <a href="giris.html">giriş yap</a>.</td></tr>';
} else {
    // encodeURIComponent: kullanıcı adındaki özel karakterler adres içinde bozulmasın diye
    fetch("/api/skorlarim?kullaniciAdi=" + encodeURIComponent(girisYapan))
        .then(function (yanit) {
            return yanit.json();
        })
        .then(function (skorlar) {
            if (skorlar.length === 0) {
                benimTablom.innerHTML = '<tr><td colspan="4" class="text-center">Henüz oyun oynamadın.</td></tr>';
                return;
            }

            let satirlar = "";
            for (let i = 0; i < skorlar.length; i++) {
                satirlar += "<tr>" +
                    "<td>" + skorlar[i].puan + "</td>" +
                    "<td>" + skorlar[i].dogru + "</td>" +
                    "<td>" + skorlar[i].yanlis + "</td>" +
                    "<td>" + skorlar[i].tarih + "</td>" +
                    "</tr>";
            }
            benimTablom.innerHTML = satirlar;
        })
        .catch(function () {
            benimTablom.innerHTML = '<tr><td colspan="4" class="text-center yanlis">Skorlar yüklenemedi.</td></tr>';
        });
}
