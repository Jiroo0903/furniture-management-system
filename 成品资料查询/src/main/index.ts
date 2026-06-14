import { app, BrowserWindow, shell, ipcMain, protocol, net, Menu } from 'electron'
import { autoUpdater } from 'electron-updater'
import { join, extname } from 'path'
import { readdirSync, statSync, existsSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

// 本地开发/家用环境使用本地路径；公司环境切换为共享盘路径
// const DATA_PATH = '\\\\192.168.1.240\\斯米帝文件\\9、成品类产品'
const DATA_PATH = 'D:\\02_AI项目\\04_成品产品资料库\\06_成品产品'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1024, minHeight: 680,
    show: false, title: '成品产品资料查询',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })
  win.on('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url); return { action: 'deny' }
  })
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// -- IPC: read shared folder --
function countFiles(dir: string): number {
  try { return readdirSync(dir).filter(f => statSync(join(dir, f)).isFile()).length } catch { return 0 }
}
function countAll(dir: string): number {
  let n = 0; try {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory() && !e.name.includes('报价')) n += countAll(join(dir, e.name))
      else if (e.isFile()) n++
    }
  } catch { } return n
}

ipcMain.handle('q:categories', () => {
  try { return readdirSync(DATA_PATH, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) } catch { return [] }
})
ipcMain.handle('q:products', (_e, cat: string) => {
  try {
    return readdirSync(join(DATA_PATH, cat), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => {
      const pp = join(DATA_PATH, cat, d.name)
      const dts = readdirSync(pp, { withFileTypes: true }).filter(x => x.isDirectory() && !x.name.includes('报价'))
      let total = 0
      const list = dts.map(dt => { const c = countFiles(join(pp, dt.name)); total += c; return { name: dt.name, count: c } })
      return { name: d.name, documentCount: total, docTypes: list }
    })
  } catch { return [] }
})
ipcMain.handle('q:documents', (_e, cat: string, prod: string) => {
  try {
    const pp = join(DATA_PATH, cat, prod)
    return readdirSync(pp, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.includes('报价')).map(d => {
      const dp = join(pp, d.name)
      const files = readdirSync(dp).filter(f => statSync(join(dp, f)).isFile()).map(f => {
        const fp = join(dp, f); const s = statSync(fp)
        return { name: f, size: s.size, date: s.mtime.toISOString().slice(0, 10), ext: extname(f).toLowerCase() }
      })
      return { docType: d.name, files }
    })
  } catch { return [] }
})
ipcMain.handle('q:search', (_e, q: string) => {
  try {
    if (!q) return []; const query = q.toLowerCase(); const results: any[] = []
    for (const cat of readdirSync(DATA_PATH, { withFileTypes: true }).filter(d => d.isDirectory())) {
      for (const prod of readdirSync(join(DATA_PATH, cat.name), { withFileTypes: true }).filter(d => d.isDirectory())) {
        if (prod.name.toLowerCase().includes(query)) {
          results.push({ category: cat.name, name: prod.name, documentCount: countAll(join(DATA_PATH, cat.name, prod.name)) })
        }
      }
    } return results
  } catch { return [] }
})
ipcMain.handle('q:stats', () => {
  try {
    let cats = 0, prods = 0, docs = 0
    for (const cat of readdirSync(DATA_PATH, { withFileTypes: true }).filter(d => d.isDirectory())) {
      cats++
      for (const prod of readdirSync(join(DATA_PATH, cat.name), { withFileTypes: true }).filter(d => d.isDirectory())) {
        prods++; docs += countAll(join(DATA_PATH, cat.name, prod.name))
      }
    } return { categories: cats, products: prods, documents: docs }
  } catch { return { categories: 0, products: 0, documents: 0 } }
})
ipcMain.handle('q:openFile', (_e, rel: string) => {
  const fp = join(DATA_PATH, rel); if (existsSync(fp)) shell.openPath(fp)
})

// -- Auto Updater --
autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = true
// Fallback URL if not embedded by electron-builder (dev mode)
if (!(autoUpdater as any).currentVersion) {
  autoUpdater.setFeedURL({ provider: 'generic', url: 'http://192.168.1.240:8765/updates' })
}

let updateVersion: string | null = null

ipcMain.handle('update:check', async () => {
  try {
    const result = await autoUpdater.checkForUpdates()
    if (result && result.updateInfo.version !== app.getVersion()) {
      updateVersion = result.updateInfo.version
      return { hasUpdate: true, version: result.updateInfo.version }
    }
    return { hasUpdate: false }
  } catch (e: any) {
    return { hasUpdate: false, error: e.message }
  }
})

ipcMain.handle('update:download', async () => {
  try {
    await autoUpdater.downloadUpdate()
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
})

ipcMain.handle('update:install', () => {
  autoUpdater.quitAndInstall()
})

autoUpdater.on('download-progress', (progress) => {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) win.webContents.send('update:progress', progress.percent)
})

autoUpdater.on('update-downloaded', () => {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) win.webContents.send('update:downloaded')
})

// Local file protocol for product images
protocol.registerSchemesAsPrivileged([{ scheme: 'local-file', privileges: { bypassCSP: true, stream: true, supportFetchAPI: true } }])

app.whenReady().then(async () => {
  protocol.handle('local-file', (request) => {
    const url = request.url.replace('local-file://', '')
    const cleanPath = decodeURIComponent(url).replace(/^\//, '')
    const fullPath = cleanPath.match(/^[A-Za-z]:[\\/]/) ? cleanPath : join(DATA_PATH, cleanPath)
    if (existsSync(fullPath)) return net.fetch('file:///' + fullPath.replace(/\\/g, '/'))
    return new Response('Not found', { status: 404 })
  })
  Menu.setApplicationMenu(null)
  electronApp.setAppUserModelId('com.product-query')
  app.on('browser-window-created', (_, w) => optimizer.watchWindowShortcuts(w))
  createWindow()
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
