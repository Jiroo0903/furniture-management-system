import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Document, DocumentVersion, DocTypeTreeNode, MissingDoc } from '../../preload/index.d'

export const useDocumentStore = defineStore('document', () => {
  const documents = ref<Document[]>([])
  const docTypeTree = ref<DocTypeTreeNode[]>([])
  const loading = ref(false)

  async function fetchDocTypeTree() {
    docTypeTree.value = await window.api.docTypeTree()
  }

  async function fetchDocuments(productId: string, docTypeId?: string) {
    loading.value = true
    try {
      documents.value = await window.api.documentListByProduct(productId, docTypeId)
    } finally {
      loading.value = false
    }
  }

  async function uploadDocument(productId: string, docTypeId: string, filePath: string, note?: string) {
    const doc = await window.api.documentUpload(productId, docTypeId, filePath, note)
    await fetchDocuments(productId)
    return doc
  }

  async function deleteDocument(id: string, productId: string) {
    await window.api.documentDelete(id)
    await fetchDocuments(productId)
  }

  async function getVersions(documentId: string): Promise<DocumentVersion[]> {
    return window.api.documentGetVersions(documentId)
  }

  async function downloadDocument(id: string) {
    await window.api.documentDownload(id)
  }

  async function computeMissingDocs(productId: string): Promise<MissingDoc[]> {
    return window.api.documentComputeMissing(productId)
  }

  function getDocsByType(docTypeId: string): Document[] {
    return documents.value.filter((d) => d.document_type_id === docTypeId)
  }

  return {
    documents,
    docTypeTree,
    loading,
    fetchDocTypeTree,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
    getVersions,
    downloadDocument,
    computeMissingDocs,
    getDocsByType
  }
})
