const oturum = fetch("/api/profil").then(function (yanit) {
    if (!yanit.ok) throw new Error("Oturum okunamadı.");
    return yanit.json();
}).then(function (hesap) {
    if (!hesap) return null;
    const profil = document.getElementById("menuGiris");
    const cikis = document.getElementById("menuKayit");
    profil.textContent = "Profilim";
    profil.href = "profil.html";
    profil.classList.toggle("active", location.pathname.endsWith("/profil.html"));
    cikis.classList.remove("active");
    cikis.textContent = "Çıkış";
    cikis.href = "#";
    cikis.addEventListener("click", async function (olay) {
        olay.preventDefault();
        try {
            const yanit = await fetch("/api/cikis", {
                method: "POST", headers: {"Content-Type": "application/json"}, body: "{}"
            });
            if (!yanit.ok) throw new Error();
            location.replace("index.html");
        } catch {
            alert("Çıkış yapılamadı. Yeniden dene.");
        }
    });
    return hesap;
}).catch(() => null);

window.addEventListener("pageshow", function (olay) {
    if (olay.persisted) location.reload();
});
