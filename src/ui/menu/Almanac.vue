<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { PLANT, PLANT_PAGES } from '../../content/plants';
import { ZOMBIE_TYPES } from '../../content/zombies';
import { ZOMBIE_ABOUT } from '../../content/almanac';
import { t, tf, plantName, plantAbout, zombieInfo } from '../../content/text';
import { toggleLang } from '../../core/i18n';
import { threat } from '../../sim/systems/waves';
import { PLANT_ICON, initPlantIcons } from '../../render/icons';
import { createAlmanacPreview, type AlmanacPreview } from '../../render/almanac-preview';

const emit = defineEmits<{ (e: 'close'): void }>();

const BOOK_ICON = [
  'M4 5.5c2.6-.9 5.3-.9 8 .5 2.7-1.4 5.4-1.4 8-.5v12c-2.6-.9-5.3-.9-8 .5-2.7-1.4-5.4-1.4-8-.5v-12Z',
  'M12 6v12',
];
const BACK_ICON = ['M14.5 5.5 8 12l6.5 6.5'];

const plantIds = (() => {
  const order: string[] = [];
  for (const page of PLANT_PAGES) for (const id of page.kinds) if (!order.includes(id)) order.push(id);
  for (const id of Object.keys(PLANT)) if (!order.includes(id)) order.push(id);
  return order.filter(id => !!PLANT[id] && !!plantAbout(id));
})();

const zombieOrder = [
  'basic', 'cone', 'bucket', 'pole', 'torch', 'paper', 'door', 'football',
  'skeleton', 'dog', 'necro', 'dancer', 'backup', 'ra', 'pharaoh', 'slab',
  'dolphin', 'diver', 'brickhelm', 'icecar', 'pirate', 'gull', 'impcannon',
  'barrel', 'imp', 'barrelhelm', 'giant', 'piano', 'flock', 'chick', 'miner',
  'bull', 'revolver', 'carthelm', 'balloon', 'clown', 'pogo', 'knight', 'joust',
  'ladder', 'bungee', 'basketball', 'gentleman',
];
const zombieIds = (() => {
  const rank = new Map(zombieOrder.map((id, i) => [id, i]));
  return Object.keys(ZOMBIE_TYPES)
    .filter(id => !!ZOMBIE_ABOUT[id])
    .sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999));
})();

const tab = ref<'plants' | 'zombies'>('plants');
const plantId = ref(plantIds[0] || 'pea');
const zombieId = ref(zombieIds[0] || 'basic');

const activeIds = computed(() => (tab.value === 'plants' ? plantIds : zombieIds));
const selectedId = computed(() => (tab.value === 'plants' ? plantId.value : zombieId.value));
const selectedPlant = computed(() => PLANT[plantId.value]);
const selectedZombie = computed(() => ZOMBIE_TYPES[zombieId.value]);
const selectedIndex = computed(() => Math.max(0, activeIds.value.indexOf(selectedId.value)));

const zombieMeta = (id: string) => zombieInfo(id);
const currentZombie = computed(() => zombieMeta(zombieId.value));
const currentWeak = computed(() => currentZombie.value.weak.filter(id => !!PLANT[id]));
const factor = computed(() => Math.max(1, Math.min(10, threat[zombieId.value] ?? 1)));

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(+n.toFixed(1));
}

// ---------------------------------------------------------------- icons
const iconTick = ref(0);
let iconTimer: number | undefined;
const iconUrls = computed<Record<string, string>>(() => {
  iconTick.value;
  const out: Record<string, string> = {};
  for (const id of plantIds) {
    const def = PLANT[id];
    const cv = PLANT_ICON.cvs[def?.model || id];
    if (cv) out[id] = cv.toDataURL();
  }
  return out;
});

function refreshIcons() {
  iconTick.value++;
  if (PLANT_ICON.ready) return;
  initPlantIcons();
  iconTick.value++;
  if (!PLANT_ICON.ready) iconTimer = window.setTimeout(refreshIcons, 150);
}

// ------------------------------------------------------------- preview
const stageRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const listRef = ref<HTMLDivElement | null>(null);
const modelOk = ref(true);
let preview: AlmanacPreview | null = null;
let raf = 0;
let lastNow = 0;
let ro: ResizeObserver | null = null;

