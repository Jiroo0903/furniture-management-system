import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  categories: () => ipcRenderer.invoke('q:categories'),
  products: (cat: string) => ipcRenderer.invoke('q:products', cat),
  documents: (cat: string, prod: string) => ipcRenderer.invoke('q:documents', cat, prod),
  search: (q: string) => ipcRenderer.invoke('q:search', q),
  stats: () => ipcRenderer.invoke('q:stats'),
  openFile: (path: string) => ipcRenderer.invoke('q:openFile', path),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateProgress: (cb: (pct: number) => void) => { ipcRenderer.on('update:progress', (_e, pct) => cb(pct)) },
  onUpdateDownloaded: (cb: () => void) => { ipcRenderer.on('update:downloaded', () => cb()) }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (e) { console.error(e) }
} else {
  // @ts-ignore
  window.electron = electronAPI; window.api = api
}
