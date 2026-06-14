// ============================================
// 成品产品资料查询 — 更新服务器
// 在文件服务器上运行: node update-server.js
// 访问地址: http://192.168.1.240:8765
// ============================================
const express = require('express');
const path = require('path');
const fs = require('fs');

const PORT = 8765;
const UPDATE_DIR = path.join(__dirname, 'updates');

// Auto-create updates directory
if (!fs.existsSync(UPDATE_DIR)) {
  fs.mkdirSync(UPDATE_DIR, { recursive: true });
  console.log('创建更新目录:', UPDATE_DIR);
}

const app = express();
app.use(express.static(UPDATE_DIR));
app.use('/updates', express.static(UPDATE_DIR));

app.listen(PORT, () => {
  console.log('');
  console.log('═══════════════════════════════════════');
  console.log('  成品产品资料查询 — 更新服务器');
  console.log('  地址: http://192.168.1.240:' + PORT);
  console.log('  更新目录:', UPDATE_DIR);
  console.log('═══════════════════════════════════════');
  console.log('');
  console.log('发布新版本: 将 .exe 和 latest.yml 放入更新目录');
  console.log('更新目录应有:');
  console.log('  - latest.yml');
  console.log('  - 产品资料查询 Setup x.x.x.exe');
  console.log('');
});
