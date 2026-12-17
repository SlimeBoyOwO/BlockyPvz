<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import {
  menuState, startLevel, toggleMute, refreshMenu, openAlmanac, closeAlmanac, toggleSandbox,
} from '../../app/menu-state';
import { LEVELS } from '../../content/levels';
import { maxWaveFor } from '../../core/config';
import type { LevelDef } from '../../core/types';
import { toggleLang } from '../../core/i18n';
import { t, tf, levelNameText, levelTitle, menuCard, difficultyText } from '../../content/text';
import GlassSplit from '../components/GlassSplit.vue';
import GlassRow from '../components/GlassRow.vue';
import Almanac from './Almanac.vue';
import '../glass.css';

interface Card {
  key: string;
  blurb: string;
  roster: string;
  page: string;
  icon: string[];
}

// Icon paths stay aligned with LEVELS order: day, night, egypt, pool, harbor, west, poolnight, roof, music.
const CARD_ICONS: string[][] = [
  [
    'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6',
    'M12 2.6v2.1', 'M12 19.3v2.1',
    'M4.8 4.8l1.5 1.5', 'M17.7 17.7l1.5 1.5',
    'M2.6 12h2.1', 'M19.3 12h2.1',
    'M4.8 19.2l1.5-1.5', 'M17.7 6.3l1.5-1.5',
  ],
  [
    'M20.7 14.3A8.7 8.7 0 0 1 9.7 3.3a8.7 8.7 0 1 0 11 11Z',
    'M16.4 4.1l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z',
  ],
  [
    'M12 3.4 20.8 20.3H3.2L12 3.4Z',
    'M8.7 12.9h6.6',
    'M12 12.9v7.4',
  ],
  [
    'M3 15.5c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6',
    'M3 19c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6',
    'M12 12.2c1.8-2.8 5.2-3.4 8-1.8-1.8 2.8-5.2 3.4-8 1.8Z',
    'M12 12.2C10.2 9.4 6.8 8.8 4 10.4c1.8 2.8 5.2 3.4 8 1.8Z',
  ],
  [
    'M3 15h18l-3 4H6l-3-4Z',
    'M11 15V3l-7 9h7M14 5l6 7h-6V5Z',
    'M3 21q2 1 4 0t4 0t4 0t4 0',
  ],
  ['M10 21V6a2 2 0 0 1 4 0v7h3V9a2 2 0 0 1 4 0v5q0 3-3 3h-4v4M10 15H6q-3 0-3-3V8a2 2 0 1 1 4 0v3h3M6 21h12'],
  [
    'M20.4 14.2A8.4 8.4 0 0 1 9.8 3.6a8.4 8.4 0 1 0 10.6 10.6Z',
    'M3 18.2c2 0 2-1.4 4-1.4s2 1.4 4 1.4 2-1.4 4-1.4 2 1.4 4 1.4',
    'M3 21.4c2 0 2-1.4 4-1.4s2 1.4 4 1.4 2-1.4 4-1.4 2 1.4 4 1.4',
  ],
  [
    'M2.5 11.5 12 4l9.5 7.5',
    'M5 11v8h14v-8',
    'M9 19v-5h6v5',
    'M3 7.5h18',
  ],
  ['M9 17V5l12-3v13M9 9l12-3', 'M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'],
];

const cards = computed<Card[]>(() =>
  LEVELS.map((lv, i) => ({ key: lv.key, ...menuCard(i), icon: CARD_ICONS[i] || [] })),
);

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
  almanac: [
    'M4 5.5c2.6-.9 5.3-.9 8 .5 2.7-1.4 5.4-1.4 8-.5v12c-2.6-.9-5.3-.9-8 .5-2.7-1.4-5.4-1.4-8-.5v-12Z',
    'M12 6v12',
  ],
  lang: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
    'M3.6 9h16.8', 'M3.6 15h16.8',
    'M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9s1.3-6.4 3.9-9Z',
  ],
  sandbox: [
    'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z',
    'M4 8.5 12 13l8-4.5',
    'M12 13v7',
  ],
};

const selected = computed<LevelDef>(() => LEVELS[menuState.level] || LEVELS[0]);
const card = computed<Card>(() => cards.value[menuState.level] || cards.value[0]);
const best = computed(() => menuState.best[menuState.level] || 0);
const waveCount = computed(() => maxWaveFor(menuState.level));
const bestPct = computed(() => Math.min(100, Math.max(0, Math.round((best.value / waveCount.value) * 100))));
const bestDesc = computed(() => t(best.value ? 'bestHas' : 'bestNone'));
const startLabel = computed(() => {
  const key = selected.value.key;
  return key === 'harbor' ? t('startHarbor')
    : key === 'west' ? t('startWest')
    : key === 'poolnight' ? t('startPoolnight')
    : key === 'roof' ? t('startRoof')
    : key === 'music' ? t('startMusic')
    : t('startLawn');
});

function pick(i: number) {
  menuState.level = i;
}