function syncPreview() {
  if (!preview) {
    modelOk.value = false;
    return;
  }
  if (tab.value === 'plants') {
    const def = selectedPlant.value;
    modelOk.value = def ? preview.showPlant(def.model) : false;
  } else {
    modelOk.value = preview.showZombie(zombieId.value);
  }
}

watch([tab, selectedId], syncPreview);

function select(id: string) {
  if (tab.value === 'plants') plantId.value = id;
  else zombieId.value = id;
}

function setTab(next: 'plants' | 'zombies') {
  tab.value = next;
}

function scrollSelected() {
  nextTick(() => {
    const el = listRef.value?.querySelector<HTMLElement>(`.al-item[data-id="${selectedId.value}"]`);
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

function goPlant(id: string) {
  if (!PLANT[id]) return;
  tab.value = 'plants';
  plantId.value = id;
  scrollSelected();
}

onMounted(() => {
  refreshIcons();
  const canvas = canvasRef.value;
  const stage = stageRef.value;
  if (canvas && stage) {
    try {
      preview = createAlmanacPreview(canvas);
    } catch (e) {
      console.warn('almanac preview failed', e);
      preview = null;
    }
  }
  const size = () => {
    if (!stage || !preview) return;
    const r = stage.getBoundingClientRect();
    preview.resize(r.width, r.height);
  };
  if (typeof ResizeObserver !== 'undefined' && stage) {
    ro = new ResizeObserver(size);
    ro.observe(stage);
  }
  size();
  syncPreview();
  lastNow = performance.now();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    preview?.render(dt);
  };
  raf = requestAnimationFrame(loop);
});

onUnmounted(() => {
  cancelAnimationFrame(raf);
  if (iconTimer) clearTimeout(iconTimer);
  ro?.disconnect();
  preview?.dispose();
  preview = null;
});
</script>

<template>
  <div class="al-root">
    <div class="al-shell">
      <aside class="al-side">
        <header class="al-side-head">
          <span class="al-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path v-for="d in BOOK_ICON" :key="d" :d="d" />
            </svg>
          </span>
          <div>
            <h2 class="al-side-title">{{ t('almanacTitle') }}</h2>
            <p class="al-side-sub">{{ t('almanacSub') }}</p>
          </div>
        </header>

        <div class="al-tabs" role="tablist" :aria-label="t('categoryAria')">
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'plants'"
            :class="{ on: tab === 'plants' }"
            @click="setTab('plants')"
          >
            {{ t('plantsTab') }} <span>{{ plantIds.length }}</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'zombies'"
            :class="{ on: tab === 'zombies' }"
            @click="setTab('zombies')"
          >
            {{ t('zombiesTab') }} <span>{{ zombieIds.length }}</span>
          </button>
        </div>

        <div ref="listRef" class="al-list" role="listbox" :aria-label="tab === 'plants' ? t('allPlants') : t('allZombies')">
          <button
            v-for="id in activeIds"
            :key="id"
            type="button"
            role="option"
            :aria-selected="selectedId === id"
            :data-id="id"
            class="al-item"
            :class="{ on: selectedId === id }"
            @click="select(id)"
          >
            <span class="al-item-icon" :class="tab">
              <template v-if="tab === 'plants'">
                <img v-if="iconUrls[id]" :src="iconUrls[id]" alt="" draggable="false" />
              </template>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3.2c-4.3 0-7.3 2.9-7.3 7 0 2.2.8 3.9 2.3 5.2v4.9h3.1v-2.4h2v2.4h3.1v-4.9c1.5-1.3 2.3-3 2.3-5.2 0-4.1-3-7-7.5-7Z" />
                <circle cx="9.4" cy="10.3" r="1.15" fill="currentColor" stroke="none" />
                <circle cx="14.6" cy="10.3" r="1.15" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span class="al-item-copy">
              <strong>{{ tab === 'plants' ? plantName(id) : zombieMeta(id).name }}</strong>
              <small v-if="tab === 'plants'">
                {{ tf('listSun', { cost: PLANT[id].cost, cd: fmt(PLANT[id].cd) }) }}
              </small>
              <small v-else>
                {{ tf('listHp', { hp: ZOMBIE_TYPES[id].hp }) }}<template v-if="ZOMBIE_TYPES[id].armor"> · {{ tf('listArmor', { armor: ZOMBIE_TYPES[id].armor }) }}</template>
              </small>
            </span>
            <span v-if="tab === 'zombies'" class="al-item-badge" :title="tf('threatTip', { n: threat[id] ?? 1 })">
              {{ threat[id] ?? 1 }}
            </span>
          </button>
        </div>

        <div class="al-side-foot">
          <button type="button" class="stage-btn al-back" @click="toggleLang">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />
              <path d="M3.6 9h16.8M3.6 15h16.8" />
              <path d="M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9s1.3-6.4 3.9-9Z" />
            </svg>
            <span>{{ t('switchLang') }}</span>
          </button>
          <button type="button" class="stage-btn al-back" @click="emit('close')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="d in BACK_ICON" :key="d" :d="d" />
            </svg>
            <span>{{ t('backToLawns') }}</span>
          </button>
        </div>
      </aside>

      <section class="al-main">
        <header class="al-head">
          <div>
            <p class="al-eyebrow">
              {{ tab === 'plants' ? t('plantTag') : t('zombieTag') }} · {{ selectedIndex + 1 }} / {{ activeIds.length }}
            </p>
            <h1 class="al-title">
              {{ tab === 'plants' ? plantName(plantId) : currentZombie.name }}
            </h1>
          </div>
          <button type="button" class="stage-btn al-close" @click="emit('close')">{{ t('closeEsc') }}</button>
        </header>

        <div ref="stageRef" class="al-stage" :class="tab">
          <canvas ref="canvasRef" class="al-canvas" aria-hidden="true"></canvas>
          <div v-if="!modelOk" class="al-fallback" aria-hidden="true">
            <img v-if="tab === 'plants' && iconUrls[plantId]" :src="iconUrls[plantId]" alt="" />
            <svg v-else viewBox="0 0 24 24">
              <path d="M12 3.2c-4.3 0-7.3 2.9-7.3 7 0 2.2.8 3.9 2.3 5.2v4.9h3.1v-2.4h2v2.4h3.1v-4.9c1.5-1.3 2.3-3 2.3-5.2 0-4.1-3-7-7.5-7Z" />
            </svg>
          </div>
          <span class="al-stage-tag">{{ tab === 'plants' ? t('livePlant') : t('liveZombie') }}</span>
        </div>

        <div class="al-info">
          <div v-if="tab === 'plants' && selectedPlant" class="al-stats">
            <div class="al-stat is-hp">
              <span>{{ t('health') }}</span>
              <strong>{{ selectedPlant.hp }}</strong>
            </div>
            <div class="al-stat is-sun">
              <span>{{ t('sunCost') }}</span>
              <strong>{{ selectedPlant.cost }}</strong>
            </div>
            <div class="al-stat">
              <span>{{ t('cooldown') }}</span>
              <strong>{{ fmt(selectedPlant.cd) }}<em>{{ t('seconds') }}</em></strong>
            </div>
          </div>

          <div v-else-if="selectedZombie" class="al-stats">
            <div class="al-stat is-hp">
              <span>{{ t('health') }}</span>
              <strong>{{ selectedZombie.hp }}</strong>
            </div>
            <div class="al-stat">
              <span>{{ t('armor') }}</span>
              <strong>{{ selectedZombie.armor ? selectedZombie.armor : '—' }}</strong>
            </div>
            <div class="al-stat is-threat">
              <span>{{ t('difficultyFactor') }}</span>
              <strong>{{ factor }}<em>/10</em></strong>
              <div class="al-pips" aria-hidden="true">
                <i v-for="n in 10" :key="n" :class="{ on: n <= factor }"></i>
              </div>
            </div>
          </div>

          <div class="al-about">
            <h3 class="stage-caption">{{ t('about') }}</h3>
            <p>{{ tab === 'plants' ? plantAbout(plantId) : currentZombie.desc }}</p>
          </div>

          <div v-if="tab === 'zombies'" class="al-weak">
            <h3 class="stage-caption">{{ t('weaknessPlants') }}</h3>
            <div class="al-weak-list">
              <button
                v-for="wid in currentWeak"
                :key="wid"
                type="button"
                class="al-weak-chip"
                :title="tf('viewPlant', { name: plantName(wid) })"
                @click="goPlant(wid)"
              >
                <span class="al-weak-icon">
                  <img v-if="iconUrls[wid]" :src="iconUrls[wid]" alt="" draggable="false" />
                </span>
                <span>{{ plantName(wid) }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.al-root {
  position: absolute;
  inset: 0;
  padding: clamp(10px, 3vh, 32px) clamp(14px, 3.5vw, 40px);
  overflow: auto;
  color: var(--ink);
  font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", Roboto, "Helvetica Neue", sans-serif;
  -webkit-font-smoothing: antialiased;
}

.al-root,
.al-root * {
  box-sizing: border-box;
}

.al-root svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.al-shell {
  display: grid;
  grid-template-columns: minmax(230px, 300px) minmax(0, 1fr);
  width: 100%;
  max-width: 1240px;
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: 16px;
  background: rgba(12, 17, 21, 0.72);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.36);
}

/* ── Sidebar list ──────────────────────────────────────────── */

.al-side {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 20px 14px 14px 18px;
  border-right: 1px solid var(--rule);
  background: rgba(255, 255, 255, 0.025);
}

.al-side-head {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: none;
  margin-bottom: 16px;
}

.al-mark {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  color: var(--stage-on-accent);
  background: var(--stage-accent);
}

.al-mark svg {
  width: 18px;
  height: 18px;
}

.al-side-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.14em;
  line-height: 1;
}

.al-side-sub {
  margin: 5px 0 0;
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 0.16em;
}

.al-tabs {
  display: flex;
  flex: none;
  gap: 4px;
  margin-bottom: 12px;
  padding: 3px;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}

.al-tabs button {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 6px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.09em;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}

.al-tabs button span {
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.09);
  font-size: 9px;
  opacity: 0.75;
}

