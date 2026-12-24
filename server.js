// Harfiyen - sunucu dosyası (Node.js + Express)
// Çalıştırmak için: npm start   ->   http://localhost:3000

const express = require("express");
const path = require("path");
const crypto = require("crypto");
const db = require("./veritabani");

const app = express();
const PORT = process.env.PORT || 3000;

// Tarayıcıdan gelen JSON verisini okuyabilmek için
app.use(express.json());
// public klasöründeki HTML, CSS ve JS dosyalarını yayınla
app.use(express.static(path.join(__dirname, "public")));

// Oyundaki harflerin sırası
const ALFABE = ["A", "B", "C", "Ç", "D", "E", "F", "G", "H", "I", "İ", "J", "K", "L",
    "M", "N", "O", "Ö", "P", "R", "S", "Ş", "T", "U", "Ü", "V", "Y", "Z"];

const oturumlar = new Map();
const sure = 24 * 60 * 60 * 1000;
const scrypt = require("util").promisify(crypto.scrypt);

async function sifreOzeti(sifre, tuz = crypto.randomBytes(16).toString("hex")) {
    const ozet = await scrypt(sifre, tuz, 64);
    return tuz + ":" + ozet.toString("hex");
}

async function sifreDogru(sifre, kayit) {
    // Eski hesaplar ilk şifre değişikliğine kadar giriş yapabilir.
    const ozet = kayit.includes(":")
        ? await sifreOzeti(sifre, kayit.split(":")[0])
        : crypto.createHash("sha256").update(sifre).digest("hex");
    return ozet.length === kayit.length && crypto.timingSafeEqual(Buffer.from(ozet), Buffer.from(kayit));
}

function oturumAc(cevap, hesap) {
    const anahtar = crypto.randomBytes(32).toString("hex");
    oturumlar.set(anahtar, { id: hesap.id, bitis: Date.now() + sure });
    cevap.cookie("oturum", anahtar, {
        httpOnly: true, sameSite: "lax", secure: !!process.env.RENDER, maxAge: sure
    });
}

setInterval(function () {
    for (const [anahtar, oturum] of oturumlar) {
        if (oturum.bitis <= Date.now()) oturumlar.delete(anahtar);
    }
}, 600000).unref();

app.use("/api", function (istek, cevap, devam) {
    cevap.set("Cache-Control", "no-store");
    const eslesme = (istek.headers.cookie || "").match(/(?:^|; *)oturum=([a-f0-9]{64})(?:;|$)/);
    istek.anahtar = eslesme && eslesme[1];
    const oturum = oturumlar.get(istek.anahtar);
    if (oturum && oturum.bitis > Date.now()) istek.kullaniciId = oturum.id;
    if (istek.method === "POST" && !istek.is("application/json")) {
        return cevap.status(415).json({ mesaj: "JSON bekleniyor." });
    }
    devam();
});

function girisGerekli(istek, cevap, devam) {
    if (!istek.kullaniciId) {
        return cevap.status(401).json({ mesaj: "Lütfen tekrar giriş yap." });
    }
    devam();
}

function hataGoster(cevap) {
    cevap.status(500).json({ mesaj: "İşlem tamamlanamadı." });
}

// ---------- KAYIT OL ----------
app.post("/api/kayit", function (istek, cevap) {
    const kullaniciAdi = String(istek.body.kullaniciAdi || "").trim();
    const eposta = String(istek.body.eposta || "").trim();
    const sifre = String(istek.body.sifre || "");

    // Hata kontrolleri (tarayıcıdaki kontrollerin aynısı sunucuda da yapılır)
    if (kullaniciAdi.length < 3) {
        return cevap.status(400).json({ mesaj: "Kullanıcı adı en az 3 karakter olmalı." });
    }
    // Kullanıcı adı sayfalarda ekrana yazıldığı için sadece harf, rakam ve _ kabul edilir
    if (!/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+$/.test(kullaniciAdi)) {
        return cevap.status(400).json({ mesaj: "Kullanıcı adında sadece harf, rakam ve _ olabilir." });
    }
    if (eposta.indexOf("@") === -1 || eposta.indexOf(".") === -1) {
        return cevap.status(400).json({ mesaj: "Geçerli bir e-posta adresi yaz." });
    }
    if (sifre.length < 6) {
        return cevap.status(400).json({ mesaj: "Şifre en az 6 karakter olmalı." });
    }

    // Bu kullanıcı adı daha önce alınmış mı?
    db.get("SELECT id FROM kullanicilar WHERE kullanici_adi = ?", [kullaniciAdi], async function (hata, satir) {
        if (hata) {
            return cevap.status(500).json({ mesaj: "Veritabanı hatası." });
        }
        if (satir) {
            return cevap.status(400).json({ mesaj: "Bu kullanıcı adı zaten alınmış." });
        }

        const ozet = await sifreOzeti(sifre).catch(() => null);
        if (!ozet) return hataGoster(cevap);
        db.run("INSERT INTO kullanicilar (kullanici_adi, eposta, sifre) VALUES (?, ?, ?)",
            [kullaniciAdi, eposta, ozet],
            function (hata) {
                if (hata) {
                    return cevap.status(500).json({ mesaj: "Kayıt yapılamadı." });
                }
                cevap.json({ mesaj: "Kayıt başarılı." });
            });
    });
});

