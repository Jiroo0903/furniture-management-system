<template>
  <div class="settings-view">
    <el-card shadow="never" class="settings-card">
      <template #header>
        <span>数据存储</span>
      </template>
      <el-form label-width="140px">
        <el-form-item label="数据存储路径">
          <div class="path-input-row">
            <el-input v-model="storagePath" readonly style="flex: 1;" />
            <el-button @click="selectStoragePath">选择文件夹</el-button>
          </div>
          <div class="form-tip">
            所有产品文档将存储在此目录下。修改路径不会移动已有文件。
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="settings-card mt-16">
      <template #header>
        <span>数据导入</span>
      </template>
      <el-form label-width="140px">
        <el-form-item label="导入源目录">
          <div class="path-input-row">
            <el-input v-model="importSourcePath" placeholder="选择 06_成品产品 目录" style="flex: 1;" />
            <el-button @click="selectImportSource">选择目录</el-button>
            <el-button type="primary" :loading="importing" :disabled="!importSourcePath" @click="startImport">
              开始导入
            </el-button>
          </div>
          <div class="form-tip">
            将目录中的产品数据导入到数据库。已存在的产品编码将被跳过。
          </div>
        </el-form-item>
        <el-form-item v-if="importResult" label="导入结果">
          <div class="import-result">
            <div class="result-item" v-if="importResult.categoriesCreated">
              <el-tag type="success" size="small">系列</el-tag> 新建 {{ importResult.categoriesCreated }} 个
            </div>
            <div class="result-item" v-if="importResult.seriesCreated">
              <el-tag type="success" size="small">系列</el-tag> 新建 {{ importResult.seriesCreated }} 个
            </div>
            <div class="result-item" v-if="importResult.productsCreated">
              <el-tag type="success" size="small">产品</el-tag> 导入 {{ importResult.productsCreated }} 个
            </div>
            <div class="result-item" v-if="importResult.productsSkipped">
              <el-tag type="warning" size="small">跳过</el-tag> {{ importResult.productsSkipped }} 个（编码重复）
            </div>
            <div class="result-item" v-if="importResult.documentsImported">
              <el-tag type="success" size="small">文档</el-tag> 导入 {{ importResult.documentsImported }} 份
            </div>
            <div v-if="importResult.errors.length > 0" class="import-errors mt-8">
              <el-collapse>
                <el-collapse-item :title="`${importResult.errors.length} 条警告/错误`">
                  <ul class="error-list">
                    <li v-for="(e, i) in importResult.errors" :key="i">{{ e }}</li>
                  </ul>
                </el-collapse-item>
              </el-collapse>
            </div>
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="settings-card mt-16">
      <template #header>
        <span>外观设置</span>
      </template>
      <el-form label-width="140px">
        <el-form-item label="侧边栏默认折叠">
          <el-switch v-model="sidebarCollapsed" @change="saveSidebarSetting" />
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="settings-card mt-16">
      <template #header>
        <span>关于</span>
      </template>
      <div class="about-info">
        <div class="about-item">
          <span class="about-label">应用名称：</span>
          <span>斯米帝成品家具管理系统</span>
        </div>
        <div class="about-item">
          <span class="about-label">版本：</span>
          <span>v1.0.0</span>
        </div>
        <div class="about-item">
          <span class="about-label">技术栈：</span>
          <span>Electron + Vue 3 + Element Plus + SQLite</span>
        </div>
        <div class="about-item">
          <span class="about-label">数据库路径：</span>
          <span class="text-ellipsis">{{ dbPath }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { ImportResult } from '../../preload/index.d'

const storagePath = ref('')
const sidebarCollapsed = ref(false)
const dbPath = ref('')
const importSourcePath = ref('')
const importing = ref(false)
const importResult = ref<ImportResult | null>(null)

async function selectStoragePath() {
  const path = await window.api.fsSelectDirectory()
  if (path) {
    storagePath.value = path
    await window.api.settingsSet('storage_path', path)
    ElMessage.success('存储路径已更新')
  }
}

async function saveSidebarSetting() {
  await window.api.settingsSet('sidebar_collapsed', sidebarCollapsed.value ? '1' : '0')
}

async function selectImportSource() {
  const path = await window.api.fsSelectDirectory()
  if (path) {
    importSourcePath.value = path
  }
}

async function startImport() {
  if (!importSourcePath.value) return
  try {
    await ElMessageBox.confirm(
      '将从选定目录导入产品资料，已存在的产品编码将被跳过。确认开始导入？',
      '确认导入',
      { confirmButtonText: '开始导入', cancelButtonText: '取消', type: 'info' }
    )
  } catch { return }

  importing.value = true
  importResult.value = null
  try {
    const result = await window.api.importFromFolder(importSourcePath.value)
    importResult.value = result
    if (result.errors.length > 0) {
      ElMessage.warning(`导入完成，但有 ${result.errors.length} 条警告`)
    } else {
      ElMessage.success(`成功导入 ${result.productsCreated} 个产品，${result.documentsImported} 份文档`)
    }
  } catch (err) {
    ElMessage.error(`导入失败: ${(err as Error).message}`)
  } finally {
    importing.value = false
  }
}

onMounted(async () => {
  const settings = await window.api.settingsGetAll()
  storagePath.value = settings['storage_path'] || '默认路径（用户目录）'
  sidebarCollapsed.value = settings['sidebar_collapsed'] === '1'
})
</script>

<style lang="scss" scoped>
.settings-card {
  max-width: 720px;
}

.path-input-row {
  display: flex;
  gap: var(--space-sm);
  width: 100%;
}

.form-tip {
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  margin-top: var(--space-sm);
}

.about-info {
  .about-item {
    padding: var(--space-sm) 0;
    font-size: var(--font-size-body);

    .about-label {
      color: var(--color-text-tertiary);
      width: 120px;
      display: inline-block;
    }
  }
}

.import-result {
  .result-item {
    margin-bottom: var(--space-sm);
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    font-size: var(--font-size-caption);
  }
  .import-errors {
    font-size: var(--font-size-caption);
    .error-list {
      list-style: disc;
      padding-left: var(--space-md);
      max-height: 200px;
      overflow-y: auto;
      li {
        margin-bottom: var(--space-xs);
        color: var(--color-text-tertiary);
      }
    }
  }
}
</style>