.al-tabs button:hover {
  color: var(--ink);
}

.al-tabs button.on {
  background: var(--stage-accent);
  color: var(--stage-on-accent);
}

.al-tabs button.on span {
  background: rgba(29, 32, 41, 0.16);
  opacity: 0.9;
}

.al-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-height: 0;
  padding-right: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--thumb) transparent;
}

.al-item {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 9px 6px 7px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: background-color 0.14s, border-color 0.14s, color 0.14s;
}

.al-item:hover {
  background: rgba(255, 255, 255, 0.07);
  color: var(--ink);
}

.al-item.on {
  border-color: rgba(232, 176, 74, 0.42);
  background: rgba(232, 176, 74, 0.13);
  color: var(--ink);
}

.al-item-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  overflow: hidden;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.07);
}

.al-item-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.al-item-icon svg {
  width: 21px;
  height: 21px;
  color: var(--muted);
}

.al-item.on .al-item-icon {
  background: rgba(255, 255, 255, 0.1);
}

.al-item-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.al-item-copy strong {
  overflow: hidden;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.al-item-copy small {
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.al-item.on .al-item-copy small {
  color: rgba(255, 255, 255, 0.64);
}

.al-item-badge {
  flex: none;
  min-width: 20px;
  padding: 2px 5px;
  border: 1px solid rgba(232, 176, 74, 0.25);
  border-radius: 5px;
  background: rgba(232, 176, 74, 0.14);
  color: var(--stage-accent);
  font-size: 9px;
  font-weight: 700;
  text-align: center;
}

.al-side-foot {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: none;
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--rule);
}

.al-back {
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  padding: 9px 11px;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.al-back svg {
  flex: none;
  width: 14px;
  height: 14px;
}

/* ── Main pane ─────────────────────────────────────────────── */

.al-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  min-height: 0;
  padding: 18px 22px 20px;
}

.al-head {
  position: relative;
  display: flex;
  flex: none;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--rule);
}