// ---------- GİRİŞ YAP ----------
app.post("/api/giris", function (istek, cevap) {
    const kullaniciAdi = String(istek.body.kullaniciAdi || "").trim();
    const sifre = String(istek.body.sifre || "");

    if (kullaniciAdi === "" || sifre === "") {
        return cevap.status(400).json({ mesaj: "Kullanıcı adı ve şifre boş bırakılamaz." });
    }

    db.get("SELECT id, kullanici_adi, sifre FROM kullanicilar WHERE kullanici_adi = ?",
        [kullaniciAdi], async function (hata, hesap) {
            if (hata) return hataGoster(cevap);
            if (!hesap || !await sifreDogru(sifre, hesap.sifre).catch(() => false)) {
                return cevap.status(401).json({ mesaj: "Kullanıcı adı veya şifre yanlış." });
            }
            oturumlar.delete(istek.anahtar);
            oturumAc(cevap, hesap);
            cevap.json({ mesaj: "Giriş başarılı.", kullaniciAdi: hesap.kullanici_adi });
        });
});

app.post("/api/cikis", function (istek, cevap) {
    oturumlar.delete(istek.anahtar);
    cevap.clearCookie("oturum").json({ mesaj: "Çıkış yapıldı." });
});

app.get("/api/profil", function (istek, cevap) {
    if (!istek.kullaniciId) return cevap.json(null);
    db.get("SELECT kullanici_adi, eposta FROM kullanicilar WHERE id = ?", [istek.kullaniciId], function (hata, hesap) {
        if (hata) return hataGoster(cevap);
        cevap.json(hesap || null);
    });
});

function sifreKontrol(istek, cevap, devam) {
    db.get("SELECT id, sifre FROM kullanicilar WHERE id = ?", [istek.kullaniciId], async function (hata, hesap) {
        if (hata) return hataGoster(cevap);
        const sifre = String(istek.body.mevcutSifre || "");
        if (!hesap || !await sifreDogru(sifre, hesap.sifre).catch(() => false)) {
            return cevap.status(403).json({ mesaj: "Mevcut şifre yanlış." });
        }
        if (!oturumlar.has(istek.anahtar)) return cevap.status(401).json({mesaj:"Tekrar giriş yap."});
        istek.hesap = hesap;
        devam();
    });
}

app.post("/api/sifre-degistir", girisGerekli, sifreKontrol, async function (istek, cevap) {
    const yeni = istek.body.yeniSifre;
    if (typeof yeni !== "string" || yeni.trim().length < 6 || yeni !== istek.body.tekrar) {
        return cevap.status(400).json({ mesaj: "Yeni şifre en az 6 karakter olmalı ve tekrarıyla eşleşmeli." });
    }
    if (yeni === istek.body.mevcutSifre) {
        return cevap.status(400).json({ mesaj: "Yeni şifre eskisinden farklı olmalı." });
    }
    const ozet = await sifreOzeti(yeni).catch(() => null);
    if (!ozet) return hataGoster(cevap);
    db.run("UPDATE kullanicilar SET sifre = ? WHERE id = ? AND sifre = ?",
        [ozet, istek.kullaniciId, istek.hesap.sifre], function (hata) {
            if (hata) return hataGoster(cevap);
            if (!this.changes) return cevap.status(409).json({ mesaj: "Tekrar giriş yap." });
            for (const [anahtar, oturum] of oturumlar) {
                if (oturum.id === istek.kullaniciId) oturumlar.delete(anahtar);
            }
            oturumAc(cevap, istek.hesap);
            cevap.json({ mesaj: "Şifren değiştirildi." });
        });
});

