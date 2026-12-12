<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { menuState, startLevel, toggleMute, refreshMenu } from '../../app/menu-state';
import { LEVELS } from '../../content/levels';
import type { LevelDef } from '../../core/types';
import GlassSplit from '../components/GlassSplit.vue';
import GlassRow from '../components/GlassRow.vue';
import '../glass.css';

interface Card {
  key: string;
  blurb: string;
  roster: string;
  page: string;
  icon: string[];
}

const cards: Card[] = [
  {
    key: 'day',
    blurb: 'A sunlit lawn. Peashooters, wall-nuts and a very hungry chomper.',
    roster: 'Walkers, coneheads, buckets and pole vaulters.',
    page: 'P1 · Day plants. Every seed page stays available.',
    icon: [
      'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6',
      'M12 2.6v2.1', 'M12 19.3v2.1',
      'M4.8 4.8l1.5 1.5', 'M17.7 17.7l1.5 1.5',
      'M2.6 12h2.1', 'M19.3 12h2.1',
      'M4.8 19.2l1.5-1.5', 'M17.7 6.3l1.5-1.5',
    ],
  },
  {
    key: 'night',
    blurb: 'Moonlight, mushrooms and gravestones. The dead bring readers and screen doors.',
    roster: 'Newspaper readers, screen doors, skeletons and football.',
    page: 'P2 · Mushrooms. Every seed page stays available.',
    icon: [
      'M20.7 14.3A8.7 8.7 0 0 1 9.7 3.3a8.7 8.7 0 1 0 11 11Z',
      'M16.4 4.1l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z',
    ],
  },
  {
    key: 'egypt',
    blurb: 'Sand, pyramids and linen-wrapped walkers. The pults arc over the front line.',
    roster: 'Mummies, jackal heads and necromancers.',
    page: 'P3 · Egypt plants. Every seed page stays available.',
    icon: [
      'M12 3.4 20.8 20.3H3.2L12 3.4Z',
      'M8.7 12.9h6.6',
      'M12 12.9v7.4',
    ],
  },
  {
    key: 'pool',
    blurb: 'A still backyard pool. Lily pads turn the open water into plantable ground.',
    roster: 'Walkers, coneheads, buckets, pole vaulters and football.',
    page: 'P4 · Pool plants. Lily pads make the water plantable.',
    icon: [
      'M3 15.5c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6',
      'M3 19c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6',
      'M12 12.2c1.8-2.8 5.2-3.4 8-1.8-1.8 2.8-5.2 3.4-8 1.8Z',
      'M12 12.2C10.2 9.4 6.8 8.8 4 10.4c1.8 2.8 5.2 3.4 8 1.8Z',
    ],
  },
];

const ICONS = {
  sprout: [
    'M12 21v-6.4',
    'M12 14.6c0-3.9 2.9-6.3 6.9-6.3 0 3.9-2.9 6.3-6.9 6.3Z',
    'M12 14.6c0-2.9-2.4-5-5.7-5 0 2.9 2.4 5 5.7 5Z',
  ],
  volume: [
    'M4 9.3v5.4h3.4L13 19V5L7.4 9.3H4Z',
    'M16.2 8.6a4.8 4.8 0 0 1 0 6.8',
    'M18.7 6.1a8.4 8.4 0 0 1 0 11.8',
  ],
  muted: [
    'M4 9.3v5.4h3.4L13 19V5L7.4 9.3H4Z',
    'M16.6 9.4l5 5.2',
    'M21.6 9.4l-5 5.2',
  ],
  play: ['M8.4 5.2v13.6L19.2 12 8.4 5.2Z'],
  arrow: ['M5 12h13.4', 'M13.2 6.4 18.8 12l-5.6 5.6'],
};

const selected = computed<LevelDef>(() => LEVELS[menuState.level] || LEVELS[0]);
const card = computed<Card>(() => cards[menuState.level] || cards[0]);
const best = computed(() => menuState.best[menuState.level] || 0);
const bestPct = computed(() => Math.min(100, Math.max(0, Math.round((best.value / 10) * 100))));
const bestDesc = computed(() =>
  best.value ? 'Your best run on this lawn so far.' : 'No run recorded on this lawn yet.',
);

function pick(i: number) {
  menuState.level = i;
}

function onKey(e: KeyboardEvent) {
  if (!menuState.open) return;
  if (e.key === 'Enter' && !e.repeat) {
    e.preventDefault();
    startLevel(menuState.level);
  }
}

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));

refreshMenu();
</script>

