<script setup lang="ts">
import { ref } from 'vue';

/**
 * Ported from LingChat's GlassSplit: a full-screen transparent index + body
 * split. `pane` shows only one column for narrow step-by-step browsing.
 */
withDefaults(
  defineProps<{
    pane?: 'index' | 'main';
    title?: string;
    subtitle?: string;
    fill?: boolean;
  }>(),
  { pane: undefined, title: '', subtitle: '', fill: false },
);

const body = ref<HTMLDivElement | null>(null);
defineExpose({ body });
</script>

<template>
  <div class="gs-root" :class="{ 'is-pane': pane }">
    <aside v-show="pane !== 'main'" class="gs-index">
      <slot name="index" />
    </aside>

    <section v-show="pane !== 'index'" class="gs-main" :aria-label="title || undefined">
      <header v-if="title" class="gs-head">
        <slot name="lead" />
        <div class="gs-head-copy">
          <h2 class="gs-title">{{ title }}</h2>
          <p v-if="subtitle" class="gs-sub">{{ subtitle }}</p>
        </div>
        <slot name="actions" />
      </header>

      <div ref="body" class="gs-body" :class="{ 'is-fill': fill }">
        <slot />
      </div>
    </section>
  </div>
</template>

<style scoped>
.gs-root {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  column-gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.gs-root.is-pane {
  grid-template-columns: minmax(0, 1fr);
}

.gs-index {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 24px 20px;
  border-right: 1px solid var(--rule);
  scrollbar-width: thin;
  scrollbar-color: var(--thumb) transparent;
}

.is-pane .gs-index {
  border-right: 0;
}

.gs-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.gs-head {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
  margin: 0 28px;
  padding: 24px 0 12px;
  border-bottom: 1px solid var(--rule);
}

.gs-head::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 42px;
  border-bottom: 2px solid var(--stage-accent);
}

.gs-head-copy {
  min-width: 0;
  flex: 1;
}

.gs-title {
  margin: 0;
  overflow: hidden;
  color: var(--ink);
  font-size: 24px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gs-sub {
  margin: 4px 0 0;
  overflow: hidden;
  color: var(--muted);
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gs-body {
  min-height: 0;
  flex: 1;
  padding: 20px 28px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--thumb) transparent;
}

.gs-body.is-fill {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

@media (max-width: 1100px) {
  .gs-root {
    grid-template-columns: 220px minmax(0, 1fr);
  }
}

@media (max-width: 860px) {
  .gs-root {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }

  .gs-index {
    overflow: visible;
    padding: 18px 16px 16px;
    border-right: 0;
    border-bottom: 1px solid var(--rule);
  }

  .gs-head {
    margin: 0 16px;
    padding: 14px 0 10px;
  }

  .gs-title {
    font-size: 20px;
  }

  .gs-sub {
    overflow: visible;
    font-size: 12px;
    white-space: normal;
  }

  .gs-body {
    overflow: visible;
    padding: 16px;
  }

  .gs-body.is-fill {
    overflow: visible;
  }
}
</style>