app.post("/api/skorlari-sil", girisGerekli, sifreKontrol, function (istek, cevap) {
    if (istek.body.onay !== true) return cevap.status(400).json({ mesaj: "Silme onayı gerekli." });
    db.run("DELETE FROM skorlar WHERE kullanici_id = ?", [istek.kullaniciId], function (hata) {
        if (hata) return hataGoster(cevap);
        cevap.json({ mesaj: this.changes ? "Skor geçmişin silindi." : "Silinecek skorun yok." });
    });
});

// ---------- OYUN SORULARI ----------
// Her harf için veritabanından rastgele bir soru seçip alfabe sırasıyla gönderir
app.get("/api/sorular", function (istek, cevap) {
    db.all("SELECT harf, ipucu, cevap FROM sorular ORDER BY RANDOM()", function (hata, satirlar) {
        if (hata) {
            return cevap.status(500).json({ mesaj: "Sorular okunamadı." });
        }

        const secilenler = [];
        for (let i = 0; i < ALFABE.length; i++) {
            // Karışık gelen satırlarda bu harfe ait ilk soruyu bul
            for (let j = 0; j < satirlar.length; j++) {
                if (satirlar[j].harf === ALFABE[i]) {
                    secilenler.push(satirlar[j]);
                    break;
                }
            }
        }
        cevap.json(secilenler);
    });
});

// ---------- SKOR KAYDET ----------
app.post("/api/skor", girisGerekli, function (istek, cevap) {
    const dogru = Number(istek.body.dogru);
    const yanlis = Number(istek.body.yanlis);

    // Sayılar geçerli mi? (tam sayı, eksi değil, toplamı harf sayısını geçmiyor)
    if (!Number.isInteger(dogru) || !Number.isInteger(yanlis) ||
        dogru < 0 || yanlis < 0 || dogru + yanlis > ALFABE.length) {
        return cevap.status(400).json({ mesaj: "Skor bilgisi geçersiz." });
    }

    const puan = dogru * 10;
    const tarih = new Date().toLocaleDateString("tr-TR");

    db.run("INSERT INTO skorlar (kullanici_id, dogru, yanlis, puan, tarih) VALUES (?, ?, ?, ?, ?)",
        [istek.kullaniciId, dogru, yanlis, puan, tarih],
        function (hata) {
            if (hata) {
                return cevap.status(500).json({ mesaj: "Skor kaydedilemedi." });
            }
            cevap.json({ mesaj: "Skor kaydedildi.", puan: puan });
        });

});

// ---------- SKOR TABLOSU (en iyi 10 oyuncu) ----------
// Her oyuncu tabloda bir kez yer alır: GROUP BY oyuncuya göre gruplar,
// MAX(puan) o oyuncunun en yüksek puanlı oyununu seçer
app.get("/api/skorlar", function (istek, cevap) {
    db.all(`SELECT kullanicilar.kullanici_adi, MAX(skorlar.puan) AS puan,
                   skorlar.dogru, skorlar.yanlis, skorlar.tarih
            FROM skorlar
            JOIN kullanicilar ON kullanicilar.id = skorlar.kullanici_id
            GROUP BY kullanicilar.id
            ORDER BY puan DESC, skorlar.id ASC
            LIMIT 10`,
        function (hata, satirlar) {
            if (hata) {
                return cevap.status(500).json({ mesaj: "Skorlar okunamadı." });
            }
            cevap.json(satirlar);
        });
});

// ---------- BİR KULLANICININ KENDİ SKORLARI ----------
app.get("/api/skorlarim", girisGerekli, function (istek, cevap) {
    db.all("SELECT puan, dogru, yanlis, tarih FROM skorlar WHERE kullanici_id = ? ORDER BY id DESC LIMIT 10",
        [istek.kullaniciId],
        function (hata, satirlar) {
            if (hata) {
                return cevap.status(500).json({ mesaj: "Skorlar okunamadı." });
            }
            cevap.json(satirlar);
        });
});

// Sunucuyu başlat
app.listen(PORT, function () {
    console.log("Harfiyen çalışıyor: http://localhost:" + PORT);
});
