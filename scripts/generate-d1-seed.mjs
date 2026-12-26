import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeedRecords } from '../server/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.resolve(__dirname, '..', 'migrations', '0002_seed_sample.sql');

function sqlStr(value) {
  return `'${String(value ?? '').replace(/'/g, "''")}'`;
}

const records = buildSeedRecords(new Date());
const lines = [
  '-- İlk kurulum için 18 aylık örnek veri (yalnızca boşsa eklenir)',
  ...records.map((r) => {
    const w = r.waste;
    const u = r.utilities;
    const cols = [
      sqlStr(r.month),
      w.paper,
      w.plastic,
      w.metal,
      w.glass,
      w.organic,
      u.electricity.usage,
      u.electricity.reference,
      u.electricity.bill,
      u.electricity.referenceBill,
      u.water.usage,
      u.water.reference,
      u.water.bill,
      u.water.referenceBill,
      u.gas.usage,
      u.gas.reference,
      u.gas.bill,
      u.gas.referenceBill,
      sqlStr(r.note),
      sqlStr(r.createdAt),
      sqlStr(r.updatedAt),
    ].join(', ');
    return `INSERT OR IGNORE INTO monthly_records (month, paper_kg, plastic_kg, metal_kg, glass_kg, organic_kg, elec_usage, elec_reference, elec_bill, elec_ref_bill, water_usage, water_reference, water_bill, water_ref_bill, gas_usage, gas_reference, gas_bill, gas_ref_bill, note, created_at, updated_at) VALUES (${cols});`;
  }),
  `INSERT OR IGNORE INTO app_meta (key, value) VALUES ('seeded', '1');`,
];

fs.writeFileSync(outFile, `${lines.join('\n')}\n`, 'utf8');
console.log(`Oluşturuldu: ${outFile} (${records.length} aylık örnek veri)`);
