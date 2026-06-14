<template>
  <div
    class="titlebar"
    :class="{ 'is-blurred': isBlurred }"
    @dblclick="toggleMaximize"
    @contextmenu="showSystemMenu"
  >
    <div class="titlebar-drag"></div>
    <div class="titlebar-controls">
      <button
        class="titlebar-btn"
        aria-label="最小化"
        @click="minimize"
      >
        <svg width="12" height="12" viewBox="0 0 12 12">
          <rect x="1" y="5.5" width="10" height="1" fill="currentColor" />
        </svg>
      </button>
      <button
        class="titlebar-btn"
        :aria-label="isMaximized ? '还原' : '最大化'"
        @click="toggleMaximize"
      >
        <svg v-if="!isMaximized" width="12" height="12" viewBox="0 0 12 12">
          <rect x="1.5" y="1.5" width="9" height="9" stroke="currentColor" stroke-width="1" fill="none" />
        </svg>
        <svg v-else width="12" height="12" viewBox="0 0 12 12">
          <rect x="3" y="0.5" width="8" height="8" stroke="currentColor" stroke-width="1" fill="none" />
          <rect x="0.5" y="3.5" width="8" height="8" stroke="currentColor" stroke-width="1" fill="var(--color-bg-sidebar)" />
        </svg>
      </button>
      <button
        class="titlebar-btn titlebar-btn--close"
        aria-label="关闭"
        @click="closeWindow"
      >
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" stroke-width="1.2" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const isMaximized = ref(false)
const isBlurred = ref(false)

function minimize() {
  window.api.windowMinimize()
}

async function toggleMaximize() {
  await window.api.windowMaximize()
  isMaximized.value = await window.api.windowIsMaximized()
}

async function closeWindow() {
  await window.api.windowClose()
}

function showSystemMenu(e: MouseEvent) {
  e.preventDefault()
}

async function checkMaximized() {
  isMaximized.value = await window.api.windowIsMaximized()
}

onMounted(() => {
  checkMaximized()
  window.api.windowOnBlur((blurred: boolean) => {
    isBlurred.value = blurred
  })
  window.addEventListener('resize', checkMaximized)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMaximized)
})
</script>

<style lang="scss" scoped>
.titlebar {
  height: var(--titlebar-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--color-bg-sidebar-solid);
  user-select: none;
  flex-shrink: 0;
  transition: opacity var(--transition-normal);

  @supports (backdrop-filter: blur(var(--acrylic-blur))) {
    background: var(--acrylic-bg);
    backdrop-filter: blur(var(--acrylic-blur));
    -webkit-backdrop-filter: blur(var(--acrylic-blur));
  }

  &.is-blurred {
    opacity: 0.6;
  }
}

.titlebar-drag {
  flex: 1;
  height: 100%;
  -webkit-app-region: drag;
}

.titlebar-controls {
  display: flex;
  height: 100%;
  -webkit-app-region: no-drag;
}

.titlebar-btn {
  width: 46px;
  height: 100%;
  border: none;
  background: transparent;
  color: var(--color-text-inverse);
  opacity: 0.75;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background var(--transition-fast), opacity var(--transition-fast);

  &:hover {
    background: var(--color-bg-sidebar-hover);
    opacity: 1;
  }

  &--close:hover {
    background: var(--color-danger);
    color: #fff;
    opacity: 1;
  }
}
</style>
