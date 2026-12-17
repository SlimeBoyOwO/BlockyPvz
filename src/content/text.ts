// Bilingual display copy. Content definitions keep their canonical English
// names for ids, models and tests; everything shown to the player goes through
// the helpers in this file.
import { getLang, isZh } from '../core/i18n';
import { PLANT, CARD_PAGES } from './plants';
import { LEVELS } from './levels';
import { PLANT_ABOUT, ZOMBIE_ABOUT } from './almanac';

// ---------------------------------------------------------------- plants

const PLANT_NAME_ZH: Record<string, string> = {
  boomerang: '回旋镖',
  sniper: '狙击豌豆',
  bean: '打嗝豆',
  stack: '裂隙豆荚',
  split: '折返射手',
  frostmelon: '冰霜西瓜',
  reed: '闪电芦苇',
  pea: '豌豆射手',
  sun: '向日葵',
  wall: '坚果墙',
  potato: '土豆雷',
  ice: '冰山生菜',
  cherry: '樱桃炸弹',
  repeater: '双发射手',
  snowpea: '寒冰射手',
  chomp: '大嘴花',
  sunshroom: '阳光菇',
  puff: '小喷菇',
  fume: '大喷菇',
  scare: '胆小菇',
  sweet: '甜薯',
  hypno: '魅惑菇',
  icebomb: '寒冰菇',
  doom: '毁灭菇',
  gravebuster: '墓碑吞噬者',
  dragon: '烈焰花',
  coconut: '椰子炮',
  spike: '地刺',
  steelspike: '钢地刺',
  bonk: '菜问',
  cabbage: '卷心菜投手',
  kernel: '玉米投手',
  melon: '西瓜投手',
  gatling: '机枪射手',
  lily: '睡莲',
  squash: '窝瓜',
  threepeater: '三线射手',
  tallnut: '高坚果',
  kelp: '水草',
  jalapeno: '火爆辣椒',
  torchwood: '火炬树桩',
  seashroom: '海蘑菇',
  plantern: '路灯花',
  cactus: '仙人掌',
  blover: '三叶草',
  starfruit: '杨桃',
  pumpkin: '南瓜头',
  magnemush: '磁力菇',
  umbrella: '叶子保护伞',
  garlic: '大蒜',
  flowerpot: '花盆',
};

