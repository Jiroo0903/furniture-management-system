<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

onMounted(async () => {
  try {
    const theme = await window.api.settingsGet('theme')
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark')
    }
  } catch { /* settings not available yet */ }
})
</script>
