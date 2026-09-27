<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useGameSessionStore } from '@/stores/gameSession'

const sessionStore = useGameSessionStore()

// Restore session state instantly when the script mounts
onMounted(() => {
  sessionStore.loadPersistedSession()
})
</script>

<template>
  <RouterView />
</template>
