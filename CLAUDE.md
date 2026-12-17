# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目与约束

Lawnwatch 是 TypeScript、Vue 3、Three.js 和 Web Audio 构建的 3D 塔防游戏。交付目标是一个能通过 `file://` 打开的离线 HTML，运行时不依赖服务器或外部资源。

- 游戏内可见文案支持中文/英文，默认中文。语言状态在 `src/core/i18n.ts`（`localStorage` 键 `lawnwatch.lang`，hash `#lang=en` 或 `#lang=zh` 可临时覆盖），菜单、图鉴和 HUD 工具条都有切换按钮。所有双语展示文案集中在 `src/content/text.ts`，通过 `t/tf/plantName/zombieInfo/levelNameText/waveText` 等读取；内容定义中的英文 `name` 保留为内部标识（模型、测试 API 仍使用英文），不要直接把 `LEVELS[].name`、`PLANT[].name` 当显示文案。新增界面文案或植物/僵尸/世界介绍时同步补充中英文两套。
- HUD 的 `PX` 位图字体只有拉丁字形，`PX.draw/PX.width` 会把 CJK 字符交给系统字体渲染，字号和宽度仍以 7 单位像素格为单位；不要再单独写一套按字符数估算宽度的逻辑。
- 用户偏好定向读取源码、控制 token 开销。避免读取完整生成模型数据、压缩 HTML 或无关文件。
- `README.md` 和 `ARCHITECTURE.md` 可帮助了解最初的架构，但其中世界数量、植物数值、快捷键、刷怪方式存在旧描述。修改前以当前源码为准。
- 修改源文件后通过构建更新根目录 `index.html`，不要直接编辑内联压缩产物。

## 开发、构建和测试

在仓库根目录执行。

```bash
npm install
npm run dev          # Vite，打开 /game.html
npm run typecheck    # vue-tsc --noEmit
npm run build        # Vite 单文件构建，然后复制到根目录 index.html
npm run preview     # 预览 dist，访问 /game.html
```

目前没有 `lint` 或 `test` npm 脚本。构建不会代替独立的类型检查。

浏览器测试使用 Python Playwright，部分素材工具还需要 Pillow 和 PyYAML。缺少依赖时可执行。

```bash
python -m pip install playwright pillow pyyaml
python -m playwright install chromium
```

测试直接加载已构建的 `index.html`，不会自动重新构建源码。修改游戏后先构建，再运行相关测试。单个测试就是一个 Python 脚本。

```bash
python tools/test_i18n.py           # 默认中文、中英切换、持久化、图鉴与 HUD 文案
python tools/test_sandbox.py        # 沙盒模式锁定/解锁、无冷却、无限阳光、下一波、卡组选择
python tools/test_wave_mix.py       # 七个世界、四档难度的怪物池、预算和波次
python tools/test_west.py           # 西部入场、快捷键、植物和特殊僵尸
python tools/test_west_carts.py     # 实际鼠标拖车、轨道限制、植物换行、左轮攻击
python tools/test_harbor_units.py   # 海盗、独立木桶、巨人、小鬼炮和实际点击
python tools/test_pool_enemies.py   # 泳池敌人、冰道、投掷小鬼等
python tools/test_world_units.py    # 白天怪物池、舞王、太阳神、泳池植物等
python tools/test_poolnight.py      # 泳池黑夜 15 波、七个新植物、五个新僵尸
```

`tools/test_interact.py`、`test_roster.py`、`test_night.py`、`test_more.py`、`test_egypt.py`、`test_pool.py`、`test_studio.py` 是较早的测试，其中可能保留旧布局或旧平衡假设，失败时先确认断言是否仍符合当前需求（例如 `test_poolnight.py` 仍断言 `LEVELS.length===8`，当前为 9 个世界）。

### 浏览器测试入口

- 裸 URL 显示 Vue 主菜单。
- `#nomenu`、`#night`、`#egypt`、`#pool`、`#harbor`、`#west`、`#poolnight` 跳过菜单并进入对应世界。
- hash 参数由 `core/hash.ts` 解析，多个参数使用 `&` 连接。
- 推荐启动方式见 `tools/test_west_carts.py`，使用 `chromium.launch(channel='chromium')`。
- 等待 `window.__pvz?.R.renderer.info.render.frame > 3` 后再操作。