const difficulties = ['easy', 'normal', 'hard', 'lunatic'] as const;
function onKey(e: KeyboardEvent) {
  if (!menuState.open) return;
  if (menuState.almanac) {
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      closeAlmanac();
    }
    return;
  }
  if ((e.target as HTMLElement)?.closest?.('.lw-difficulty')) return;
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
    <Almanac v-if="menuState.almanac" @close="closeAlmanac" />
    <div v-else class="lw-shell">
      <GlassSplit :title="levelTitle(menuState.level)" :subtitle="card.blurb" fill>
        <template #actions>
          <button
            type="button"
            class="stage-chip lw-sandbox"
            :aria-pressed="menuState.sandbox"
            :title="t('sandboxTip')"
            @click="toggleSandbox"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in ICONS.sandbox" :key="d" :d="d" />
            </svg>
            <span>{{ t('sandbox') }}</span>
          </button>
          <button type="button" class="stage-btn lw-lang-btn lw-lang" @click="toggleLang">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in ICONS.lang" :key="d" :d="d" />
            </svg>
            <span>{{ t('switchLang') }}</span>
          </button>
          <button type="button" class="stage-btn lw-almanac-btn" @click="openAlmanac">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in ICONS.almanac" :key="d" :d="d" />
            </svg>
            <span>{{ t('almanac') }}</span>
          </button>
          <span class="stage-chip lw-status"><i></i>{{ t('ready') }}</span>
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
          <p class="lw-kicker">{{ t('kicker') }}</p>

          <nav class="lw-nav" :aria-label="t('chooseLawn')">
            <p class="stage-caption">{{ t('lawns') }}</p>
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
                <span class="lw-nav-name">{{ levelNameText(i) }}</span>
                <span class="lw-nav-sub">{{ levelTitle(i) }}</span>
              </span>
              <span class="lw-nav-best">
                <b>{{ menuState.best[i] || 0 }}</b>
                <small>{{ t('best') }}</small>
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
              <span>{{ menuState.muted ? t('soundOff') : t('soundOn') }}</span>
              <i class="lw-dot" :class="{ off: menuState.muted }"></i>
            </button>
            <p class="lw-version">THREE.JS · TYPESCRIPT · VUE 3</p>
          </div>
        </template>

        <div class="lw-body">
          <div class="lw-body-scroll">
            <section class="lw-section">
              <h3 class="stage-caption">{{ t('briefing') }}</h3>
              <div class="stage-list">
                <GlassRow :title="t('horde')" :desc="card.roster" />
                <GlassRow :title="t('garden')" :desc="card.page" />
                <GlassRow :title="t('job')" :desc="selected.key === 'harbor' ? tf('jobHarbor', { n: waveCount }) : tf('jobDefault', { n: waveCount })" />
              </div>
            </section>

            <section class="lw-section">
              <h3 class="stage-caption">{{ t('bestRecord') }}</h3>
              <div class="stage-list">
                <GlassRow :title="t('thisLawn')" :desc="bestDesc" stack>
                  <div class="lw-record">
                    <div class="lw-record-head">
                      <span>{{ tf('waveOf', { a: best, b: waveCount }) }}</span>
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
          <div class="lw-difficulty" role="group" :aria-label="t('difficultyAria')">
            <button v-for="mode in difficulties" :key="mode" type="button"
              :aria-pressed="mode === menuState.difficulty" @click="menuState.difficulty = mode">{{ difficultyText(mode) }}</button>
          </div>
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
              <strong>{{ startLabel }}</strong>
              <small>{{ tf('startSub', { name: levelNameText(menuState.level), n: waveCount }) }}</small>
            </span>
            <svg class="lw-start-arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in ICONS.arrow" :key="d" :d="d" />
            </svg>
          </button>
          <p class="lw-note">
            {{ t('menuNote') }}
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

.lw-almanac-btn,
.lw-lang-btn {
  flex: none;
  gap: 7px;
  padding: 6px 12px;
  border-color: rgba(232, 176, 74, 0.45);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.lw-almanac-btn svg,
.lw-lang-btn svg {
  width: 15px;
  height: 15px;
}

.lw-almanac-btn:hover {
  border-color: var(--stage-accent);
  background: var(--stage-accent);
  color: var(--stage-on-accent);
}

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

.lw-sandbox {
  flex: none;
  gap: 6px;
  padding: 5px 10px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.lw-sandbox svg {
  flex: none;
  width: 14px;
  height: 14px;
}

.lw-sandbox[aria-pressed="true"] {
  color: var(--stage-accent);
  border-color: var(--stage-accent);
  background: rgba(232, 176, 74, 0.16);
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

.lw-difficulty { display: flex; gap: 5px; margin-bottom: 10px; }
.lw-difficulty button { flex: 1; padding: 8px 2px; background: #192b28aa; color: #e3efe6; border: 1px solid #ffffff42; border-radius: 7px; font: 700 12px system-ui; cursor: pointer; }
.lw-difficulty button:last-child[aria-pressed=true] { background:#e1b3ff; border-color:#f1daff; color:#36164c; }
.lw-difficulty button:hover { border-color: #ffe194; }
.lw-difficulty button[aria-pressed=true] { background: #ffda84; color: #352912; border-color: #ffeba6; }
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

  :deep(.gs-head) {
    flex-wrap: wrap;
    row-gap: 10px;
  }

  :deep(.gs-head-copy) {
    flex: 1 1 100%;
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
