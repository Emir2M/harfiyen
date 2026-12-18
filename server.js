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

// Şifreyi veritabanına açık halde yazmamak için özetini (hash) alır
function sifreOzeti(sifre) {
    return crypto.createHash("sha256").update(sifre).digest("hex");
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
    db.get("SELECT id FROM kullanicilar WHERE kullanici_adi = ?", [kullaniciAdi], function (hata, satir) {
        if (hata) {
            return cevap.status(500).json({ mesaj: "Veritabanı hatası." });
        }
        if (satir) {
            return cevap.status(400).json({ mesaj: "Bu kullanıcı adı zaten alınmış." });
        }

        db.run("INSERT INTO kullanicilar (kullanici_adi, eposta, sifre) VALUES (?, ?, ?)",
            [kullaniciAdi, eposta, sifreOzeti(sifre)],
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

    db.get("SELECT kullanici_adi FROM kullanicilar WHERE kullanici_adi = ? AND sifre = ?",
        [kullaniciAdi, sifreOzeti(sifre)],
        function (hata, satir) {
            if (hata) {
                return cevap.status(500).json({ mesaj: "Veritabanı hatası." });
            }
            if (!satir) {
                return cevap.status(401).json({ mesaj: "Kullanıcı adı veya şifre yanlış." });
            }
            cevap.json({ mesaj: "Giriş başarılı.", kullaniciAdi: satir.kullanici_adi });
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
app.post("/api/skor", function (istek, cevap) {
    const kullaniciAdi = String(istek.body.kullaniciAdi || "").trim();
    const dogru = Number(istek.body.dogru);
    const yanlis = Number(istek.body.yanlis);

    // Sayılar geçerli mi? (tam sayı, eksi değil, toplamı harf sayısını geçmiyor)
    if (!Number.isInteger(dogru) || !Number.isInteger(yanlis) ||
        dogru < 0 || yanlis < 0 || dogru + yanlis > ALFABE.length) {
        return cevap.status(400).json({ mesaj: "Skor bilgisi geçersiz." });
    }

    db.get("SELECT id FROM kullanicilar WHERE kullanici_adi = ?", [kullaniciAdi], function (hata, satir) {
        if (hata) {
            return cevap.status(500).json({ mesaj: "Veritabanı hatası." });
        }
        if (!satir) {
            return cevap.status(401).json({ mesaj: "Skor kaydetmek için giriş yapmalısın." });
        }

        const puan = dogru * 10;
        const tarih = new Date().toLocaleDateString("tr-TR");

        db.run("INSERT INTO skorlar (kullanici_id, dogru, yanlis, puan, tarih) VALUES (?, ?, ?, ?, ?)",
            [satir.id, dogru, yanlis, puan, tarih],
            function (hata) {
                if (hata) {
                    return cevap.status(500).json({ mesaj: "Skor kaydedilemedi." });
                }
                cevap.json({ mesaj: "Skor kaydedildi.", puan: puan });
            });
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
app.get("/api/skorlarim", function (istek, cevap) {
    const kullaniciAdi = String(istek.query.kullaniciAdi || "").trim();

    db.all(`SELECT skorlar.puan, skorlar.dogru, skorlar.yanlis, skorlar.tarih
            FROM skorlar
            JOIN kullanicilar ON kullanicilar.id = skorlar.kullanici_id
            WHERE kullanicilar.kullanici_adi = ?
            ORDER BY skorlar.id DESC
            LIMIT 10`,
        [kullaniciAdi],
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
