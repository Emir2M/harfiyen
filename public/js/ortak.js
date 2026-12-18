// Tüm sayfalarda çalışan ortak kod: üst menüyü giriş durumuna göre ayarlar

// Giriş yapan kullanıcının adı tarayıcıda saklanır (giris.js kaydeder)
const girisYapan = localStorage.getItem("kullaniciAdi");

const menuGiris = document.getElementById("menuGiris");
const menuKayit = document.getElementById("menuKayit");

if (girisYapan !== null) {
    // Giriş yapılmışsa: "Giriş Yap" yerine "Çıkış" yaz, "Kayıt Ol" linkini gizle
    menuGiris.innerHTML = "Çıkış (" + girisYapan + ")";
    menuGiris.href = "#";
    menuKayit.style.display = "none";

    menuGiris.addEventListener("click", function () {
        localStorage.removeItem("kullaniciAdi");
        window.location.href = "index.html";
    });
}
