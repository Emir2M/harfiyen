// Giriş formunun hata kontrolleri ve sunucuya gönderilmesi

const girisButonu = document.getElementById("girisButonu");
const girisMesaji = document.getElementById("girisMesaji");

// Mesajı ekrana yazan yardımcı fonksiyon
function mesajGoster(yazi, tur) {
    girisMesaji.innerHTML = yazi;
    girisMesaji.className = "text-center mt-3 mb-0 " + tur;
}

girisButonu.addEventListener("click", function () {
    const kullaniciAdi = document.getElementById("kullaniciAdi").value.trim();
    const sifre = document.getElementById("sifre").value;

    // Kontrol: boş alan var mı?
    if (kullaniciAdi === "" || sifre === "") {
        mesajGoster("Kullanıcı adı ve şifre boş bırakılamaz.", "yanlis");
        return;
    }

    // Bilgileri sunucuya gönder; doğruluğunu sunucu veritabanından kontrol eder
    fetch("/api/giris", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullaniciAdi: kullaniciAdi, sifre: sifre })
    })
        .then(function (yanit) {
            return yanit.json().then(function (veri) {
                return { basarili: yanit.ok, veri: veri };
            });
        })
        .then(function (sonuc) {
            if (sonuc.basarili) {
                // Giriş yapan kullanıcıyı tarayıcıda sakla (diğer sayfalar buradan okur)
                localStorage.setItem("kullaniciAdi", sonuc.veri.kullaniciAdi);
                mesajGoster("Giriş başarılı! Oyuna yönlendiriliyorsun...", "dogru");
                setTimeout(function () {
                    window.location.href = "oyun.html";
                }, 1000);
            } else {
                // Örnek: "Kullanıcı adı veya şifre yanlış."
                mesajGoster(sonuc.veri.mesaj, "yanlis");
            }
        })
        .catch(function () {
            mesajGoster("Sunucuya ulaşılamadı. Lütfen tekrar dene.", "yanlis");
        });
});
