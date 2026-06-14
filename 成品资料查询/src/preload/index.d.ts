import { ElectronAPI } from '@electron-toolkit/preload'

interface DocTypeInfo { name: string; count: number }
interface ProductInfo { name: string; documentCount: number; docTypes: DocTypeInfo[] }
interface FileInfo { name: string; size: number; date: string; ext: string }
interface DocGroup { docType: string; files: FileInfo[] }
interface SearchResult { category: string; name: string; documentCount: number }
interface Stats { categories: number; products: number; documents: number }

interface Api {
  categories: () => Promise<string[]>
  products: (cat: string) => Promise<ProductInfo[]>
  documents: (cat: string, prod: string) => Promise<DocGroup[]>
  search: (q: string) => Promise<SearchResult[]>
  stats: () => Promise<Stats>
  openFile: (path: string) => Promise<void>
  checkUpdate: () => Promise<{ hasUpdate: boolean; version?: string; error?: string }>
  downloadUpdate: () => Promise<{ success: boolean; error?: string }>
  installUpdate: () => Promise<void>
  onUpdateProgress: (cb: (pct: number) => void) => void
  onUpdateDownloaded: (cb: () => void) => void
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