.al-head::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 44px;
  border-bottom: 2px solid var(--stage-accent);
}

.al-eyebrow {
  margin: 0 0 6px;
  color: var(--stage-accent);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.al-title {
  margin: 0;
  font-size: clamp(22px, 2.4vw, 30px);
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.05;
}

.al-close {
  flex: none;
  padding: 7px 11px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.al-stage {
  position: relative;
  flex: 1 1 0;
  min-height: 190px;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: 14px;
  background:
    radial-gradient(58% 70% at 50% 46%, rgba(125, 190, 120, 0.2), transparent 70%),
    linear-gradient(160deg, rgba(39, 63, 46, 0.5), rgba(13, 19, 20, 0.35));
  transition: background 0.25s ease;
}

.al-stage.zombies {
  background:
    radial-gradient(58% 70% at 50% 46%, rgba(178, 116, 160, 0.22), transparent 70%),
    linear-gradient(160deg, rgba(54, 42, 62, 0.5), rgba(13, 17, 20, 0.35));
}

.al-stage::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
  box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.32);
  pointer-events: none;
}

.al-canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

.al-stage-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  padding: 4px 8px;
  border: 1px solid var(--rule);
  border-radius: 6px;
  background: rgba(10, 13, 19, 0.45);
  color: var(--muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.al-fallback {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
}

.al-fallback img {
  width: min(45%, 190px);
  height: auto;
  image-rendering: pixelated;
}

.al-fallback svg {
  width: min(34%, 130px);
  height: auto;
  color: var(--muted);
  opacity: 0.75;
}

.al-info {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 12px;
  max-height: 48%;
  padding-right: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--thumb) transparent;
}

