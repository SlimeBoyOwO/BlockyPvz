<script setup lang="ts">
import { buildBlockyLogoSvg } from './logo-svg';

const svg = buildBlockyLogoSvg();
</script>

<template>
  <div class="lw-blocky-logo" role="img" aria-label="Plants vs. Zombies Blocky" v-html="svg"></div>
</template>

<style scoped>
.lw-blocky-logo {
  display: block;
  width: 100%;
  max-width: 216px;
  line-height: 0;
  filter: drop-shadow(0 4px 7px rgba(0, 0, 0, 0.42));
  user-select: none;
}

.lw-blocky-logo :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
</style>