<template>
  <div v-if="menuState.open" class="lw-menu glass-stage">
    <div class="lw-shell">
      <GlassSplit :title="selected.title" :subtitle="card.blurb" fill>
        <template #actions>
          <span class="stage-chip lw-status"><i></i>READY</span>
        </template>

        <template #index>
          <h2 class="lw-side-title">
            <span class="lw-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path v-for="d in ICONS.sprout" :key="d" :d="d" />
              </svg>
            </span>
            <span class="lw-wordmark">LAWN<span>WATCH</span></span>
          </h2>
          <p class="lw-kicker">A TINY 3D GARDEN DEFENCE</p>

          <nav class="lw-nav" aria-label="Choose a lawn">
            <p class="stage-caption">LAWNS</p>
            <button
              v-for="(item, i) in cards"
              :key="item.key"
              type="button"
              class="stage-nav-item lw-nav-item"
              :aria-current="menuState.level === i ? 'page' : undefined"
              @click="pick(i)"
            >
              <span class="lw-nav-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path v-for="d in item.icon" :key="d" :d="d" />
                </svg>
              </span>
              <span class="lw-nav-copy">
                <span class="lw-nav-name">{{ LEVELS[i].name }}</span>
                <span class="lw-nav-sub">{{ LEVELS[i].title }}</span>
              </span>
              <span class="lw-nav-best">
                <b>{{ menuState.best[i] || 0 }}</b>
                <small>BEST</small>
              </span>
            </button>
          </nav>

          <div class="lw-side-foot">
            <button
              type="button"
              class="stage-btn lw-sound"
              :aria-pressed="!menuState.muted"
              @click="toggleMute"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path v-for="d in (menuState.muted ? ICONS.muted : ICONS.volume)" :key="d" :d="d" />
              </svg>
              <span>{{ menuState.muted ? 'SOUND OFF' : 'SOUND ON' }}</span>
              <i class="lw-dot" :class="{ off: menuState.muted }"></i>
            </button>
            <p class="lw-version">THREE.JS · TYPESCRIPT · VUE 3</p>
          </div>
        </template>

        <div class="lw-body">
          <div class="lw-body-scroll">
            <section class="lw-section">
              <h3 class="stage-caption">BRIEFING</h3>
              <div class="stage-list">
                <GlassRow title="The horde" :desc="card.roster" />
                <GlassRow title="Your garden" :desc="card.page" />
                <GlassRow title="The job" desc="Survive ten waves and keep the house standing." />
              </div>
            </section>

            <section class="lw-section">
              <h3 class="stage-caption">BEST RECORD</h3>
              <div class="stage-list">
                <GlassRow title="This lawn" :desc="bestDesc" stack>
                  <div class="lw-record">
                    <div class="lw-record-head">
                      <span>WAVE {{ best }} / 10</span>
                      <span class="lw-record-pct">{{ bestPct }}%</span>
                    </div>
                    <div class="lw-track" aria-hidden="true">
                      <i :style="{ width: bestPct + '%' }"></i>
                    </div>
                  </div>
                </GlassRow>
              </div>
            </section>
          </div>

          <div class="lw-enter">
          <button
            type="button"
            class="stage-btn-primary lw-start"
            @click="startLevel(menuState.level)"
          >
            <span class="lw-start-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="lw-fill">
                <path v-for="d in ICONS.play" :key="d" :d="d" />
              </svg>
            </span>
            <span class="lw-start-copy">
              <strong>ENTER THE LAWN</strong>
              <small>{{ selected.name }} · TEN WAVES</small>
            </span>
            <svg class="lw-start-arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in ICONS.arrow" :key="d" :d="d" />
            </svg>
          </button>
          <p class="lw-note">
            Click a seed packet, then a lawn tile. Suns fall from the sky; click them.
          </p>
          </div>
        </div>
      </GlassSplit>
    </div>
  </div>
</template>

<style scoped>
.lw-menu {
  position: fixed;
  inset: 0;
  z-index: 20;
  overflow: auto;
  color: var(--ink);
  font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", Roboto, "Helvetica Neue", sans-serif;
  -webkit-font-smoothing: antialiased;
  background: rgba(10, 13, 19, 0.46);
  backdrop-filter: blur(10px) saturate(1);
  -webkit-backdrop-filter: blur(10px) saturate(1);
}

.lw-menu * {
  box-sizing: border-box;
}

.lw-menu svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.lw-menu svg.lw-fill {
  fill: currentColor;
  stroke: none;
}

.lw-shell {
  display: flex;
  width: 100%;
  max-width: 1240px;
  height: 100%;
  margin: 0 auto;
  padding: clamp(10px, 3vh, 32px) clamp(14px, 3.5vw, 40px);
}

/* ── Index pane ───────────────────────────────────────────── */

.lw-side-title {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.12em;
  line-height: 1;
}

.lw-logo {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: var(--stage-on-accent);
  background: var(--stage-accent);
}

.lw-logo svg {
  width: 18px;
  height: 18px;
}

.lw-wordmark span {
  color: var(--stage-accent);
}

.lw-kicker {
  margin: 7px 0 0 43px;
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 0.16em;
}

.lw-nav {
  margin-top: 26px;
}

.lw-nav .stage-caption {
  margin-bottom: 6px;
}

.lw-nav-item {
  margin-bottom: 2px;
  border-radius: 0 8px 8px 0;
}

.lw-nav-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  color: var(--muted);
  background: rgba(255, 255, 255, 0.08);
  transition: background-color 0.15s, color 0.15s;
}

.lw-nav-icon svg {
  width: 17px;
  height: 17px;
}

