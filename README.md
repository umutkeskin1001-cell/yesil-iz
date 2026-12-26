# Yeşil İz — Okulumuzun Dönüşüm Günlüğü

Okulumuzun aylık geri dönüşüm ve elektrik, su, doğal gaz tasarrufu verilerini görselleştiren farkındalık ve etki panosu.

## Özellikler

- **Etki Panosu:** Son 6 ay, son 12 ay ve tüm zamanlar için toplam geri dönüşüm, önlenen karbon (CO₂e), fatura tasarrufu ve su tasarrufu özeti.
- **Grafikler:** Aylık yığın sütun grafiği, atık dağılımı halka grafiği ve fatura kalemleri için geçen yıl referanslı tüketim eğrileri.
- **Tatlı Karşılıklar:** Kazanımların ağaç, defter, pet şişe, duş, ev enerjisi ve kompost cinsinden karşılıkları.
- **Yönetici Paneli (`/admin`):** Güvenli oturum açma, aylık kayıt ekleme/düzenleme/silme, toplu temizleme ve şifre değiştirme.

## Geliştirme (Yerel Node + SQLite)

```bash
npm install
npm run dev
```

Varsayılan yerel sunucu `http://localhost:3000` adresinde çalışır.

## Cloudflare Pages + D1 ile Yayınlama

1. **D1 Veritabanı oluşturun** ve dönen `database_id` değerini `wrangler.toml` içine yazın:
   ```bash
   npx wrangler d1 create yesil-iz-db
   ```
2. **Tabloları ve örnek verileri yükleyin:**
   ```bash
   npm run cf:migrate:remote
   ```
3. **Yönetici şifresini secret olarak tanımlayın** (ilk girişte yönetici hesabını oluşturur):
   ```bash
   npx wrangler pages secret put ADMIN_PASSWORD
   ```
4. **Derleyip yayınlayın:**
   ```bash
   npm run cf:deploy
   ```