const PLANT_ABOUT_ZH: Record<string, string> = {
  boomerang: '掷出会折返的飞刃，沿途连续切过数只僵尸后飞回手中。',
  sniper: '远程精准射手。高速穿透豌豆造成 400 点伤害，之后每只僵尸递减 30%；每次射击前会显示红色激光瞄准线。',
  bean: '一次性陷阱。被啃食后释放眩晕毒雾，造成 1800 点伤害并持续 8 秒。',
  stack: '同一格最多可叠 5 个豆荚，每个豆荚让每轮齐射多发射一颗豌豆。',
  split: '双头射手，同时向前后射击，有时一轮齐射能命中两个方向。',
  frostmelon: '冰系西瓜投手，溅射能冻结并减速僵尸，还能熄灭火炬。',
  reed: '召唤连锁闪电，最多在 4 只僵尸之间跳跃，且无视纱门。',
  pea: '可靠的初始植物。只要所在行出现僵尸，就会发射一颗豌豆。',
  sun: '为花园积攒阳光，稳定产出 25 点阳光。记得把它种在后排。',
  wall: '顽固的路障，能扛下许多啃咬。价格便宜，足以替一行争取时间。',
  potato: '需要 12 秒布雷。指示灯亮起后，踩上来的下一只僵尸会被炸飞，造成 1800 点伤害。',
  ice: '免费的瞬间冻结。第一只碰到它的僵尸及附近所有僵尸会被冰封 10 秒。',
  cherry: '引信点燃的范围炸弹。短暂倒计时后炸清一大片圆形区域，造成 1800 点伤害。',
  repeater: '双管升级版豌豆射手。每轮齐射连续发射两颗豌豆。',
  snowpea: '发射冰霜豌豆，使僵尸减速，并能熄灭火炬。',
  chomp: '吞掉范围内第一只僵尸（无论是否披甲），之后需要咀嚼 18 秒，期间毫无防备。',
  sunshroom: '廉价的阳光生产者。起初很小，45 秒后长大，每次产出从 15 点提升到 25 点阳光。',
  puff: '免费的短程孢子射手。前期波次性价比极高，也适合填补空位。',
  fume: '向整行喷出长距离毒雾，伤害所有僵尸和墓碑，连护盾也能穿透。',
  scare: '有僵尸靠近两格以内就躲起来，等这一行安全后再钻出来喷孢子。',
  sweet: '把相邻行的僵尸拉到同一行并按住，任凭自己被啃食。',
  hypno: '长在茎上的精神控制。吃掉它的僵尸会被魅惑，转身攻击僵尸群。',
  icebomb: '瞬间冻结草坪上所有僵尸并熄灭火炬，连潜水的僵尸也会被冻住。',
  doom: '威力巨大的一次性爆炸。1.5 秒引信后造成 3000 点大范围伤害，并留下持续 5 分钟的 3x3 弹坑。',
  gravebuster: '慢慢吃掉脚下的墓碑，清除后消失。',
  dragon: '短程火焰花，灼烧正前方三行内的所有僵尸。',
  coconut: '点击发射重型椰子，装填需 15 秒。对目标造成 1500 点伤害，并在 3x3 范围内造成 750 点溅射伤害。',
  spike: '僵尸无法啃食的地刺，会伤害走过的僵尸。滚桶接触即会将其摧毁。',
  steelspike: '带装甲的地刺，伤害翻倍，最多可承受 9 个滚桶。',
  bonk: '快速近战植物，每 0.3 秒出拳攻击前方的僵尸和墓碑。',
  cabbage: '以弧线抛出卷心菜越过障碍，命中本行第一个目标。',
  kernel: '抛射玉米粒，四分之一概率抛出黄油，造成额外伤害并眩晕目标 4.5 秒。',
  melon: '抛出沉重的西瓜，造成 80 点伤害，并在落点周围溅射 40 点伤害。',
  gatling: '每 1.45 秒连发四颗豌豆。价格昂贵，但在有保护的行里是绝对主力。',
  lily: '把空泳池格变成可种植地块。只有水生植物能直接种在开阔水面上。',
  squash: '跳向附近的僵尸将其压扁，造成 1800 点伤害后消失。',
  threepeater: '每轮齐射向本行及上下相邻行各发射一颗豌豆。',
  tallnut: '高达 8000 点生命的巨墙，还能挡住撑杆僵尸、跳跳僵尸和海豚。',
  kelp: '把本格或相邻格的第一只僵尸拖入水底直接消灭。只能使用一次。',
  jalapeno: '1 秒引信后烧尽整行的所有僵尸，造成 1800 点伤害并融化冰道。',
  torchwood: '点燃穿过的豌豆，使其伤害翻倍并附带灼烧溅射；同时会融化寒冰豌豆。',
  seashroom: '免费的孢子射手，可以直接种在开阔水面上。射程短但非常便宜。',
  plantern: '照亮附近水域，让隐藏的潜水僵尸现形并可被攻击。',
  cactus: '发射高速尖刺，可穿透整行僵尸。',
  blover: '一阵风就能吹走场上所有空中僵尸，并驱散夜雾 30 秒。',
  starfruit: '以十字方向发射五颗星弹，同时覆盖多个方向的来敌。',
  pumpkin: '套在另一株植物外层的 4000 点生命外壳，先替里面的植物承受啃咬。',
  magnemush: '吸走附近僵尸的金属头盔和盾牌，扯掉跳跳杆，没收扛着或架在植物上的梯子，还能拔掉撑伞绅士的伞；之后需要时间消化。',
  umbrella: '伞盖能扇走空中的僵尸，并拍落 5x5 范围内的篮球。',
  garlic: '啃食它的僵尸会被转移到相邻一行，为花园其他部分争取时间。',
  flowerpot: '在屋顶种植必需的花盆。所有屋顶植物都必须种在花盆里。',
};

export function plantName(id: string): string {
  if (isZh()) return PLANT_NAME_ZH[id] || PLANT[id]?.name || id.toUpperCase();
  return PLANT[id]?.name || id.toUpperCase();
}

export function plantAbout(id: string): string {
  if (isZh()) return PLANT_ABOUT_ZH[id] || '';
  return PLANT_ABOUT[id] || '';
}

// ---------------------------------------------------------------- zombies

interface ZombieText {
  name: string;
  desc: string;
}