`app/boot.ts` 安装 `window.__pvz`，提供 `G`、`R`、`CAM`、`UI`、`PLANT`、`ZOMBIE_TYPES`、`LEVELS`、`newGame`、`tick`、`spawnZombie`、`hitZombie`、菜单操作、`lang.get/set/toggle` 等。断言英文界面文字的测试用 `#lang=en` 进入；默认中文时 `UI.U.msg.text` 等会是中文。视图访问方式是 `__pvz.view.plant(p)`、`__pvz.view.zombie(z)`。

`plantAt()` 是测试便利函数，会补充资源和清除相应种植冷却。验证实际费用、冷却或输入时使用 `selectSeed` + `tryPlant` 或真实鼠标事件。`tick(n, dt=1/30)` 直接执行 `gameStep`，会绕过浏览器主循环的暂停判断，暂停测试必须使用实际按键和浏览器时间。

## 架构和运行链路

| 路径 | 职责与入口 |
| --- | --- |
| `src/core/` | 实体/定义类型、坐标、配置、随机数、事件、存储 |
| `src/content/` | 植物定义、僵尸定义、世界定义和怪物解锁表 |
| `src/sim/` | 单一状态 `G`、战斗、生成、索敌、弹道和逐帧系统 |
| `src/render/` | Three.js 状态、模型、场景、相机、特效和实体视图同步 |
| `src/ui/` | Canvas HUD、输入、地块高亮，以及 Vue 菜单和共享组件 |
| `src/app/` | 初始化、命令、菜单状态、运行时组装、主循环和测试 API |
| `src/platform/` | 合成音效、白天可选背景音乐、西部钢琴演奏 |

`main.ts` 调用 `boot()`，再挂载 Vue 菜单。`boot.ts` 组装 `SimContext`、渲染器和 HUD，启动动画循环。`app/game.ts` 的 `gameStep()` 调用 `updateGame()`，随后调用 `VIEW.sync(G, dt)`。普通游戏阶段由 `sim/systems/update.ts` 顺序推进植物、僵尸、独立木桶、左轮子弹、豌豆、抛射物、阳光及地形，最后判断胜利。

- `sim/state.ts` 保存普通对象形式的实体和棋盘。实体不能存放 Mesh、DOM 或材质。
- `core/types.ts` 定义 `PlantDef`、`ZombieDef`、`LevelDef`、实体类型和 `SimContext`。
- 内容行为通过 `SimContext` 调用战斗、生成、粒子和声音。`sim/context.ts` 连接这些接口。模拟层不导入渲染层或 UI。
- `render/views.ts` 按实体 ID 创建、更新、清理视图。植物由 `plant-models.ts` 驱动，僵尸由 `zombie-view.ts` 的骨架和实例批次驱动。
- 游戏命令集中在 `app/actions.ts`。UI 优先调用命令，矿车等专门操作使用独立模拟模块。
- 主菜单选择关卡走 `menu-state.ts:startLevel()`，执行地形升起和 `ready` 倒计时。世界切换走 `startLevelTransition()`，依次 `crumble → rise → ready → play`。`newGame()` 直接重置游戏，不等同于菜单入场流程。
- 相机默认旋转开关关闭。镜头默认目标、草坪适配和 READY/SET/PLANT 过渡由 `render/camera.ts` 与 `app/game.ts` 管理，不要依赖旧文档中的固定角度。

棋盘为 10 行 × 18 列，单格 2 世界单位。行列索引从 0 开始。列沿 X，行沿 Z，房子在负 X，普通僵尸向负 X 行走。使用 `core/config.ts` 的 `cellX/cellZ/cellCol/cellRow` 转换，避免另写坐标公式。

注意当前 `app/game.ts:updateGame()` 和 `sim/systems/update.ts:updateSim()` 都会增加共享的 `G.t`。普通游戏中绝对时间与实体 `dt` 计时的推进并不相同。新增精确秒数机制时沿用实体倒计时，若处理此时间问题，需要单独验证现有时序。

## 添加新世界

当前顺序固定为 `0 day / 1 night / 2 egypt / 3 pool / 4 harbor / 5 west / 6 poolnight`。前三个世界 10 波，后四个世界 15 波。泳池黑夜复用泳池水路，但使用夜间灯光和独立卡组。

