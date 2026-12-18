// SQLite veritabanı bağlantısı ve tabloların oluşturulması

const sqlite3 = require("sqlite3");
const path = require("path");
const sorular = require("./sorular");

// Veritabanı tek bir dosyadır: harfiyen.db (yoksa otomatik oluşur)
const db = new sqlite3.Database(path.join(__dirname, "harfiyen.db"));

// serialize: içindeki komutlar sırayla çalışır
db.serialize(function () {
    // Kullanıcılar tablosu
    db.run(`CREATE TABLE IF NOT EXISTS kullanicilar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kullanici_adi TEXT NOT NULL UNIQUE,
        eposta TEXT NOT NULL,
        sifre TEXT NOT NULL
    )`);

    // Sorular tablosu
    db.run(`CREATE TABLE IF NOT EXISTS sorular (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        harf TEXT NOT NULL,
        ipucu TEXT NOT NULL,
        cevap TEXT NOT NULL
    )`);

    // Skorlar tablosu (her skor bir kullanıcıya aittir)
    db.run(`CREATE TABLE IF NOT EXISTS skorlar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kullanici_id INTEGER NOT NULL,
        dogru INTEGER NOT NULL,
        yanlis INTEGER NOT NULL,
        puan INTEGER NOT NULL,
        tarih TEXT NOT NULL,
        FOREIGN KEY (kullanici_id) REFERENCES kullanicilar(id)
    )`);

    // Tablodaki soru sayısı sorular.js ile aynı değilse (ilk açılış veya
    // yeni soru eklenmesi) tabloyu boşaltıp soruları baştan ekle
    db.get("SELECT COUNT(*) AS adet FROM sorular", function (hata, satir) {
        if (hata) {
            console.log("Soru sayısı okunamadı:", hata.message);
            return;
        }
        if (satir.adet !== sorular.length) {
            // serialize: önce silme, sonra eklemeler sırayla yapılsın
            // BEGIN ve COMMIT: tüm eklemeler tek seferde (hızlı) kaydedilsin
            db.serialize(function () {
                db.run("BEGIN");
                db.run("DELETE FROM sorular");
                for (let i = 0; i < sorular.length; i++) {
                    db.run("INSERT INTO sorular (harf, ipucu, cevap) VALUES (?, ?, ?)",
                        [sorular[i].harf, sorular[i].ipucu, sorular[i].cevap]);
                }
                db.run("COMMIT", function () {
                    console.log(sorular.length + " soru veritabanına eklendi.");
                });
            });
        }
    });
});

module.exports = db;