const ZOMBIE_ZH: Record<string, ZombieText> = {
  slab: { name: '砂岩板', desc: '一块当作活体掩体的厚重砂岩板。石板会以相连的跨行编队出现。' },
  piano: { name: '钢琴僵尸', desc: '推着立式钢琴缓慢前进的钢琴师，钢琴会碾碎植物。它的音乐会让附近的僵尸跳舞并换行。' },
  flock: { name: '养鸡人', desc: '养鸡人。受到第一次攻击时会放出动作迅速的小鸡，冲向相邻行。' },
  chick: { name: '小鸡', desc: '养鸡人放出的小鸡，个头小、速度快。生命很低，但很容易溜过防线。' },
  miner: { name: '矿工僵尸', desc: '在草坪下方挖到远端，钻出来时处于眩晕状态，然后从后方倒着穿过花园。' },
  bull: { name: '公牛骑手', desc: '驮着小鬼冲锋的公牛。把小鬼扔过遇到的第一株植物后就会减速。' },
  revolver: { name: '神枪手', desc: '叼着雪茄、戴着宽檐帽、披着条纹披肩的神枪手。每 10 秒停下一次，用红色准星标记最多 8 株植物，5 秒后每秒射出一枪，每枪造成 150 点伤害。' },
  carthelm: { name: '矿车盔僵尸', desc: '戴着桶帽的壮汉，把沉重的矿车当护甲。' },
  pirate: { name: '海盗登船者', desc: '从水面上荡到你的船上；每十次有一次会失手掉进海里。' },
  gull: { name: '海鸥', desc: '低空掠过甲板的海鸥坐骑，无视地刺。' },
  impcannon: { name: '小鬼炮', desc: '停在开阔海面上，用大炮把小鬼抛到你的船上。' },
  barrel: { name: '滚桶', desc: '推着一只 600 点生命的滚桶当盾牌。滚桶破碎后，小鬼会弹向相邻行。' },
  imp: { name: '小鬼', desc: '被抛过防线的小个子快跑小鬼。三叶草和叶子保护伞能把它吹飞。' },
  barrelhelm: { name: '木桶盔僵尸', desc: '头戴沉重橡木桶当头盔的结实僵尸。' },
  giant: { name: '巨人', desc: '巨大的巨人，直接把植物砸成灰而不是啃食。生命极高。' },
  dolphin: { name: '海豚骑士', desc: '骑着机械海豚横穿泳池，并跃过遇到的第一株植物。高坚果能挡住它的跳跃。' },
  diver: { name: '潜水僵尸', desc: '在水下潜行，攻击前无法看见。路灯花能照出它；水草和火爆辣椒仍然能攻击到它。' },
  brickhelm: { name: '砖盔僵尸', desc: '戴砖盔的僵尸；沉重的砖石头盔能吸收大量伤害。' },
  icecar: { name: '冰车僵尸', desc: '碾平沿途植物的冰车，身后留下冰道。火爆辣椒能融化冰道。' },
  basic: { name: '普通僵尸', desc: '普通僵尸。行动缓慢、没有护甲，持续发射豌豆就能轻松拦住。' },
  cone: { name: '路障僵尸', desc: '头上顶着路障，能多承受 370 点伤害后才会露出本体。' },
  bucket: { name: '铁桶僵尸', desc: '铁桶提供 1100 点护甲，磁力菇可以直接把它吸走。' },
  pole: { name: '撑杆僵尸', desc: '快速冲进来，撑杆跃过本行第一株植物后减速跛行。高坚果能挡住它。' },
  torch: { name: '火炬僵尸', desc: '手里的火炬一口就能烧掉被它咬到的植物。冰系攻击和寒冰菇能熄灭它。' },
  paper: { name: '读报僵尸', desc: '举着报纸当正面护盾。报纸被撕碎后，僵尸会进入狂暴的快速状态。' },
  door: { name: '纱门僵尸', desc: '扛着纱门，挡住来自正面的直线射击。抛射和毒雾可以绕过或穿透它。' },
  football: { name: '橄榄球僵尸', desc: '速度快、护具厚重，头盔有 900 点生命。磁力菇能把头盔整个吸走。' },
  skeleton: { name: '骷髅', desc: '从墓地爬出的脆弱快骷髅。生命不高，但脚下很快。' },
  dog: { name: '胡狼', desc: '胡狼驯养者，会停下来从远处向植物投掷骨头。' },
  necro: { name: '死灵法师', desc: '待在墓碑附近，从墓碑里召唤骷髅和普通僵尸。墓碑吞噬者能切断它的兵源。' },
  dancer: { name: '舞王僵尸', desc: '跳起舞来召唤伴舞，并带着整队僵尸在各行之间换位。' },
  backup: { name: '伴舞僵尸', desc: '被召唤出来的伴舞，会跟着领舞在各行呼应。只会在舞王出现时登场。' },
  ra: { name: '偷阳僵尸', desc: '拿着太阳权杖，从草坪上偷走阳光。被击败时会吐出偷走的阳光。' },
  pharaoh: { name: '法老', desc: '戴着金色面具的木乃伊法老，拥有 1600 点护甲。' },
  balloon: { name: '气球僵尸', desc: '以双倍速度飘过你的植物。打爆气球能让它落地并减速一半。' },
  clown: { name: '小丑僵尸', desc: '带着一个玩偶匣，随机 10-35 秒后或在到达房子时爆炸，炸毁 3x3 范围。' },
  pogo: { name: '跳跳僵尸', desc: '在草坪上蹦跳前进，跃过植物。高坚果能挡住它；磁力菇能偷走跳跳杆。' },
  knight: { name: '骑士僵尸', desc: '重装骑士，头盔有 2000 点生命。行动缓慢，但极难击倒。' },
  joust: { name: '骑枪骑士', desc: '高速冲锋的骑枪骑士。撞上的第一株植物会被碾碎，骑手随即被甩飞。' },
  ladder: { name: '梯子僵尸', desc: '把梯子当盾牌，随后会把它架在任何生命超过 1800 的植物上，让普通僵尸翻过去。' },
  bungee: { name: '蹦极僵尸', desc: '从天而降落在随机一株植物上，5 秒后把它拽走。叶子保护伞能挡住抓取。' },
  basketball: { name: '篮球车', desc: '停在房子附近，向最后排的植物投出 35 个篮球，然后沿着这一行碾压一切。' },
  gentleman: { name: '撑伞绅士', desc: '衣冠楚楚的僵尸，手里的伞能拍落打向自己和附近同伴的抛射物。直线射手无视它。' },
};