1. 在 `content/levels/<key>.ts` 导出 `LevelDef`，参考 `west.ts` 或 `harbor.ts`。包含 ID、英文显示名称、主题、初始阳光、天空阳光间隔、灯光、墓碑和特殊地形等。
2. 在 `content/levels/index.ts` 的 `LEVELS` 中注册，保持 `id === 数组索引`。扩展 `core/types.ts` 中 `LevelDef.key/theme` 的联合类型。
3. 同步 `core/config.ts` 的 `LEVEL_NAMES`、`maxWaveFor()` 和 `BEST_KEY()`。项目目前同时在 `core/config.ts` 与 `content/levels/index.ts` 导出世界数量/名称/下一关函数，增加世界时要保持两处一致。为新世界设置独立存储键，避免落到白天的默认记录。
4. 在 `content/zombies/roster.ts` 的 `unlocks` 增加对应怪物池，在 `sim/systems/waves.ts` 的 `hardBudget` 增加足够长度的波次预算。
5. 配置默认卡组，见下文。当前 `sim/state.ts:resetState()` 按 `level <= 6` 设置 `cardPage`，增加世界必须同步检查。`LevelDef.page` 不是当前初始化卡页的唯一控制点。
6. 在 `render/<world>.ts` 建模，并接入 `render/world.ts` 的 `WORLD`、`initWorld()`、`applyLevelVisibility()`、`setLevelLook()`。独立模型应挂入世界组，支持原有碎裂/升起流程。动态水面使用 `userData.noSplit`，并在过渡时正确隐藏。
7. 主菜单 `ui/menu/App.vue` 的 `cards` 是与 `LEVELS` 对齐的展示数组，需要新增英文介绍和图标。更新上一世界的 `next` 显示文案。
8. 若支持直接入口，同步 `core/hash.ts:SKIP_MENU`、`app/boot.ts` 和 `app/menu-state.ts` 的 hash 世界选择，以及测试 API 的入口函数。
9. 检查 `sim/spawn.ts` 的世界白名单和陆地/水路限制，新增地形同时更新种植命令、高亮、生成与碰撞。

地形参考点包括泳池 `waterRows`、海盗 `boarding`/`isOpenSea()`，以及西部 `sim/carts.ts` 的轨道和矿车。矿车移动需要同时更新植物的 `row/z` 和 `grid`，视图及索敌读取这些数据。

## 添加新植物

1. 创建 `content/plants/<id>.ts` 或加入同类内容模块，导出 `PlantDef`。参考简单的 `pea.ts`、特殊弹道的 `piercing.ts`、叠种与连锁的 `west.ts`。
2. 在 `content/plants/index.ts` 注册到 `PLANT`，再放入所需的 `PLANT_PAGES[].kinds`。
3. `cd` 是卡牌种植冷却，`rate` 是攻击间隔，`dmg` 是伤害。`kind` 是行为/动画类别，植物身份用 `id` 或实体 `p.kind` 判断。不能把新植物 ID 直接当成 `PlantKind`。
4. 优先复用 `content/plants/behaviors.ts` 的工厂，例如 `shooter()`、`lobber()`、`producer()`。特殊行为可使用 `kind: 'custom'` 并实现 `init/update/onDeath`。必要的实体字段加到 `core/types.ts`。
5. 模型映射入口是 `render/plant-models.ts` 的 `MC_PLANT` 和 `MC_TEMPLATE`。普通来源模型填写名称、缩放、`headParts` 和 pivot。自定义方块部件使用 `CUSTOM_MODELS`。独立程序模型可参考 `render/boomerang.ts`，接入模板并提供名为 `mcHead` 的动画节点。
6. 同步 `createPlantView()` 和 `animatePlantView()` 中需要的动画。发射事件驱动的动画可参考 `Plant.spinStart`，不要让渲染帧直接改变战斗进度。
7. 卡牌图标由 `render/icons.ts` 从同一模板离屏生成，调整 `ICON_YAW`，无需另画卡面。
8. 特殊弹道接入 `sim/projectiles.ts` 与 `render/views.ts`。普通豌豆、抛射物和贯穿弹各有路径。贯穿需验证同帧高速跨越多个目标、去重、目标上限及离场清理。
9. 修改地形种植规则时同时检查 `canOccupy()`、`app/actions.ts:tryPlant()`、`ui/highlight.ts`。新的一次性无敌植物还需要加入 `sim/plant-defense.ts:protectedPlant()`，保留自主消耗和铲除能力。

### 模型与贴图生成

`pvzData.yml` 是原有 Minecraft/BDEngine 部件数据，`models/` 保存额外源文件。`tools/mc_models.py` 当前还读取闪电芦苇 `.bdengine`，并生成新增头颅和重着色纹理。它不是任意 BD 文件的通用导入器，新增格式要先核对源矩阵。

