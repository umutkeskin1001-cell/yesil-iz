import { resetEverything } from './seed.js';
import { closeDatabase, dbPath } from './db.js';

const { admin, count } = resetEverything();
console.log(`Veritabanı sıfırlandı: ${dbPath}`);
console.log(`Yönetici: ${admin?.username ?? 'admin'} · Örnek veri: ${count} ay`);

if (!process.env.ADMIN_PASSWORD) {
  console.log('Varsayılan şifre: yesiliz2026');
}
closeDatabase();