export function zombieInfo(id: string): { name: string; desc: string; weak: string[] } {
  const about = ZOMBIE_ABOUT[id];
  const weak = about?.weak || [];
  if (isZh()) {
    const z = ZOMBIE_ZH[id];
    if (z) return { name: z.name, desc: z.desc, weak };
    return { name: id.toUpperCase(), desc: '', weak };
  }
  return { name: about?.name || id.toUpperCase(), desc: about?.desc || '', weak };
}

// ---------------------------------------------------------------- levels

const LEVEL_NAME_ZH = ['白天', '黑夜', '埃及', '泳池', '海盗港', '西部', '夜泳池', '屋顶', '音乐城'];
const LEVEL_TITLE_ZH = ['草坪在等待', '夜色草坪', '沙漠草坪', '后院泳池', '海盗港口', '荒尘边境', '月光泳池', '瓦片屋顶', '午夜试音'];
const LEVEL_WIN_ZH = ['草坪守住了', '黑夜守住了', '埃及守住了', '泳池守住了', '海盗港守住了', '小镇得救了', '月夜泳池守住了', '屋顶守住了', '安可！'];
const LEVEL_RISE_ZH = ['黎明', '夜幕降临', '黄沙升起', '泳池注水', '全员甲板集合', '正午将至', '月光洒在水面', '登上屋顶', '灯光亮起'];
const LEVEL_NEXT_ZH = ['黑夜', '埃及', '白天', '海盗港', '西部', '白天', '白天', '音乐城', '白天'];

function levelAt(level: number) {
  return LEVELS[((level | 0) % LEVELS.length + LEVELS.length) % LEVELS.length];
}

function levelIndex(level: number) {
  return ((level | 0) % LEVELS.length + LEVELS.length) % LEVELS.length;
}

export function levelNameText(level: number): string {
  const i = levelIndex(level);
  if (isZh()) return LEVEL_NAME_ZH[i] || levelAt(level).name;
  return levelAt(level).name;
}

export function levelTitle(level: number): string {
  const i = levelIndex(level);
  if (isZh()) return LEVEL_TITLE_ZH[i] || levelAt(level).title;
  return levelAt(level).title;
}

export function levelWin(level: number): string {
  const i = levelIndex(level);
  if (isZh()) return LEVEL_WIN_ZH[i] || levelAt(level).win;
  return levelAt(level).win;
}

export function levelRise(level: number): string {
  const i = levelIndex(level);
  if (isZh()) return LEVEL_RISE_ZH[i] || '黎明';
  return LEVELS[i]?.rise || 'DAWN';
}

export function levelNextText(level: number): string {
  const i = levelIndex(level);
  if (isZh()) return LEVEL_NEXT_ZH[i] || levelAt(level).next;
  return levelAt(level).next;
}

export function waveText(level: number, wave: number): string {
  if (!wave) return t('ready');
  if (isZh()) return level ? `${levelNameText(level)} 第 ${wave} 波` : `第 ${wave} 波`;
  return (level ? levelAt(level).name : 'WAVE') + ' ' + wave;
}

const PAGE_NAME_ZH = ['白天', '黑夜', '埃及', '泳池', '海盗港', '西部', '月夜泳池', '屋顶'];

export function pageLabel(page: number): string {
  const i = ((page | 0) % CARD_PAGES.length + CARD_PAGES.length) % CARD_PAGES.length;
  if (isZh()) return PAGE_NAME_ZH[i] || CARD_PAGES[i]?.label || '';
  return CARD_PAGES[i]?.label || '';
}

const SPECIAL_ZH: Record<string, string> = {
  'sports-day': '僵尸运动会！',
  'night-dancer': '暗夜舞者！',
  sandstorm: '沙尘暴！',
  'pool-party': '泳池派对！',
  'all-aboard': '全员登船！',
  'flock-frenzy': '鸡群暴走！',
  'pool-dance-party': '泳池热舞派对！',
  'air-raid': '空袭警报！',
};

export function specialTitle(id: string, fallback = ''): string {
  if (isZh()) return SPECIAL_ZH[id] || fallback;
  return fallback;
}

// Internal ids stay easy/normal/hard/lunatic; only the displayed names shifted.
const DIFFICULTY_NAMES: Record<string, { zh: string; en: string }> = {
  easy: { zh: '普通', en: 'NORMAL' },
  normal: { zh: '进阶', en: 'ADVANCED' },
  hard: { zh: '困难', en: 'HARD' },
  lunatic: { zh: '疯狂', en: 'LUNATIC' },
};

