oturum.then(function (hesap) {
    if (!hesap) return location.replace("giris.html");
    document.getElementById("bilgi").textContent = hesap.kullanici_adi + " · " + hesap.eposta;
    document.getElementById("islemler").hidden = false;
});

async function gonder(form, adres, veri) {
    const mesaj = form.querySelector("[role=status]");
    const buton = form.querySelector("button");
    buton.disabled = true;
    mesaj.textContent = "";
    try {
        const yanit = await fetch(adres, {
            method: "POST", headers: {"Content-Type": "application/json"},
            body: JSON.stringify(veri)
        });
        const sonuc = await yanit.json();
        mesaj.textContent = sonuc.mesaj;
        mesaj.className = yanit.ok ? "mt-2 dogru" : "mt-2 yanlis";
        if (yanit.ok) form.reset();
        if (yanit.status === 401) location.replace("giris.html");
    } catch {
        mesaj.textContent = "Sunucuya ulaşılamadı.";
    } finally {
        buton.disabled = false;
    }
}

document.getElementById("sifreFormu").addEventListener("submit", function (olay) {
    olay.preventDefault();
    gonder(this, "/api/sifre-degistir", {
        mevcutSifre: document.getElementById("mevcut").value,
        yeniSifre: document.getElementById("yeni").value,
        tekrar: document.getElementById("tekrar").value
    });
});

document.getElementById("silmeFormu").addEventListener("submit", function (olay) {
    olay.preventDefault();
    if (!confirm("Tüm skorların kalıcı olarak silinsin mi?")) return;
    gonder(this, "/api/skorlari-sil", {
        mevcutSifre: document.getElementById("silmeSifresi").value,
        onay: true
    });
});
