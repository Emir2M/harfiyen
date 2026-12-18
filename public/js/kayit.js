// Kayıt formunun hata kontrolleri ve sunucuya gönderilmesi

const kayitButonu = document.getElementById("kayitButonu");
const kayitMesaji = document.getElementById("kayitMesaji");

// Mesajı ekrana yazan yardımcı fonksiyon
// tur: "dogru" veya "yanlis" (style.css içindeki renk class'ları)
function mesajGoster(yazi, tur) {
    kayitMesaji.innerHTML = yazi;
    kayitMesaji.className = "text-center mt-3 mb-0 " + tur;
}

kayitButonu.addEventListener("click", function () {
    // Formdaki değerleri al
    const kullaniciAdi = document.getElementById("kullaniciAdi").value.trim();
    const eposta = document.getElementById("eposta").value.trim();
    const sifre = document.getElementById("sifre").value;
    const sifreTekrar = document.getElementById("sifreTekrar").value;

    // 1. kontrol: boş alan var mı?
    if (kullaniciAdi === "" || eposta === "" || sifre === "" || sifreTekrar === "") {
        mesajGoster("Lütfen tüm alanları doldur.", "yanlis");
        return;
    }

    // 2. kontrol: kullanıcı adı uzunluğu
    if (kullaniciAdi.length < 3) {
        mesajGoster("Kullanıcı adı en az 3 karakter olmalı.", "yanlis");
        return;
    }

    // Kullanıcı adında sadece harf, rakam ve _ olabilir (boşluk ve özel işaret olmaz)
    if (!/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+$/.test(kullaniciAdi)) {
        mesajGoster("Kullanıcı adında sadece harf, rakam ve _ olabilir.", "yanlis");
        return;
    }

    // 3. kontrol: e-posta içinde @ ve nokta var mı?
    if (eposta.indexOf("@") === -1 || eposta.indexOf(".") === -1) {
        mesajGoster("Geçerli bir e-posta adresi yaz.", "yanlis");
        return;
    }

    // 4. kontrol: şifre uzunluğu
    if (sifre.length < 6) {
        mesajGoster("Şifre en az 6 karakter olmalı.", "yanlis");
        return;
    }

    // 5. kontrol: iki şifre aynı mı?
    if (sifre !== sifreTekrar) {
        mesajGoster("Şifreler birbiriyle aynı değil.", "yanlis");
        return;
    }

    // Kontroller geçti: bilgileri sunucuya gönder
    fetch("/api/kayit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullaniciAdi: kullaniciAdi, eposta: eposta, sifre: sifre })
    })
        .then(function (yanit) {
            // Sunucunun cevabını ve başarılı olup olmadığını birlikte al
            return yanit.json().then(function (veri) {
                return { basarili: yanit.ok, veri: veri };
            });
        })
        .then(function (sonuc) {
            if (sonuc.basarili) {
                mesajGoster("Kayıt başarılı! Giriş sayfasına yönlendiriliyorsun...", "dogru");
                // 1,5 saniye sonra giriş sayfasına git
                setTimeout(function () {
                    window.location.href = "giris.html";
                }, 1500);
            } else {
                // Örnek: "Bu kullanıcı adı zaten alınmış."
                mesajGoster(sonuc.veri.mesaj, "yanlis");
            }
        })
        .catch(function () {
            mesajGoster("Sunucuya ulaşılamadı. Lütfen tekrar dene.", "yanlis");
        });
});