export function difficultyText(d: string): string {
  const name = DIFFICULTY_NAMES[d];
  if (name) return isZh() ? name.zh : name.en;
  return isZh() ? d : String(d).toUpperCase();
}

// ---------------------------------------------------------------- menu cards

interface MenuCardText {
  blurb: string;
  roster: string;
  page: string;
}

const MENU_CARDS_EN: MenuCardText[] = [
  {
    blurb: 'A sunlit lawn. Peashooters, wall-nuts and a very hungry chomper.',
    roster: 'Walkers, coneheads, buckets pole vaulters and torch bearers.',
    page: 'P1 · Day plants. Every seed page stays available.',
  },
  {
    blurb: 'Moonlight, mushrooms and gravestones. The dead bring readers and screen doors.',
    roster: 'Skeletons, jackals, necromancers, football and dance crews.',
    page: 'P2 · Mushrooms. Every seed page stays available.',
  },
  {
    blurb: 'Sand, pyramids and linen-wrapped walkers. The pults arc over the front line.',
    roster: 'Mummies, jackals, necromancers, sun thieves and armored pharaohs.',
    page: 'P3 · Use returning boomerangs against the stone wall that arrives on wave 5.',
  },
  {
    blurb: 'A still backyard pool. Lily pads turn the open water into plantable ground; the uninvited guests bring their own swim rings.',
    roster: 'Newspapers on wave 8, ice crawlers on 9, brick helmets and dancers on 11, giants on 13.',
    page: 'P4 · Pool plants: lily pads, squash, three-peater, tall-nut, kelp, jalapeño and torchwood.',
  },
  {
    blurb: 'Two ships, six boarding lanes. Plant on either deck. Open sea cannot support even a lily pad.',
    roster: 'Barrel helmets join the boarders on wave 11. Shark-carrying giants arrive on wave 13.',
    page: 'P5 · Harbor plants. The first ten columns are your ship.',
  },
  {
    blurb: 'Drag loaded carts along the tracks to switch lanes. Bare rails cannot be planted.',
    roster: 'Torches on wave 6, gunslingers and bulls on 9, cart helmets on 11 and giants on 13.',
    page: 'P6 · Frontier plants. Chain lightning through a flock or freeze a crowded lane.',
  },
  {
    blurb: 'The pool after sundown. Mushrooms hold the banks while balloons, jesters and knights cross the water.',
    roster: 'Balloons on wave 4, jesters on 5, pogo riders on 6, footballs on 7, dancers and knights on 9, lancers on 11.',
    page: 'P7 · Night pool plants: sun-shroom, lily pad, puff-shroom, sea-shroom, plantern, cactus, blover, starfruit, pumpkin, magnet-shroom and kelp.',
  },
  {
    blurb: 'A steep tiled rooftop. Flat shots break against the stepped slope, so lobbed pults and flower pots rule the tiles.',
    roster: 'Ladders on wave 5, jesters and umbrella gentlemen on 6, footballs on 7, bungee jumpers on 8, basketball carts and giants on 10, pole vaulters on 12.',
    page: 'P8 · Roof plants: sunflower, flower pot, cabbage-pult, kernel-pult, melon-pult, winter melon, cherry bomb, starfruit, bonk choy, wall-nut, jalapeño, ice-shroom, magnet-shroom, umbrella leaf, garlic, squash and potato mine.',
  },
  {
    blurb: 'Take the neon dance floor under the city lights. Watch the wings for the next act.',
    roster: 'Pole vaulters on wave 4, dancers on 5 and football players on 7.',
    page: 'P1 · Day plants. Plant directly on the dance floor.',
  },
];