.lw-nav-item[aria-current="page"] .lw-nav-icon {
  color: var(--stage-accent);
  background: rgba(255, 255, 255, 0.1);
}

.lw-nav-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.lw-nav-name {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.3;
}

.lw-nav-sub {
  overflow: hidden;
  color: var(--muted);
  font-size: 9.5px;
  font-weight: 400;
  letter-spacing: 0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lw-nav-item[aria-current="page"] .lw-nav-sub {
  color: rgba(255, 255, 255, 0.55);
}

.lw-nav-best {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  color: var(--muted);
  line-height: 1;
}

.lw-nav-best b {
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.lw-nav-best small {
  margin-top: 3px;
  font-size: 6.5px;
  letter-spacing: 0.14em;
}

.lw-nav-item[aria-current="page"] .lw-nav-best {
  color: var(--stage-accent);
}

.lw-side-foot {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: auto;
  padding-top: 24px;
}

.lw-sound {
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  padding: 8px 11px;
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.06em;
}

.lw-sound svg {
  flex: none;
  width: 15px;
  height: 15px;
}

.lw-dot {
  width: 6px;
  height: 6px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--stage-accent);
  box-shadow: 0 0 8px rgba(232, 176, 74, 0.7);
  transition: background-color 0.15s, box-shadow 0.15s;
}

.lw-dot.off {
  background: var(--muted);
  box-shadow: none;
}

.lw-version {
  margin: 0;
  padding-left: 2px;
  color: var(--muted);
  font-size: 7.5px;
  letter-spacing: 0.14em;
  opacity: 0.55;
}

/* ── Main pane ────────────────────────────────────────────── */

.lw-status {
  flex: none;
  gap: 7px;
  padding: 5px 10px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.12em;
  cursor: default;
}

.lw-status:hover {
  background: rgba(255, 255, 255, 0.05);
  color: var(--muted);
}

.lw-status i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #8fd694;
  box-shadow: 0 0 7px rgba(143, 214, 148, 0.7);
}

.lw-section {
  margin: 0 0 24px;
}

.lw-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  min-height: 0;
}

.lw-body-scroll {
  flex: 1;
  min-height: 0;
  padding-right: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--thumb) transparent;
}

.lw-record {
  padding-top: 1px;
}

.lw-record-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.lw-record-pct {
  color: var(--stage-accent);
  font-variant-numeric: tabular-nums;
}

.lw-track {
  height: 6px;
  margin-top: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--track);
}

.lw-track i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--stage-accent);
  transition: width 0.4s cubic-bezier(0.22, 0.8, 0.28, 1);
}

.lw-enter {
  flex: none;
  margin-top: 24px;
  padding-top: 22px;
  border-top: 1px solid var(--rule);
}

.lw-start {
  display: flex;
  justify-content: flex-start;
  gap: 12px;
  width: 100%;
  padding: 13px 16px;
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
}

.lw-start-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: rgba(29, 32, 41, 0.14);
}

.lw-start-icon svg {
  width: 16px;
  height: 16px;
}

.lw-start-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
}

.lw-start-copy strong {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.lw-start-copy small {
  font-size: 8.5px;
  font-weight: 500;
  letter-spacing: 0.12em;
  opacity: 0.65;
}

.lw-start-arrow {
  flex: none;
  width: 17px;
  height: 17px;
  margin-left: auto;
  transition: transform 0.16s ease;
}

.lw-start:hover .lw-start-arrow {
  transform: translateX(3px);
}

.lw-note {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 9.5px;
  letter-spacing: 0.04em;
  line-height: 1.6;
}

/* ── Narrow ───────────────────────────────────────────────── */

@media (max-width: 860px) {
  .lw-shell {
    height: auto;
    min-height: 0;
    padding: 10px 12px 20px;
  }

  .lw-kicker {
    margin-left: 0;
  }

  .lw-nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    margin-top: 14px;
  }

  .lw-nav .stage-caption {
    grid-column: 1 / -1;
  }

  .lw-nav-item {
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    margin-bottom: 0;
    padding: 7px 4px;
    text-align: center;
    border-left: 0;
    border-bottom: 2px solid transparent;
    border-radius: 8px;
  }

  .lw-nav-item[aria-current="page"] {
    border-left-color: transparent;
    border-bottom-color: var(--stage-accent);
  }

  .lw-nav-name {
    font-size: 11px;
  }

  .lw-nav-sub,
  .lw-nav-best {
    display: none;
  }

  .lw-side-foot {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--rule);
  }

  .lw-sound {
    width: auto;
  }

  .lw-version {
    display: none;
  }

  .lw-status {
    padding: 4px 8px;
    font-size: 9px;
  }

  .lw-section {
    margin-bottom: 14px;
  }

  .lw-body {
    display: block;
  }

  .lw-body-scroll {
    padding-right: 0;
    overflow: visible;
  }

  .lw-enter {
    margin-top: 0;
    padding-top: 16px;
  }
}

@media (max-width: 560px) {
  .lw-status {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lw-track i {
    transition: none;
  }

  .lw-start-arrow {
    transition: none;
  }
}
</style>
