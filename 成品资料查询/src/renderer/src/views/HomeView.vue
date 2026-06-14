<template>
  <div>
    <h2 class="page-title">首页概览</h2>
    <el-row :gutter="20" class="mb-16">
      <el-col :span="8" v-for="s in statCards" :key="s.label">
        <el-card shadow="hover"><div class="stat">
          <div class="stat-icon" :style="{ background: s.bg }"><el-icon :size="26" :color="s.color"><component :is="s.icon" /></el-icon></div>
          <div><div class="stat-val">{{ s.value }}</div><div class="stat-lbl">{{ s.label }}</div></div>
        </div></el-card>
      </el-col>
    </el-row>
    <el-card shadow="never">
      <template #header>数据来源</template>
      <p style="color:#6B6570;font-size:13px">📂 \\192.168.1.240\斯米帝文件\9、成品类产品</p>
      <p style="color:#A99AA3;font-size:12px;margin-top:6px">本程序为只读查询，不可修改或删除文件</p>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, shallowRef } from 'vue'

const stats = ref({ categories: 0, products: 0, documents: 0 })
const statCards = shallowRef<any[]>([])

onMounted(async () => {
  try { stats.value = await window.api.stats() } catch { }
  statCards.value = [
    { label: '产品分类', value: stats.value.categories, icon: 'Collection', bg: '#ECF5FF', color: '#409EFF' },
    { label: '产品总数', value: stats.value.products, icon: 'Goods', bg: '#F0F9EB', color: '#67C23A' },
    { label: '文档总数', value: stats.value.documents, icon: 'Document', bg: '#FDF6EC', color: '#E6A23C' }
  ]
})
</script>

<style lang="scss" scoped>
.page-title { font-size: 20px; font-weight: 600; margin-bottom: 20px; }
.stat { display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 52px; height: 52px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-val { font-size: 26px; font-weight: 700; color: #0C070D; }
.stat-lbl { font-size: 13px; color: #909399; }
</style>