const MENU_CARDS_ZH: MenuCardText[] = [
  {
    blurb: '阳光明媚的草坪。豌豆射手、坚果墙，还有一株饥肠辘辘的大嘴花。',
    roster: '普通僵尸、路障僵尸、铁桶僵尸、撑杆僵尸和火炬僵尸。',
    page: 'P1 · 白天卡组。所有卡组随时都能切换。',
  },
  {
    blurb: '月光、蘑菇与墓碑。亡者带来了读报僵尸和纱门僵尸。',
    roster: '骷髅、胡狼、死灵法师、橄榄球僵尸和舞者。',
    page: 'P2 · 蘑菇卡组。所有卡组随时都能切换。',
  },
  {
    blurb: '黄沙、金字塔与裹着亚麻布的行尸。投手可以越过前线抛射。',
    roster: '木乃伊、胡狼、死灵法师、偷阳僵尸和重甲法老。',
    page: 'P3 · 第 5 波会来一堵石板墙，用回旋镖对付它。',
  },
  {
    blurb: '平静的后院泳池。睡莲让开阔水面也能种植，不速之客们自带游泳圈。',
    roster: '第 8 波读报僵尸，第 9 波冰车，第 11 波砖盔僵尸和舞者，第 13 波巨人。',
    page: 'P4 · 泳池卡组：睡莲、窝瓜、三线射手、高坚果、水草、火爆辣椒和火炬树桩。',
  },
  {
    blurb: '两艘船，六条登船通道。两块甲板都能种植，开阔海面连睡莲都放不下。',
    roster: '第 11 波木桶盔僵尸加入登船队伍，第 13 波出现巨人。',
    page: 'P5 · 海盗港卡组。前 10 列是你的船。',
  },
  {
    blurb: '沿着轨道拖动矿车来换行。光秃秃的铁轨上不能种植。',
    roster: '第 6 波火炬僵尸，第 9 波神枪手和公牛，第 11 波矿车盔僵尸，第 13 波巨人。',
    page: 'P6 · 西部卡组。用连锁闪电穿透鸡群，或者冻住拥挤的一行。',
  },
  {
    blurb: '日落后的泳池。蘑菇守住岸边，气球、小丑和骑士正横渡水面。',
    roster: '第 4 波气球，第 5 波小丑，第 6 波跳跳僵尸，第 7 波橄榄球，第 9 波舞者和骑士，第 11 波骑枪骑士。',
    page: 'P7 · 月夜泳池卡组：阳光菇、睡莲、小喷菇、海蘑菇、路灯花、仙人掌、三叶草、杨桃、南瓜头、磁力菇和水草。',
  },
  {
    blurb: '陡峭的瓦片屋顶。平射会被坡面挡下，抛射投手和花盆才是主角。',
    roster: '第 5 波梯子，第 6 波小丑和撑伞绅士，第 7 波橄榄球，第 8 波蹦极，第 10 波篮球车和巨人，第 12 波撑杆。',
    page: 'P8 · 屋顶卡组：向日葵、花盆、卷心菜投手、玉米投手、西瓜投手、冰霜西瓜、樱桃炸弹、杨桃、菜问、坚果墙、火爆辣椒、寒冰菇、磁力菇、叶子保护伞、大蒜、窝瓜和土豆雷。',
  },
  {
    blurb: '在城市灯光下踏上霓虹舞池。留意舞台两侧，下一幕随时开演。',
    roster: '第 4 波撑杆，第 5 波舞者，第 7 波橄榄球。',
    page: 'P1 · 白天卡组。直接种在舞池上。',
  },
];

export function menuCard(level: number): MenuCardText {
  const i = levelIndex(level);
  return (isZh() ? MENU_CARDS_ZH : MENU_CARDS_EN)[i] || (isZh() ? MENU_CARDS_ZH : MENU_CARDS_EN)[0];
}

// ---------------------------------------------------------------- UI strings

