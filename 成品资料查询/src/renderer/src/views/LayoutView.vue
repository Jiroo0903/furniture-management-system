<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '64px' : '220px'" class="sidebar">
      <el-menu :default-active="activeMenu" :collapse="collapsed" :collapse-transition="false" router class="side-menu" style="flex:1">
        <el-menu-item index="/home"><el-icon><Goods /></el-icon><span>产品列表</span></el-menu-item>
      </el-menu>
      <div class="side-bottom">
        <div class="side-bottom-item" @click="settingsVisible = true">
          <el-icon :size="18"><Setting /></el-icon>
          <span v-show="!collapsed">设置</span>
        </div>
      </div>
    </el-aside>
    <el-container class="main-area">
      <el-header class="topbar">
        <div class="top-left">
          <el-button :icon="collapsed ? Expand : Fold" text @click="collapsed = !collapsed" />
        </div>
        <div class="top-right"></div>
      </el-header>
      <el-main class="content"><router-view /></el-main>
    </el-container>

    <!-- Settings Dialog -->
    <el-dialog v-model="settingsVisible" title="设置" width="480px">
      <el-form label-width="100px">
        <el-form-item label="软件版本">
          <span>{{ appVersion }}</span>
          <el-button size="small" type="primary" class="ml-8" @click="checkUpdate" :loading="checking">
            {{ checking ? '检查中...' : '检查更新' }}
          </el-button>
        </el-form-item>
        <el-form-item label="更新状态">
          <span :style="{ color: updateStatus === '已是最新版本' ? '#67C23A' : '#E6A23C' }">{{ updateStatus }}</span>
          <el-progress v-if="downloading" :percentage="downloadProgress" style="width:200px;margin-left:8px" />
        </el-form-item>
        <el-form-item label="数据来源">
          <span style="font-size:13px;color:#6B6570">\\192.168.1.240\斯米帝文件\9、成品类产品</span>
        </el-form-item>
        <el-form-item label="程序说明">
          <span style="font-size:13px;color:#6B6570">本程序为只读查询工具，不可修改或删除文件</span>
        </el-form-item>
      </el-form>
    </el-dialog>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
const collapsed = ref(false)
const activeMenu = computed(() => '/home')

const settingsVisible = ref(false)
const appVersion = ref('1.0.0')
const checking = ref(false)
const downloading = ref(false)
const downloadProgress = ref(0)
const updateStatus = ref('点击检查更新')

async function checkUpdate() {
  checking.value = true
  updateStatus.value = '正在检查更新...'
  try {
    const result = await window.api.checkUpdate()
    if (result) {
      updateStatus.value = `发现新版本 v${result.version}，正在下载...`
      downloading.value = true
      downloadProgress.value = 50
      await window.api.downloadUpdate()
      downloading.value = false
      updateStatus.value = '下载完成，重启后生效'
    } else {
      updateStatus.value = '已是最新版本'
    }
  } catch (e: any) {
    updateStatus.value = e.message || '检查失败'
  } finally {
    checking.value = false
    downloading.value = false
  }
}
</script>

<style lang="scss" scoped>
.layout { height: 100vh; }
.sidebar { background: #282438; border-right: none; overflow: hidden; transition: width 0.3s; display: flex; flex-direction: column; }
.side-menu { border-right: none; background: transparent; flex: 1; overflow-y: auto; .el-menu-item { color: #A99AA3; margin: 2px 8px; border-radius: 6px; &:hover { background: rgba(255,255,255,0.06); color: #E1DADE; } &.is-active { color: #fff; background: #725E69; } } }
.side-bottom { border-top: 1px solid rgba(255,255,255,0.08); padding: 4px 0; }
.side-bottom-item { display: flex; align-items: center; gap: 8px; padding: 12px 20px; cursor: pointer; color: #A99AA3; font-size: 14px; transition: all .2s; &:hover { color: #E1DADE; background: rgba(255,255,255,0.06); } }
.main-area { flex-direction: column; }
.topbar { height: 48px; display: flex; align-items: center; justify-content: space-between; background: #fff; border-bottom: 1px solid #D9D3D0; padding: 0 16px; }
.content { background: #EAE6E2; padding: 20px; overflow-y: auto; }
</style>