.al-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.al-stat {
  min-width: 0;
  padding: 11px 13px 12px;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.055);
}

.al-stat span {
  display: block;
  color: var(--muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.al-stat strong {
  display: block;
  margin-top: 5px;
  color: var(--ink);
  font-size: 21px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.al-stat strong em {
  margin-left: 2px;
  color: var(--muted);
  font-size: 11px;
  font-style: normal;
  font-weight: 600;
}

.al-stat.is-hp strong {
  color: #a4e49f;
}

.al-stat.is-sun strong {
  color: #ffd569;
}

.al-stat.is-threat strong {
  display: flex;
  align-items: baseline;
  gap: 2px;
  color: #ffb06b;
}

.al-pips {
  display: flex;
  gap: 3px;
  margin-top: 8px;
}

.al-pips i {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.14);
}

.al-pips i.on {
  background: #ffb06b;
  box-shadow: 0 0 6px rgba(255, 176, 107, 0.35);
}

.al-about {
  padding: 12px 14px 13px;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.035);
}

.al-about .stage-caption,
.al-weak .stage-caption {
  margin: 0 0 6px;
  padding: 0;
  font-size: 10px;
  letter-spacing: 0.14em;
}

.al-about p {
  margin: 0;
  color: rgba(255, 255, 255, 0.82);
  font-size: 13px;
  line-height: 1.65;
}

.al-weak-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.al-weak-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px 5px 6px;
  border: 1px solid var(--rule);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--ink);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background-color 0.14s, border-color 0.14s;
}

.al-weak-chip:hover {
  border-color: rgba(232, 176, 74, 0.5);
  background: rgba(232, 176, 74, 0.16);
}

.al-weak-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  overflow: hidden;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.al-weak-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.al-item:focus-visible,
.al-tabs button:focus-visible,
.al-close:focus-visible,
.al-back:focus-visible,
.al-weak-chip:focus-visible {
  outline: 2px solid var(--stage-accent);
  outline-offset: 2px;
}

/* ── Narrow ────────────────────────────────────────────────── */

@media (max-width: 900px) {
  .al-root {
    padding: 10px 12px 20px;
  }

  .al-shell {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
    min-height: 100%;
  }

  .al-side {
    padding: 14px 14px 12px;
    border-right: 0;
    border-bottom: 1px solid var(--rule);
  }

  .al-side-head {
    margin-bottom: 10px;
  }

  .al-list {
    flex: none;
    flex-direction: row;
    gap: 6px;
    padding: 2px 0 8px;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .al-item {
    flex: 0 0 156px;
    width: 156px;
    padding: 6px 7px;
  }

  .al-item-icon {
    width: 32px;
    height: 32px;
  }

  .al-side-foot {
    margin-top: 0;
    padding-top: 8px;
  }

  .al-back {
    width: auto;
  }

  .al-main {
    gap: 12px;
    padding: 14px 14px 16px;
  }

  .al-stage {
    flex: none;
    height: clamp(230px, 42vh, 360px);
  }

  .al-info {
    max-height: none;
    overflow: visible;
  }
}

@media (max-width: 520px) {
  .al-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .al-stat.is-threat {
    grid-column: 1 / -1;
  }

  .al-title {
    font-size: 22px;
  }

  .al-close {
    padding: 6px 8px;
    font-size: 9px;
  }
}
</style>
