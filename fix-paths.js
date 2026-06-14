// Fix file paths in database after folder restructure
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.APPDATA + '\\product-doc-manager\\data\\product_docs.db';
const backupPath = dbPath + '.backup';

(async () => {
  const SQL = await initSqlJs();
  const buf = fs.readFileSync(dbPath);
  const db = new SQL.Database(buf);

  // Path mappings: old flat path -> new nested path
  // 08_包装方案 sub-items
  const packagingMoves = {
    '01_分包方案': '08_包装方案\\01_分包方案',
    '02_包材清单（泡沫、护角、纸箱）': '08_包装方案\\02_包材清单（泡沫、护角、纸箱）',
    '03_箱唛资料': '08_包装方案\\03_箱唛资料',
    '04_纸箱排版方案': '08_包装方案\\04_纸箱排版方案'
  };

  // 10_生产数据 sub-items
  const productionMoves = {
    '01_BOM表': '10_生产数据\\01_BOM表',
    '02_加工数据': '10_生产数据\\02_加工数据',
    '03_筑木模型': '10_生产数据\\03_筑木模型'
  };

  // sql.js: exec() returns [{columns, values}]
  const results = db.exec('SELECT id, file_name, file_path FROM documents');
  const allDocs = results.length > 0 ? results[0].values : [];
  const cols = results.length > 0 ? results[0].columns : [];
  const idIdx = cols.indexOf('id');
  const nameIdx = cols.indexOf('file_name');
  const pathIdx = cols.indexOf('file_path');

  console.log('总文档数:', allDocs.length);

  let fixed = 0;
  for (const row of allDocs) {
    const id = row[idIdx];
    const fname = row[nameIdx];
    let newPath = row[pathIdx];
    let changed = false;

    // Check packaging sub-items
    for (const [oldName, newName] of Object.entries(packagingMoves)) {
      if (newPath && newPath.includes('\\' + oldName + '\\')) {
        newPath = newPath.replace('\\' + oldName + '\\', '\\' + newName + '\\');
        changed = true;
        break;
      }
    }

    // Check production sub-items
    if (!changed) {
      for (const [oldName, newName] of Object.entries(productionMoves)) {
        if (newPath && newPath.includes('\\' + oldName + '\\')) {
          newPath = newPath.replace('\\' + oldName + '\\', '\\' + newName + '\\');
          changed = true;
          break;
        }
      }
    }

    if (changed) {
      console.log('修复:', fname, '->', newPath);
      db.run('UPDATE documents SET file_path = ? WHERE id = ?', [newPath, id]);
      fixed++;
    }
  }

  // Backup original, save fixed
  fs.copyFileSync(dbPath, backupPath);
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  db.close();

  console.log('');
  console.log('修复: ' + fixed + ' 条');
  console.log('备份: ' + backupPath);
})();
