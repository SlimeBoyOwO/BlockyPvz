<script setup lang="ts">
/**
 * Ported from LingChat's GlassRow: one line inside a `.stage-list`, with a
 * title and optional description on the left and a control on the right.
 */
withDefaults(defineProps<{ title: string; desc?: string; stack?: boolean }>(), {
  desc: '',
  stack: false,
});
</script>

<template>
  <div class="gr" :class="{ 'is-stack': stack }">
    <div class="gr-text">
      <p class="gr-title">{{ title }}</p>
      <p v-if="desc" class="gr-desc">{{ desc }}</p>
    </div>
    <div class="gr-control" :class="{ 'is-stack': stack }">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.gr {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  padding: 14px 20px;
}

.gr.is-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.gr-text {
  min-width: 0;
  flex: 1 1 240px;
}

.gr.is-stack .gr-text {
  flex: none;
}

.gr-title {
  margin: 0;
  color: var(--ink);
  font-size: 14px;
  font-weight: 500;
}

.gr-desc {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.gr-control {
  min-width: 0;
  flex: none;
}

.gr-control.is-stack {
  width: 100%;
}

@media (max-width: 860px) {
  .gr {
    padding: 11px 14px;
  }
}
</style>