```bash
python -I tools/mc_models.py   # 需要 PyYAML、Pillow，缺少的头颅会下载并缓存
npm run build                # 更新游戏
python tools/build.py        # 仅需要更新 studio.html 时执行
```

生成器同时写 `src/render/mcdata.ts` 和 `legacy/src/35-mcdata.js`，不要手改其中内嵌 atlas/base64。`render/mcbuild.ts` 处理头颅尺寸、外层贴图和 pivot，局部坐标与头颅锚点问题应先在这里和源矩阵之间核对。新增贴图要在构建时嵌入，不能改成游戏运行时联网加载。

## 添加新僵尸

1. 定义 `ZombieDef` 并注册到 `content/zombies/index.ts:ZOMBIE_TYPES`。
2. 数值包括 `hp`、`armor`、`spd`。`spd` 是相对系数，实际生成还会乘 `sim/spawn.ts` 的公共速度系数及少量随机差异。当前波次不增加僵尸任何属性，不要重新引入随波次的 HP/速度成长。
3. 行为钩子是 `init`、`updateBefore`、`onBite`、`onArmorBreak`、`onDeath`。`updateBefore` 返回 `true` 会接管本帧普通行走/攻击，冻结和眩晕由公共系统处理。参考 `pole.ts`、`west.ts`、`harbor.ts`。
4. 更新 `sim/spawn.ts` 的世界/路线限制。普通水路限制当前特别依赖泳池世界 ID，不能只填写 `lane` 就认为所有世界都会适用。
5. 在 `content/zombies/roster.ts:unlocks` 添加首次出现波数，在 `sim/systems/waves.ts:threat` 设置预算成本。召唤物如小鬼、伴舞、鸡不会自动加入常规怪物池。
6. 模型/装饰入口是 `render/zombie-view.ts`。保留现有普通和巨人的 Minecraft 头颅，利用 `ARMOR_DEF`、程序模型 accessory、`render.attachments` 和 slot 定位装饰。世界皮肤由 rig 选择。
7. 可破碎护甲要注册到 `view.armorGroup` 的选择逻辑，验证破甲后隐藏、头部朝向和死亡碎片表现。独立盾牌/推车实体参考 `RollingBarrel`，不要把独立实体错误塞进僵尸护甲值。
8. 跳跃和投掷小鬼使用 `sim/plant-defense.ts:advanceJump()` 的高坚果拦截逻辑。直接伤害植物走 `hurtPlant()`，避免绕过一次性植物保护。

## 波次与难度设定

实际常规刷怪入口是 `sim/systems/waves.ts:startWave()`，直接读取 `content/zombies/roster.ts:wavePool()`。修改 `LevelDef.intro()` 或 `roster()` 本身不会改变这一入口的怪物解锁表。它们仍用于展示/兼容测试 API，修改登场安排时保持相关说明一致。

| 需要修改的内容 | 位置 |
| --- | --- |
| 僵尸强度成本 | `waves.ts` 的 `threat` |
| 世界每波基础预算 | `waves.ts` 的 `hardBudget[level][wave - 1]` |
| 难度倍率 | `waves.ts` 的 `multiplier` |
| 怪物解锁波次 | `content/zombies/roster.ts` 的 `unlocks[level]` |
| 单只出场间隔、下一波时间 | `waves.ts` 的队列 `at` 和 `waveNext` |
| 总波数 | `core/config.ts:maxWaveFor()` |
| 队列执行、胜利检查 | `sim/systems/update.ts` |

当前 EASY/NORMAL/HARD/LUNATIC 倍率分别为 1/1.5/2/2.5。

```ts
waveBudget = Math.round(hardBudget[level][wave - 1] * multiplier[difficulty] / 1.2)
```

预算先保证已解锁的每种僵尸至少出现一次，余额按随机无放回的轮次继续抽取，最后打乱出场顺序。保证种类覆盖需要时会抬高预算。`slab` 是特殊编队事件，额外预留至少三个石板分段的成本，按预算随机生成3～10个连续行分段；所有分段能容纳时才整体出场。

队列按 `at` 排序，以支持 NEXT WAVE 引发的重叠波次。不要在达到数量上限时丢弃队列。每5波/最终波的警报与 HUD 横幅分别由 `startWave()` 和 `HOOKS.bannerForWave()` 触发。

扩展难度时同步 `GameState.difficulty` 类型、`multiplier`、Vue 菜单 `difficulties`、HUD 标签配色和预算测试。

## 世界卡组设定