const EN = {
  // menu
  almanac: 'ALMANAC',
  ready: 'READY',
  kicker: 'A TINY 3D GARDEN DEFENCE',
  lawns: 'LAWNS',
  best: 'BEST',
  soundOn: 'SOUND ON',
  soundOff: 'SOUND OFF',
  briefing: 'BRIEFING',
  horde: 'The horde',
  garden: 'Your garden',
  job: 'The job',
  jobHarbor: 'Defend your ship for {n} waves.',
  jobDefault: 'Survive {n} waves and keep the house standing.',
  bestRecord: 'BEST RECORD',
  thisLawn: 'This lawn',
  bestHas: 'Your best run on this lawn so far.',
  bestNone: 'No run recorded on this lawn yet.',
  waveOf: 'WAVE {a} / {b}',
  difficultyAria: 'Difficulty',
  startLawn: 'ENTER THE LAWN',
  startHarbor: 'BOARD THE SHIP',
  startWest: 'RIDE INTO TOWN',
  startPoolnight: 'ENTER THE NIGHT POOL',
  startRoof: 'CLIMB THE ROOF',
  startMusic: 'TAKE THE STAGE',
  startSub: '{name} · {n} WAVES',
  menuNote: 'Click a seed packet, then a lawn tile. Suns fall from the sky; click them.',
  chooseLawn: 'Choose a lawn',
  switchLang: '中文',
  sandbox: 'SANDBOX',
  sandboxTip: 'Unlocks next wave, infinite sun, no cooldown and free seed pages in a level.',
  // almanac
  almanacTitle: 'ALMANAC',
  almanacSub: 'GARDEN FIELD GUIDE',
  plantsTab: 'PLANTS',
  zombiesTab: 'ZOMBIES',
  allPlants: 'All plants',
  allZombies: 'All zombies',
  backToLawns: 'BACK TO LAWNS',
  plantTag: 'PLANT',
  zombieTag: 'ZOMBIE',
  closeEsc: 'ESC · CLOSE',
  livePlant: 'LIVE PLANT MODEL',
  liveZombie: 'LIVE ZOMBIE MODEL',
  health: 'HEALTH',
  sunCost: 'SUN COST',
  cooldown: 'COOLDOWN',
  armor: 'ARMOR',
  difficultyFactor: 'DIFFICULTY FACTOR',
  about: 'ABOUT',
  weaknessPlants: 'WEAKNESS PLANTS',
  listSun: '{cost} sun · {cd}s cooldown',
  listHp: 'HP {hp}',
  listArmor: 'Armor {armor}',
  viewPlant: 'View {name}',
  threatTip: 'Difficulty factor {n}',
  categoryAria: 'Almanac category',
  seconds: 's',
  // HUD
  stage1: 'READY',
  stage2: 'SET',
  stage3: 'PLANT!',
  finalWave: 'FINAL WAVE!',
  hugeWave: 'A HUGE WAVE OF ZOMBIES IS APPROACHING!',
  clear: 'CLEAR',
  dig: 'DIG',
  digTip: 'B · DIG UP A PLANT',
  won: 'WON',
  overHouse: 'HOUSE OVERRUN',
  overShip: 'SHIP OVERRUN',
  overRoof: 'ROOF OVERRUN',
  lostLawn: 'THE LAWN IS LOST',
  lostShip: 'THE SHIP IS LOST',
  winSub: 'ALL {n} {name} WAVES SURVIVED',
  waveBest: 'WAVE {w} · BEST {b}',
  bestPlain: 'BEST {n}',
  capNext: 'N OR CLICK',
  capRestart: 'R OR CLICK',
  restart: 'RESTART',
  paused: 'PAUSED',
  pauseHint: 'ESC / P RESUME · PLANT WHILE PAUSED',
  pauseTip: 'PAUSE · ESC / P',
  resumeTip: 'RESUME · ESC / P',
  fullscreen: 'FULLSCREEN',
  exitFullscreen: 'EXIT FULLSCREEN',
  fullscreenUnavail: 'FULLSCREEN UNAVAILABLE',
  soundOffHud: 'SOUND OFF',
  tipCard: '{name} · {cost} SUN',
  goNextLevel: 'GO TO THE {name} LEVEL',
  pageChip: 'P{n} {name}',
  pageTip: 'SEED PAGE {n} · {name} PLANTS · TAB',
  musicOn: 'MUSIC ON',
  musicOff: 'MUSIC OFF',
  sunOn: 'INFINITE SUN ON',
  sunOff: 'INFINITE SUN OFF',
  nextWave: 'NEXT WAVE',
  lookOn: 'LOOK ON · DRAG ROTATES · ZOOM UNLOCKED',
  lookOff: 'LOOK OFF · DRAG AND ZOOM LOCKED',
  resetView: 'RESET THE VIEW',
  zoomIn: 'ZOOM IN',
  zoomOut: 'ZOOM OUT',
  zoomLocked: 'TURN ON LOOK TO UNLOCK ZOOM',
  hintWest: 'DRAG CARTS TO MOVE PLANTS ALONG RAILS',
  hintHarbor: 'PLANT ON DECK · KEEP OFF THE SEA',
  hintRoof: 'PLANT ON FLOWER POTS · LOB OVER THE SLOPE',
  hintTilesTouch: 'TAP A SEED, THEN A LAWN TILE',
  hintTiles: 'CLICK A SEED, THEN A LAWN TILE',
  hintHarbor2: 'BOARDING ROWS 3-5 AND 7-9',
  hintTouch2: 'TAP THE SUNS · DEFEND THE HOUSE',
  hintMouse2: 'COLLECT SUN · ESC PAUSE · M MUTE · O LOOK',
  hintTouch3: 'TAP LOOK TO UNLOCK DRAG AND PINCH-ZOOM',
  hintMouse3: 'O UNLOCKS LOOK AND ZOOM · 0 RESETS',
  langTip: 'SWITCH LANGUAGE',
  sandboxShort: 'SANDBOX',
  sandboxOnly: 'AVAILABLE IN SANDBOX MODE',
  cdOn: 'NO COOLDOWN ON',
  cdOff: 'NO COOLDOWN OFF',
  pagePick: 'CHOOSE A SEED PAGE · TAB CYCLES',
  rotateTitle: 'ROTATE YOUR PHONE TO LANDSCAPE',
  rotateSub: 'TURN THE SCREEN SIDEWAYS TO PLAY',
};

type StrKey = keyof typeof EN;

