<div align="center">

<img src="docs/pics/logo.png" width="720" alt="Plants vs. Zombies Blocky" />

[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r170-111111?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](https://github.com/SlimeBoyOwO/BlockyPvz/pulls)

**Plants vs. Zombies Blocky — 用体素方块搭出来的 3D 花园塔防**

一栋房子、一片 10×18 的草坪，九个世界在单个 HTML 文件里轮番升起。

[🌱 项目介绍](#-项目介绍) · [✨ 核心功能](#-核心功能) · [📸 实机画面](#-实机画面) · [🚀 快速上手](#-快速上手指南) · [🌐 English](README.en.md)

</div>

---

## 🌱 项目介绍

**Plants vs. Zombies Blocky** 是一个致敬《植物大战僵尸》的体素方块风格 3D 塔防游戏。花园、植物、僵尸和场景全部由方块模型搭成，画面是一块双线草坪上的微缩立体沙盘，镜头可以自由缩放、平移和旋转。

整个游戏使用 **Vite + TypeScript + three.js** 开发，主菜单与图鉴使用 **Vue 3**，音频全部由 **Web Audio** 实时合成。构建产物是一个自包含的 `index.html`：双击即可通过 `file://` 打开，不需要服务器、网络或任何外部资源。

当前版本包含 **9 个世界、51 种植物、43 种僵尸 / 召唤物**，支持四档难度、中英双语、沙盒模式、图鉴和移动端触控。

AI 使用：DeepSeek、GPT 6.3 Astra

---

## ✨ 核心功能

1. 🌱 **体素方块花园**：10 行 × 18 列的草坪放在一块悬浮的立体地块上，植物、僵尸、房屋、围栏、树木、荷塘等全部使用方块风格建模，连僵尸的护甲与配饰都有独立模型。
2. 🗺️ **九个世界轮番升起**：白天、黑夜、埃及、泳池、海盗港、西部、夜泳池、屋顶、音乐城。切换世界时地形会碎裂、沉入黑暗，再带着尘土与震动重新升起。
3. 🌻 **51 种植物、8 套卡组**：豌豆射手、投手、蘑菇、大嘴花、地刺、火炬树桩，以及西部矿车、海盗港椰子炮、夜泳池路灯花 / 三叶草 / 磁力菇、屋顶花盆 / 叶子保护伞 / 大蒜等专属植物。
4. 🧟 **43 种僵尸与召唤物**：路障、铁桶、撑杆、读报、纱门、舞王、死灵法师、法老；海盗登船者、小鬼炮、巨人；钢琴师、矿工、神枪手、公牛；气球、小丑、骑士、骑枪骑士；梯子、蹦极、篮球车、撑伞绅士等。
5. 🌊 **每张地图都有新机制**：泳池水路只能种睡莲或水生植物；海盗港在甲板上布防、海面不可种植；西部需要拖动矿车沿轨道换行；屋顶必须种在花盆里、平射会被坡面挡下；音乐城是霓虹舞池夜景。
6. 🎚️ **四档难度与编队波次**：普通 / 进阶 / 困难 / 疯狂对应 1 / 1.5 / 2 / 2.5 倍预算。波次按世界解锁表与预算随机抽取，保证新僵尸登场；还会触发特殊编队（如跨行砂岩板墙）与特殊事件（僵尸运动会、沙尘暴、泳池派对、空袭警报等）。
7. 🧪 **沙盒模式**：主菜单右上角一键开启，关卡内可使用“下一波”“无限阳光”“无冷却”，并自由切换任意卡组；普通模式固定使用世界默认卡组。
8. 📖 **图鉴**：植物与僵尸双分类图鉴，带实时 3D 模型预览、阳光花费、冷却、生命、护甲、威胁预算和克制植物推荐。
9. 🌐 **中英双语**：默认中文，主菜单与 HUD 均可一键切换，并记住语言选择；`#lang=en` / `#lang=zh` 可临时覆盖。
10. 🎵 **实时合成音频**：种植、射击、爆炸、啃咬、铃声等音效全部由 Web Audio 合成；白天关卡有逐步增强的背景音乐，西部钢琴僵尸会弹奏钢琴，小丑僵尸带着八音盒旋律。
11. 🎥 **自由的镜头与移动端适配**：支持缩放、平移、旋转视角（默认锁定，按 `O` 或点击视角按钮开启）、全屏与重置；触控屏支持双指缩放、拖动平移与横屏提示，暂停时仍可种植、铲除和收集阳光。
12. 💾 **单文件离线运行**：`index.html` 内置全部脚本、样式、贴图与模型数据，无需安装、无需联网，最佳波次、语言与静音设置保存在浏览器 `localStorage` 中。

---

## 🗺️ 世界一览

| 世界              | 波数 | 默认卡组    | 特色                                                       |
| ----------------- | ---- | ----------- | ---------------------------------------------------------- |
| 白天 DAY          | 10   | P1 白天     | 阳光草坪、普通 / 路障 / 铁桶 / 撑杆 / 火炬僵尸             |
| 黑夜 NIGHT        | 10   | P2 蘑菇     | 墓碑、黑夜灯光，读报 / 纱门 / 舞王 / 橄榄球                |
| 埃及 EGYPT        | 10   | P3 埃及     | 沙地、金字塔、胡狼、死灵法师、偷阳僵尸、法老与砂岩板       |
| 泳池 POOL         | 15   | P4 泳池     | 中间四行水路，潜水 / 海豚骑士 / 冰车 / 巨人                |
| 海盗港 HARBOR     | 15   | P5 海盗港   | 两块甲板与六条登船通道，海盗 / 海鸥 / 滚桶 / 小鬼炮 / 巨人 |
| 西部 WEST         | 15   | P6 西部     | 铁轨与矿车换行，养鸡人 / 钢琴僵尸 / 矿工 / 神枪手 / 公牛   |
| 夜泳池 NIGHT POOL | 15   | P7 月夜泳池 | 夜间泳池与夜雾，气球 / 小丑 / 跳跳 / 骑士 / 骑枪骑士       |
| 屋顶 ROOF         | 20   | P8 屋顶     | 陡峭瓦顶与花盆，梯子 / 蹦极 / 篮球车 / 撑伞绅士            |
| 音乐城 MUSIC CITY | 15   | P1 白天     | 霓虹舞池夜景，舞王与橄榄球僵尸压轴（没做完）               |

---

## 📸 实机画面

<table width="100%">
  <tr>
    <td align="center" width="50%">
      <img src="docs/pics/menu.png" width="100%" style="border-radius: 8px;" alt="主菜单" />
      <h4>🏠 主菜单：九个世界、难度、沙盒与图鉴</h4>
    </td>
    <td align="center" width="50%">
      <img src="docs/pics/gameplay.png" width="100%" style="border-radius: 8px;" alt="白天关卡" />
      <h4>🌻 白天草坪：种植、收集阳光、抵御尸潮</h4>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/pics/world-egypt.png" width="100%" style="border-radius: 8px;" alt="埃及世界" />
      <h4>🏜️ 埃及：沙地、金字塔与木乃伊</h4>
    </td>
    <td align="center" width="50%">
      <img src="docs/pics/world-harbor.png" width="100%" style="border-radius: 8px;" alt="海盗港世界" />
      <h4>🏴‍☠️ 海盗港：双甲板布防与海上登船</h4>
    </td>
  </tr>
</table>

---

## 🚀 快速上手指南

### 🎮 直接游玩

- **在线试玩**：[https://slimeboyowo.github.io/BlockyPvz/](https://slimeboyowo.github.io/BlockyPvz/)（GitHub Pages 自动部署）
- **离线游玩**：下载仓库根目录的 `index.html`，双击用浏览器打开即可，完全离线。

### 🔧 本地开发

> [!NOTE]
> 需要 **Node.js 18+**（推荐 20 或更高）与 npm。游戏是纯前端项目，不需要后端服务或 API Key。

```bash
git clone https://github.com/SlimeBoyOwO/BlockyPvz.git
cd BlockyPvz
npm install

npm run dev        # Vite 开发服务器，打开 /game.html
npm run typecheck  # vue-tsc --noEmit 类型检查
npm run build      # 单文件构建，并复制到根目录 index.html
npm run preview    # 预览 dist，访问 /game.html
```

`index.html` 是 `npm run build` 生成的产物，请不要直接编辑；源码中 `game.html` 是 Vite 入口模板。

### 🧱 模型与工坊（可选）

仓库自带构建好的模型数据，一般无需重新生成。修改 `pvzData.yml` 或 `src/render/plant-models.ts` 等模型映射后才需要：

```bash
python -m pip install pillow pyyaml   # 缺少依赖时执行
python -I tools/mc_models.py          # 由 pvzData.yml / models 重新生成模型数据与贴图
npm run build                         # 重新构建游戏
python tools/build.py                 # 仅重建 studio.html 模型查看器
```

`studio.html` 会还原全部 BDEngine 物品展示模型，可离线打开查看。

---

## ⌨️ 操作说明

| 输入                                                                    | 作用                                                         |
| ----------------------------------------------------------------------- | ------------------------------------------------------------ |
| 点击 / 轻触种子卡，再点击地块                                           | 选择并种植植物                                               |
| `1` `2` `3` `4`、`Q` `W` `E` `R`、`A` `S` `D` `F`、`Z` `X` `C` `V`、`G` | 按顺序选择卡组中的植物                                       |
| 点击铲子按钮或按 `B`，再点击植物                                        | 铲除植物（不返还阳光）                                       |
| 点击 / 轻触阳光                                                         | 收集阳光，未收集的阳光 5 秒后自动收取                        |
| 右键点击                                                                | 取消当前选中的种子或铲子                                     |
| `Esc` 或 `P`                                                            | 暂停 / 继续（暂停时仍可种植、铲除和收集阳光）                |
| `Tab` 或点击卡组牌                                                      | 沙盒模式下切换卡组；普通模式不可切换                         |
| `M`                                                                     | 静音 / 取消静音（会记住设置）                                |
| `O` 或视角按钮                                                          | 开启 / 关闭自由视角（拖拽旋转、滚轮缩放）                    |
| 拖拽 / 双指拖动与捏合                                                   | 开启视角后旋转；双指捏合缩放；右键、中键或 `Shift` 拖动平移  |
| `W` `A` `S` `D` 或方向键                                                | 平移镜头                                                     |
| `+` / `-`、`[` / `]`、`0`                                               | 缩放、旋转、重置镜头                                         |
| 点击关卡牌                                                              | 播放地形碎裂与升起动画，切换到下一个世界                     |
| `R` / `N`（结算面板）                                                   | 重开当前关卡 / 进入下一个世界                                |
| HUD 工具条                                                              | 暂停、全屏、缩放、视角、下一波、无限阳光、无冷却、音乐、语言 |

### 地址栏参数

通过 `#` 传入，多个参数用 `&` 连接，例如 `index.html#harbor&sandbox&lang=en`：

| 参数                                                                                    | 作用                                     |
| --------------------------------------------------------------------------------------- | ---------------------------------------- |
| `#nomenu`                                                                               | 跳过主菜单直接进入游戏（自动化测试使用） |
| `#night` / `#egypt` / `#pool` / `#harbor` / `#west` / `#poolnight` / `#roof` / `#music` | 直接进入对应世界并跳过菜单               |
| `#sandbox`                                                                              | 开启沙盒模式                             |
| `#lang=en` / `#lang=zh`                                                                 | 临时切换英文 / 中文界面                  |
| `#ff=20`                                                                                | 跳过前 20 秒游戏时间（用于快进测试）     |
| `#classic`                                                                              | 使用早期的程序化豌豆射手与向日葵模型     |

---

## 🧩 添加内容

项目按职责拆分，新增内容主要是“加一个文件 + 注册”：

- **新植物**：在 `src/content/plants/` 新建定义并导出 `PlantDef`，在 `src/content/plants/index.ts` 的 `PLANT` 与 `PLANT_PAGES` 中注册，再在 `src/render/plant-models.ts` 配置模型映射。
- **新僵尸**：在 `src/content/zombies/` 新建定义并导出 `ZombieDef`，注册到 `src/content/zombies/index.ts`，并在 `src/content/zombies/roster.ts` 的解锁表与 `src/sim/systems/waves.ts` 的 `threat` / 预算中登记。
- **新世界**：在 `src/content/levels/` 定义 `LevelDef`，同步注册到 `levels/index.ts`、`core/config.ts`、`render/world.ts`、主菜单卡片与 `core/hash.ts` 入口。
- **新文案**：所有界面文案集中在 `src/content/text.ts`，同时补充中文与英文。

植物定义示例（`src/content/plants/pea.ts`）：

```ts
import type { PlantDef } from "../../core/types";
import { shooter } from "./behaviors";

const def: PlantDef = {
  id: "pea",
  name: "PEASHOOTER",
  cost: 100,
  cd: 5, // 卡牌冷却（秒）
  hp: 300,
  page: 0, // 所属卡组元数据
  model: "pea",
  kind: "shoot",
  rate: 1.45, // 攻击间隔（秒）
  dmg: 20,
  shots: 1,
  behavior: shooter(),
};

export default def;
```

更完整的契约、模型与行为钩子说明见 [ARCHITECTURE.md](ARCHITECTURE.md) 与 [CLAUDE.md](CLAUDE.md)。

---

## 🧪 测试

浏览器测试使用 Python Playwright 驱动构建后的 `index.html`，修改源码后需要先执行 `npm run build`。部分素材工具需要 Pillow 与 PyYAML：

```bash
python -m pip install playwright pillow pyyaml
python -m playwright install chromium

python tools/test_i18n.py          # 中英文切换、持久化、图鉴与 HUD 文案
python tools/test_sandbox.py       # 沙盒模式、无限阳光、无冷却、下一波、卡组
python tools/test_wave_mix.py      # 九个世界、四档难度的怪物池与波次预算
python tools/test_west.py          # 西部入场、快捷键、植物与特殊僵尸
python tools/test_west_carts.py    # 矿车拖动、轨道限制、换行种植、左轮齐射
python tools/test_harbor_units.py  # 海盗、滚桶、巨人、小鬼炮与实际点击
python tools/test_pool_enemies.py  # 泳池敌人、冰道、投掷小鬼等
python tools/test_world_units.py   # 白天怪物池、舞王、太阳神、泳池植物等
python tools/test_poolnight.py     # 夜泳池 15 波、七个新植物、五个新僵尸
python tools/test_roof.py          # 屋顶关卡、花盆、伞与篮球车
```

仓库还保留了一批早期测试（`test_interact.py`、`test_roster.py`、`test_night.py`、`test_more.py`、`test_egypt.py`、`test_pool.py`、`test_studio.py` 等），其中部分断言可能仍沿用旧布局或旧平衡假设，失败时请先确认断言是否仍符合当前需求。

---

## 📁 项目结构

```
.
├─ index.html                 # 构建后的单文件游戏（由 npm run build 生成）
├─ game.html                  # Vite 入口模板
├─ studio.html                # 模型查看器（由 tools/build.py 生成）
├─ docs/pics/                 # README 预览图与 Logo
├─ src/
│  ├─ core/                   # 数学、随机数、配置、调色板、事件、存储、共享类型
│  ├─ sim/                    # 单一状态 G、索敌、战斗、弹道、生成与逐帧系统
│  ├─ content/                # 植物 / 僵尸 / 世界定义、图鉴介绍、波次解锁表
│  ├─ render/                 # three.js 场景、程序化模型、实体视图、图标、镜头与特效
│  ├─ ui/                     # Canvas HUD、地块高亮、Vue 主菜单与图鉴
│  ├─ app/                    # 启动、运行时装配、命令、主循环、菜单状态、测试 API
│  └─ platform/               # Web Audio 合成音效、白天音乐、西部钢琴与八音盒
├─ legacy/src/                # 早期 JavaScript 存档（参考与 studio 构建源）
├─ models/  &  pvzData.yml    # BDEngine / Minecraft 物品模型源数据
├─ tools/                     # 构建脚本、模型转换脚本与 Playwright 测试
├─ vendor/                    # three.js 许可证与独立构建
└─ LICENSE                    # MIT
```

架构约定：模拟层只保存普通对象，不导入渲染或 UI；`render/views.ts` 按实体 ID 同步网格；依赖方向为 `core ← content/sim ← render/ui ← app`；测试通过 `window.__pvz` 访问状态、命令与视图。

---

## 🔗 致谢与开源灵感

- **kevintngo/cinderwatch**：Fable 5.2 做的塔防游戏，感谢原作者的创意

---

## 📄 许可证

- **代码**：本项目采用 [MIT License](LICENSE) 开源。
- **three.js**：构建内置 three.js r170，同样使用 MIT 许可，见 [`vendor/LICENSE-three.txt`](vendor/LICENSE-three.txt)。
- **模型与贴图**：来自仓库内的 `pvzData.yml`、 `src/render/mcdata.ts`

---

## ⚠️ 免责声明

<details>
<summary><b>点击展开</b></summary>

> - **非官方作品：** 本项目是粉丝制作的同人游戏，与 Electronic Arts、PopCap Games 或 Mojang Studios 没有关联，也未获得其认可或授权。
> - **名称与设定：** 游戏中的植物、僵尸与世界观参考了《植物大战僵尸》系列，相关名称与设定的权利归各自权利人所有。
> - **素材：** 仓库中的模型与贴图数据仅用于学习与展示，请勿用于商业用途。
> - **责任声明：** 本项目仅用于学习与技术展示，请对自己的使用行为负责。

</details>

---

## ⭐️ 喜欢这个项目吗？

如果这个方块花园让你玩得开心，欢迎点一个 Star，也欢迎提交 Issue 或 PR。

<a href="https://github.com/SlimeBoyOwO/BlockyPvz">
  <img src="https://img.shields.io/github/stars/SlimeBoyOwO/BlockyPvz?style=social" alt="GitHub stars" />
</a>

<a href="https://www.star-history.com/?repos=SlimeBoyOwO%2FBlockyPvz&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=SlimeBoyOwO/BlockyPvz&type=date&legend=top-left" />
 </picture>
</a>

_© BlockyPvz_