唯一的卡片顺序来源是 `content/plants/index.ts:PLANT_PAGES`，`CARD_PAGES` 是兼容别名。`PlantDef.page` 是植物元数据，不会单独将植物加入卡组。`pageFor()` 查找植物出现的第一个卡页。

- 修改世界卡组时编辑对应 `kinds` 数组，不要因此从全局 `PLANT` 删除定义。
- 普通模式固定使用世界默认卡页；只有沙盒模式（主菜单右上角切换，或 hash `#sandbox`）可用 Tab 循环或点击左上角卡组牌打开选择面板自由切换卡页。
- HUD 使用 `1234qwerasdfzxcv` 顺序绑定16个植物快捷键，铲子另占最后一个槽。替换植物保留位置即可保留快捷键。超过16种时需要同时设计额外快捷键和布局。
- 当前西部 `sniper` 取代 `bonk`，埃及包含 `boomerang`。卡面、成本和 cooldown 都读取植物定义，不需要在 HUD 再维护一套。

## 自定义 UI 与未来图鉴

### 当前两套 UI

- 战斗界面是 `ui/hud.ts` 的 Canvas 2D 绘制，管理 `U`、`layout()`、`tap()`、`update()`、`draw()`、键盘和 pointer 事件。按钮必须同时具有布局、绘制、命中、hover 提示和输入处理。
- 地面拾取/种植高亮是 `ui/highlight.ts`，使用相机射线转换到棋盘。
- 菜单是 `ui/menu/App.vue`，响应式状态在 `app/menu-state.ts`。共享视觉样式位于 `ui/glass.css`，组件包括 `GlassSplit.vue`、`GlassRow.vue`。
- 全局层级在 `src/style.css`。`#hud` 设为 `pointer-events: none`，战斗输入由 window 上的监听器接收。HUD坐标使用设备像素，鼠标位置乘 `R.dpr`，Playwright点击时需除回去。
- 卡图读取 `PLANT_ICON.cvs[kind]`，全局数值读取定义/`G`。英文位图字体 `PX` 适合战斗提示，不能直接用于任意中文字形。
- 当前主工具条含相机、视角旋转、下一波、无限阳光、无冷却（`CD`）、音乐和语言按钮。下一波、无限阳光、无冷却和卡组切换受沙盒模式限制：`G.sandbox` 为假时显示为禁用，点击无效并触发 `deny()`；`G.noCool` 开启时 `tryPlant()` 不检查也不写入 `G.cool`。沙盒模式在 `menu-state.ts:menuState.sandbox` 选择，进入关卡时写入 `G.sandbox`，`newGame()` 重开保留该状态。更改工具条宽度后检查卡组、波次牌、沙盒/难度徽标的响应式重叠。

### 图鉴扩展建议，当前尚未实现

图鉴适合新增 Vue overlay，与已有菜单共享 glass 样式，避免把可滚动图文列表硬写入战斗 Canvas。

1. 植物目录基于 `PLANT_LIST`/`PLANT`，僵尸目录基于 `ZOMBIE_TYPES`，世界页基于 `LEVELS`。分类、介绍、显示名可新增独立元数据表，以内容 ID 关联。
2. 价格、HP、护甲、伤害等从原定义读取，额外说明描述特殊机制，避免复制一份容易失效的数值。`rate` 和 `cd` 在图鉴中分开标注。
3. 植物缩略图复用 `PLANT_ICON`。僵尸目前没有通用图鉴缩略图生成器，需要仿照 `render/icons.ts` 新增离屏截图或独立预览，不要移动或修改战场上的模型对象。
4. 打开时记住原暂停状态，关闭时恢复。为 overlay 建立明确的打开状态，并拦截 HUD 的 pointer、快捷键、相机键和滚轮，不能只靠 CSS `stopPropagation`，已有 window 输入监听器也要加状态判断。
5. `showMenu()/hideMenu()` 会修改 HUD 可见性和暂停状态，可借鉴其逻辑，但不要直接复用成图鉴关闭接口，否则可能误恢复游戏。
6. 保持注册表为静态内容源、模拟状态在 Vue 响应系统之外。预览本地资源并随单文件构建打包，验证离线、窄屏、暂停恢复和输入隔离。

## 验证范围

文档或源码中的“通过测试”应对应实际运行的命令。类型检查不能发现 WebGL shader、模型方向、图标为空和命中坐标问题，模型/UI修改还需要在实际 Chromium 中检查。战斗回归使用构建产物，完整波次测试会加速时间或清空队列，它们验证机制和配置，不代表已经完成整局人工难度评估。