const ZH: Record<StrKey, string> = {
  almanac: '图鉴',
  ready: '就绪',
  kicker: '迷你 3D 花园塔防',
  lawns: '草坪',
  best: '最佳',
  soundOn: '音效：开',
  soundOff: '音效：关',
  briefing: '任务简报',
  horde: '僵尸潮',
  garden: '你的植物',
  job: '目标',
  jobHarbor: '守住船只，撑过 {n} 波。',
  jobDefault: '撑过 {n} 波，守住房子。',
  bestRecord: '最佳纪录',
  thisLawn: '本关',
  bestHas: '这是你在本关的最好成绩。',
  bestNone: '本关还没有通关记录。',
  waveOf: '第 {a} / {b} 波',
  difficultyAria: '难度',
  startLawn: '进入草坪',
  startHarbor: '登船迎战',
  startWest: '驰骋西部',
  startPoolnight: '进入月夜泳池',
  startRoof: '登上屋顶',
  startMusic: '登台演出',
  startSub: '{name} · {n} 波',
  menuNote: '先点一张种子卡，再点草坪地块。阳光会从天上落下，点一下就能收集。',
  chooseLawn: '选择草坪',
  switchLang: 'ENGLISH',
  sandbox: '沙盒模式',
  sandboxTip: '开启后关卡内可用下一波、无限阳光、无冷却和自由切换卡组。',
  almanacTitle: '图鉴',
  almanacSub: '植物与僵尸指南',
  plantsTab: '植物',
  zombiesTab: '僵尸',
  allPlants: '全部植物',
  allZombies: '全部僵尸',
  backToLawns: '返回草坪',
  plantTag: '植物',
  zombieTag: '僵尸',
  closeEsc: 'ESC · 关闭',
  livePlant: '植物实时模型',
  liveZombie: '僵尸实时模型',
  health: '生命',
  sunCost: '阳光消耗',
  cooldown: '冷却',
  armor: '护甲',
  difficultyFactor: '难度系数',
  about: '简介',
  weaknessPlants: '克制植物',
  listSun: '{cost} 阳光 · 冷却 {cd} 秒',
  listHp: '生命 {hp}',
  listArmor: '护甲 {armor}',
  viewPlant: '查看{name}',
  threatTip: '难度系数 {n}',
  categoryAria: '图鉴分类',
  seconds: '秒',
  stage1: '准备',
  stage2: '安放',
  stage3: '种植！',
  finalWave: '最后一波！',
  hugeWave: '一大波僵尸正在接近！',
  clear: '通关',
  dig: '铲',
  digTip: 'B · 铲除植物',
  won: '通关',
  overHouse: '房子沦陷',
  overShip: '船只沦陷',
  overRoof: '屋顶沦陷',
  lostLawn: '草坪失守',
  lostShip: '船只失守',
  winSub: '守住了{name}全部 {n} 波',
  waveBest: '第 {w} 波 · 最佳 {b}',
  bestPlain: '最佳 {n}',
  capNext: 'N 或点击',
  capRestart: 'R 或点击',
  restart: '重新开始',
  paused: '暂停',
  pauseHint: 'ESC / P 继续 · 暂停时也能种植',
  pauseTip: '暂停 · ESC / P',
  resumeTip: '继续 · ESC / P',
  fullscreen: '全屏',
  exitFullscreen: '退出全屏',
  fullscreenUnavail: '当前环境不支持全屏',
  soundOffHud: '静音',
  tipCard: '{name} · {cost} 阳光',
  goNextLevel: '前往下一关：{name}',
  pageChip: '卡组{n} {name}',
  pageTip: '卡组 {n} · {name}植物 · TAB 切换',
  musicOn: '音乐：开',
  musicOff: '音乐：关',
  sunOn: '无限阳光：开',
  sunOff: '无限阳光：关',
  nextWave: '下一波',
  lookOn: '旋转视角：开 · 拖动旋转 · 缩放已解锁',
  lookOff: '旋转视角：关 · 拖动与缩放已锁定',
  resetView: '重置视角',
  zoomIn: '放大',
  zoomOut: '缩小',
  zoomLocked: '开启旋转视角后可缩放',
  hintWest: '拖动矿车，沿轨道移动植物',
  hintHarbor: '在甲板上种植 · 别种到海里',
  hintRoof: '先种花盆 · 用抛射越过屋顶',
  hintTilesTouch: '点选种子，再点草坪地块',
  hintTiles: '点选种子，再点草坪地块',
  hintHarbor2: '僵尸从第 3-5、7-9 行登船',
  hintTouch2: '点击阳光 · 保卫房子',
  hintMouse2: '收集阳光 · ESC 暂停 · M 静音 · O 视角',
  hintTouch3: '开启旋转视角后可拖动旋转与缩放',
  hintMouse3: '按 O 开启旋转后可缩放 · 0 重置',
  langTip: '切换语言',
  sandboxShort: '沙盒',
  sandboxOnly: '沙盒模式下可用',
  cdOn: '无冷却：开',
  cdOff: '无冷却：关',
  pagePick: '选择卡组 · TAB 切换',
  rotateTitle: '请旋转手机横屏游玩',
  rotateSub: '横屏体验更佳',
};

export type { StrKey };

export function t(key: StrKey): string {
  return (getLang() === 'zh' ? ZH : EN)[key];
}

export function tf(key: StrKey, params: Record<string, string | number>): string {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (params[k] === undefined ? m : String(params[k])));
}
