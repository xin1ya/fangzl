# 美术资产总清单 · 图标 / 妖兽 / 场景 / 界面

> 扫描范围：`index.html` / `css/style.css` / `js/*.js` / `test/*.js` / `assets/`
> 现有资产：**16 张 PNG**（8 背景 + 5 角色 + 3 张从未被引用的物品图）
> 缺口合计：**349 项** = 图标层 82 + 妖兽层 72 + 场景层 14 + 界面层 181
> 完整可批量执行的提示词见 `docs/asset-prompts.csv`（349 行，与本文逐条对应）。

> 本版为**全量版**：小怪 42 只逐一出图、成就 44 枚逐一出图，不做任何合并节约。

---

## 一、总览

| 层 | 分组 | 数量 | 导出规格 | 现状 | 优先级 |
|---|---|---|---|---|---|
| 图标 | 物品（灵草/灵矿/灵玉/掉落/杂项/丹药/符箓） | 47 | 96×96 | emoji | **P0** |
| 图标 | 装备部位 | 8 | 64×64 | emoji | **P0** |
| 图标 | 洞府建筑 | 8 | 128×128 | emoji | **P0** |
| 图标 | 顶栏资源 | 6 | 48×48 | emoji | **P0** |
| 图标 | UI 状态符号 | 12 | 40×40 | emoji / 字符 | P1 |
| 图标 | 站点 favicon | 1 | 64×64 | data-URI emoji | P1 |
| 妖兽 | 区域小怪 | 42 | 1024×1024 | 4 张图轮换 | P2 |
| 妖兽 | 区域首领 | 14 | 1024×1024 | 4 张图轮换 | **P1** |
| 妖兽 | 灵兽 | 4 | 1024×1024 | 复用怪物图（1 处错配） | **P1** |
| 妖兽 | 世界妖魔 | 4 | 1024×1024 | **无立绘** | **P1** |
| 妖兽 | 天骄榜 | 8 | 1024×1024 | **无立绘** | P2 |
| 场景 | 区域场景 | 14 | 1536×1024 | 5 张通用图复用 | **P1** |
| 界面 | 创建角色（灵根/体质/出身） | 21 | 512×512 | **纯文字** | **P1** |
| 界面 | 宗门（徽记/职位/大比） | 16 | 256/192/1024 | **纯文字** | **P1** |
| 界面 | 功法 + 神通 + 灵兽天赋 | 30 | 128/96 | **纯文字** | **P1** |
| 界面 | 战斗 buff 图标 | 5 | 64×64 | **纯文字** | P2 |
| 界面 | 秘境入口 | 3 | 512×512 | **纯文字按钮** | P2 |
| 界面 | 奇遇插画 | 14 | 1024×768 | **完全无图** | **P1** |
| 界面 | 道途章节印章 | 15 | 192×192 | **纯文字** | P2 |
| 界面 | 成就勋章 | 44 | 192×192 | 文字 + 🏆/🔒 | P2 |
| 界面 | 称号徽章 | 10 | 192×192 | **纯文字标签** | P2 |
| 界面 | 洞府 / 灵田 / 炼丹炉 | 5 | 混合 | emoji 地块 | **P1** |
| 界面 | 天命天赋 | 5 | 128×128 | **纯文字** | P2 |
| 界面 | 轮回盘 + 品质边框 + 灵孔 | 9 | 192 / 透明 PNG | 文字色 / `＋` | P2 |
| 界面 | 场景头图（宗门/天骄/妖魔/坊市） | 4 | 1536×1024 | **无图** | P2 |
| **合计** | | **349** | | | |

### emoji 扫描明细（图标层依据）

全项目 **72 种不同字符、96 处引用**，拆解如下：

| 来源 | emoji 引用处 | 需出图 | 说明 |
|---|---|---|---|
| `js/data.js` | 63 | 63 | 物品 47 + 装备部位 8 + 洞府建筑 8 |
| `js/ui.js` | 18 | 11 | ⚠×2 / 🔒×3 / 🏆×2 各合并为 1 张；🌾 复用灵田图、💠 复用顶栏灵石图 |
| `index.html` | 6 | 6 | 顶栏资源（favicon 1 张另计，藏在 data-URI 里未被字符统计覆盖） |
| `js/items.js` | 2 | 1 | ❓ → 未知物品兜底图；另一处 🔥 是代码硬编码，需重构而非出图 |
| 纯文本箭头 `→` | 7 | 0 | 注释 / 日志 / 测试输出，保留 |
| **合计** | **96** | **82** | 其中 2 张可复用现有文件 → **实际需生成 80 张** |

### 现有 16 张资产盘点

| 文件 | 尺寸 | 通道 | 用途 | 复用情况 |
|---|---|---|---|---|
| `bg_main.png` | 1536×1024 | RGB | 设置页 / 太虚星空 / 混沌虚空 | 3 处 |
| `bg_cave.png` | 1536×1024 | RGB | 修炼 / 背包 / 丹道 | 3 处 |
| `bg_sect.png` | 1536×1024 | RGB | 功法 / 宗门 / 成就 / 上古仙域 / 九天仙界 | 5 处 |
| `bg_battle.png` | 1536×1024 | RGB | 历练页 + 青云山脚/幽篁竹海/落霞谷/黑风岭 | 5 处 |
| `bg_ruins.png` | 1536×1024 | RGB | 装备 / 奇遇 / 万兽山脉/幽冥渊/北溟冰原/无尽荒漠 | 6 处 |
| `bg_tribulation.png` | 1536×1024 | RGB | 道途 / 轮回 / 赤炎火域 / 天雷泽 | 4 处 |
| `bg_farm.png` | 1536×1024 | RGB | 洞府 / 灵兽 | 2 处 |
| `bg_market.png` | 1536×1024 | RGB | 坊市 | 1 处 |
| `hero.png` | 1024×1536 | RGB | 顶栏头像 / 修炼页 / 战斗左侧 | 3 处 |
| `mob_wolf.png` | 1024×1024 | RGB | **13 个敌人** + 1 只灵兽 | 14 处 |
| `mob_dragon.png` | 1024×1024 | RGB | **15 个敌人** + 2 只灵兽 | 17 处 |
| `boss_ghost.png` | 1024×1024 | RGB | **18 个敌人** + 1 只灵兽 | 19 处 |
| `pet_fox.png` | 1024×1024 | RGB | **10 个敌人** + 1 只灵兽 | 11 处 |
| `item_sword.png` | 1024×1024 | RGB | **从未被引用** | — |
| `item_pill.png` | 1024×1024 | RGB | **从未被引用** | — |
| `item_stone.png` | 1024×1024 | RGB | **从未被引用**（与 `item_pill.png` 字节相同） | — |

> **关键发现**：所有 PNG 都是 **RGB 无 Alpha 通道**，即「纯白底方图」。深色 UI 上会显示为白色方块。
> 沿用现有风格时保持一致即可；若想更好看，导出时统一抠透明底
> （`rembg` / `magick -fuzz 8% -transparent white`）。**品质边框与地块必须透明底**（CSV 中已单独配负面词）。

---

## 二、风格规范

现有资产的实测风格：**白底 · 单主体居中 · 仙侠写实数字绘画 · 柔和青玉/金色轮廓光 · 无文字无水印**。

| 代号 | 用于 | 风格后缀 |
|---|---|---|
| **A** | 物品 / 材料 / 丹药 / 灵玉 | `Chinese xianxia game item icon, single centered object, semi-realistic painterly digital art, soft rim light, subtle magical glow, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **B** | 洞府建筑 | `Chinese xianxia game building icon, isometric three-quarter view, single structure, semi-realistic painterly digital art, glowing accents, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **C** | 装备部位 / 顶栏资源 | `flat game UI icon, single object, gold and jade palette, clean linework with subtle metallic shading, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **D** | UI 状态符号 | `minimal flat vector game UI glyph, single symbol, solid gold with subtle gradient, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **M** | 区域小怪 | `Chinese xianxia game monster portrait, single creature, full body, semi-realistic painterly digital art, dramatic rim light, faint magical aura, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **MB** | 首领 / 世界妖魔 | `Chinese xianxia game boss portrait, single imposing creature, full body, semi-realistic painterly digital art, dramatic rim light, menacing aura, ornate detail, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **P** | 灵兽 | `Chinese xianxia game spirit-beast companion portrait, single creature, friendly majestic pose, full body, semi-realistic painterly digital art, soft glowing aura, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **H** | 天骄 / 大比对手（人形） | `Chinese xianxia game character portrait, single human cultivator, half body, semi-realistic painterly digital art, dramatic rim light, flowing robes, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **BG** | 场景背景 / 头图 | `Chinese xianxia game background scene, wide landscape, no characters, no creatures, semi-realistic painterly digital art, atmospheric depth, cinematic lighting, high detail, no text, no watermark, no frame, 3:2` |
| **E** | 徽记 / 勋章 / 职位 / 称号 | `Chinese xianxia game medallion badge, circular embossed metal emblem with intricate relief, centered, pure white background, no text, no watermark, no frame, square 1:1, high detail` |
| **SI** | 功法 / 神通 / 天赋 / 天命 | `Chinese xianxia game skill icon, single glowing rune sigil, jade and gold palette, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **CA** | 灵根 / 体质 / 出身意象图 | `Chinese xianxia game concept icon, symbolic imagery of a single idea, semi-realistic painterly digital art, subtle glow, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **EV** | 奇遇插画 | `Chinese xianxia game event illustration, narrative scene, one or two figures, semi-realistic painterly digital art, atmospheric lighting, no text, no watermark, no frame, 4:3` |
| **QC** | 道途章节印章 | `Chinese xianxia game chapter seal, square stone seal stamp with a carved rune, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **SEC** | 秘境入口 | `Chinese xianxia game dungeon gate, single portal entrance, semi-realistic painterly digital art, glowing runes, clean silhouette, pure white background, no text, no watermark, no frame, square 1:1` |
| **BF** | 战斗 buff 图标 | `minimal game UI status icon, single glowing symbol inside a thin round frame, gold, centered, pure white background, no text, no watermark, no frame, square 1:1` |
| **FR** | 品质边框 / 灵孔（**透明底**） | `game UI frame overlay, ornate corner ornaments and thin border only, hollow transparent center, metallic engraving, transparent background, PNG alpha, no text, no watermark, square 1:1` |
| **PL** | 灵田地块（**透明底**） | `game UI plot tile, top-down view, single square soil plot, painterly game art, transparent background, PNG alpha, no text, no watermark, square 1:1` |

**通用负面词**（立绘 / 图标 / 徽章）：

```
text, letters, watermark, signature, frame, border, multiple objects, human figure, hands, dark background, busy background, blurry, low detail, cropped
```

**场景负面词**（避免混入角色/UI）：

```
text, letters, watermark, signature, frame, border, human figure, characters, creatures, ui elements, blurry, low detail
```

**透明底负面词**（边框 / 地块专用）：

```
text, letters, watermark, signature, solid background, opaque background, fill, blurry, low detail
```

---

## 三、缺口清单 + 生图提示词

> 提示词 = 物件描述 + 风格后缀。下表列出描述主体，完整句子见 `docs/asset-prompts.csv`。

### 图标层（82 张）— 替换现有 emoji，落地步骤见第七节

#### 3.1 物品图标（47 张 · 风格 A · 导出 96×96）

灵草 / 灵矿 / 灵玉 / 妖兽掉落 / 杂项 / 丹药 / 符箓。原 emoji 集中在 `js/data.js:133-199`。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ic_grass1.png` | 凝露草 | 🌿 | a small jade-green herb sprig with dewdrops on its leaves, faint cyan glow | data.js:133 |
| 2 | `ic_grass2.png` | 赤阳参 | 🌱 | a red ginseng root shaped like a tiny figure, warm fiery glow, fine root hairs | data.js:133 |
| 3 | `ic_grass3.png` | 幽谷兰 | 🌸 | a violet orchid blossom with three petals, valley mist, soft purple glow | data.js:133 |
| 4 | `ic_grass4.png` | 龙血藤 | 🍀 | a coiled blood-red vine with thorns and dragon-scale texture, dripping crimson sap | data.js:134 |
| 5 | `ic_grass5.png` | 星尘花 | ✴️ | a flower with sparkling stardust petals and a bright core, tiny star particles | data.js:134 |
| 6 | `ic_grass6.png` | 玄冰髓 | ❄️ | a chunk of dark blue ice crystal with white frost mist and internal fractures | data.js:134 |
| 7 | `ic_grass7.png` | 九幽冥草 | 🕯️ | a pale ghostly herb with a small blue soul flame, wisps of dark mist | data.js:135 |
| 8 | `ic_grass8.png` | 紫府青莲 | 🪷 | a jade-green lotus in full bloom with a violet aura ring | data.js:135 |
| 9 | `ic_grass9.png` | 太虚心荷 | 🌺 | a translucent lotus floating in air, cosmic star patterns inside the petals | data.js:135 |
| 10 | `ic_grass10.png` | 混沌母气 | 🌀 | a swirling vortex of primordial chaos gas, purple-gold-black, tiny lightning arcs | data.js:136 |
| 11 | `ic_ore1.png` | 玄铁 | 🪨 | a rough dark iron ore chunk with metallic grey sheen and rusty veins | data.js:140 |
| 12 | `ic_ore2.png` | 精金 | ⚙️ | a refined gold ingot engraved with ancient runes, polished surface | data.js:140 |
| 13 | `ic_ore3.png` | 星陨铁 | 🌟 | a meteorite iron fragment with starry sparkles and a scorched crust | data.js:140 |
| 14 | `ic_ore4.png` | 虚空晶 | 💎 | a translucent purple void-crystal cluster growing on dark rock, inner light | data.js:141 |
| 15 | `ic_ore5.png` | 混沌石 | 🔮 | a chaotic stone with shifting iridescent colors, cracked surface leaking energy | data.js:141 |
| 16 | `ic_gem_atk.png` | 攻击灵玉 | 🔺 | a sharp triangular crimson gem engraved with a sword rune, aggressive glow | data.js:146 |
| 17 | `ic_gem_hp.png` | 生命灵玉 | 🔵 | a round teal gem shaped like a water drop, soft life glow | data.js:147 |
| 18 | `ic_gem_def.png` | 防御灵玉 | 🟩 | a square moss-green gem engraved with a shield rune, sturdy look | data.js:148 |
| 19 | `ic_gem_crit.png` | 暴击灵玉 | 🟡 | a golden rhombus gem engraved with a lightning rune, crackling sparks | data.js:149 |
| 20 | `ic_drop1.png` | 妖丹 | 🔴 | a demon beast core, red-orange glowing orb with a dark swirl inside | data.js:153 |
| 21 | `ic_drop2.png` | 兽皮 | 🟫 | a rolled beast hide, tawny fur with dark stripes, neatly rolled | data.js:153 |
| 22 | `ic_drop3.png` | 兽骨 | 🦴 | a large beast fang with a bone fragment, ivory white, chipped edges | data.js:153 |
| 23 | `ic_drop4.png` | 妖血 | 💧 | a small jade vial filled with crimson demon blood, faint red mist | data.js:154 |
| 24 | `ic_drop5.png` | 魂晶 | 👻 | a ghostly pale-blue soul crystal with a small wisp trapped inside, cold light | data.js:154 |
| 25 | `ic_drop6.png` | 仙灵碎片 | ✨ | a shard of immortal spirit light, white-gold, floating sparkles | data.js:154 |
| 26 | `ic_stone1.png` | 灵石碎片 | 🟣 | a small purple spirit-stone shard, faceted, faint glow | data.js:158 |
| 27 | `ic_key1.png` | 秘境钥匙 | 🗝️ | an ancient bronze key with a rune-carved bow and a small jade bead | data.js:159 |
| 28 | `ic_token1.png` | 宗门令 | 📜 | a sect command jade tablet engraved with seal script, gold tassel | data.js:160 |
| 29 | `ic_book1.png` | 功法残卷·上 | 📕 | the torn upper half of an old red-brown scroll with brush writing, burnt edges | data.js:161 |
| 30 | `ic_book2.png` | 功法残卷·中 | 📗 | the torn middle section of an old green scroll with brush writing | data.js:162 |
| 31 | `ic_book3.png` | 功法残卷·下 | 📘 | the torn lower half of an old blue scroll with brush writing | data.js:163 |
| 32 | `ic_tea.png` | 悟道茶 | 🍵 | a celadon teacup of enlightenment tea with curling steam and a tiny lotus | data.js:164 |
| 33 | `ic_p_juqi.png` | 聚气丹 | 💊 | a white-cyan round pill with swirling qi energy inside and a small aura ring | data.js:169 |
| 34 | `ic_p_liao.png` | 疗伤丹 | ❤️ | a warm red round pill with a healing glow and a faint cross of light | data.js:170 |
| 35 | `ic_p_huiling.png` | 回灵丹 | 💙 | a deep blue round pill with water ripples swirling inside | data.js:171 |
| 36 | `ic_p_cuiti.png` | 淬体丹 | 💪 | an orange round pill with a bronze tempering aura and cracked lines | data.js:172 |
| 37 | `ic_p_pojing.png` | 破境丹 | 🟡 | a golden round pill with a cracking-shell motif and tiny lightning bolts | data.js:173 |
| 38 | `ic_p_wudao.png` | 悟道丹 | 🧠 | a purple round pill with a glowing brain-and-lotus motif | data.js:174 |
| 39 | `ic_p_xisui.png` | 洗髓丹 | 🫀 | a crimson round pill with a glowing heart-and-meridian motif | data.js:175 |
| 40 | `ic_p_huti.png` | 护体丹 | 🛡️ | a green round pill surrounded by a translucent shield bubble | data.js:176 |
| 41 | `ic_p_baoji.png` | 暴怒丹 | 💥 | a red round pill bursting with explosive orange energy | data.js:177 |
| 42 | `ic_p_jindan.png` | 九转金丹 | 🏵️ | a magnificent golden elixir with nine concentric rings, ornate aura, floating | data.js:178 |
| 43 | `ic_p_qingxin.png` | 清心丹 | 🧘 | a calm blue-white round pill with a meditating silhouette aura, still ripples | data.js:179 |
| 44 | `ic_talis_atk.png` | 烈焰符 | 🔥 | a yellow paper talisman with burning red flame runes, glowing edges | data.js:189 |
| 45 | `ic_talis_def.png` | 金刚符 | 🛡️ | a golden paper talisman projecting a translucent vajra shield | data.js:190 |
| 46 | `ic_talis_qi.png` | 聚灵符 | 🌀 | a jade-green paper talisman with a swirling qi vortex above it | data.js:191 |
| 47 | `ic_talis_crit.png` | 破煞符 | ⚡ | a purple paper talisman with a crackling lightning-bolt rune | data.js:192 |

#### 3.2 装备部位图标（8 张 · 风格 C · 导出 64×64）

8 个部位，原 emoji 在 `js/data.js:227-234`。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ic_slot_weapon.png` | 法宝 | ⚔️ | a slender immortal sword pointing upward, jade hilt, subtle qi trail | data.js:227 |
| 2 | `ic_slot_head.png` | 头盔 | 🪖 | an ornate immortal crown-helmet, gold and jade, feather crest | data.js:228 |
| 3 | `ic_slot_body.png` | 道袍 | 🥋 | a folded daoist robe with cloud embroidery and a jade sash | data.js:229 |
| 4 | `ic_slot_arm.png` | 护腕 | 🧤 | a pair of armored wrist bracers with rune plates | data.js:230 |
| 5 | `ic_slot_boot.png` | 云靴 | 🥾 | a pair of cloud-patterned immortal boots with tiny clouds under the soles | data.js:231 |
| 6 | `ic_slot_neck.png` | 项链 | 📿 | a jade bead necklace with a small gold pendant | data.js:232 |
| 7 | `ic_slot_ring.png` | 戒指 | 💍 | a gold ring set with a green jade gemstone | data.js:233 |
| 8 | `ic_slot_talis.png` | 护符 | 🎴 | a hanging protective talisman card with a rune and tassel | data.js:234 |

#### 3.3 洞府建筑图标（8 张 · 风格 B · 导出 128×128）

8 座建筑，原 emoji 在 `js/data.js:303-310`。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ic_bld_juling.png` | 聚灵大阵 | 🔯 | a circular rune formation on stone slabs, swirling spirit energy rising | data.js:303 |
| 2 | `ic_bld_lintian.png` | 灵田 | 🌾 | a small terraced herb field with glowing green sprouts in neat plots | data.js:304 |
| 3 | `ic_bld_danfang.png` | 炼丹房 | 🔥 | a stone alchemy chamber with a bronze furnace and rising flame | data.js:305 |
| 4 | `ic_bld_cangjing.png` | 藏经阁 | 📚 | a multi-tier wooden pagoda library with hanging scrolls and lanterns | data.js:306 |
| 5 | `ic_bld_lingshi.png` | 灵石矿脉 | 💠 | a rocky mine vein studded with glowing cyan spirit stones | data.js:307 |
| 6 | `ic_bld_shouyuan.png` | 灵兽园 | 🏡 | a fenced beast garden with a small pen, feeding trough and paw prints | data.js:308 |
| 7 | `ic_bld_hushan.png` | 护山大阵 | 🛡️ | a translucent golden barrier dome over a small mountain peak | data.js:309 |
| 8 | `ic_bld_wudao.png` | 悟道台 | ☯️ | a circular stone meditation platform with a taiji pattern and floating runes | data.js:310 |

#### 3.4 顶栏资源图标（6 张 · 风格 C · 导出 48×48）

`index.html:73-78` 的 6 个资源位。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ic_res_stone.png` | 灵石 | 💠 | a single faceted cyan spirit stone with gold energy veins | index.html:73 |
| 2 | `ic_res_power.png` | 战力 | ⚔️ | a crossed immortal sword and saber behind a small round shield emblem | index.html:74 |
| 3 | `ic_res_qi.png` | 修为/秒 | 🔮 | a glowing jade-green orb of qi with an orbiting ring of light | index.html:75 |
| 4 | `ic_res_contrib.png` | 贡献 | 📜 | a bronze sect token tablet with a seal rune and tassel | index.html:76 |
| 5 | `ic_res_fate.png` | 天命 | ☯️ | a gold-and-jade taiji symbol with a small celestial ring of stars | index.html:77 |
| 6 | `ic_res_time.png` | 在线 | ⏱ | a small ancient sundial with a golden pointer and carved base | index.html:78 |

#### 3.5 UI 状态符号（12 张 · 风格 D · 导出 40×40）

散落在 `js/ui.js` 与 `js/items.js`。`🌾 灵田可收获` 复用 `ic_bld_lintian.png`。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ic_ui_warn.png` | 丹毒/心魔告警 | ⚠ | a bold warning triangle with an exclamation mark, gold-orange | ui.js:73-74 |
| 2 | `ic_ui_star.png` | 神通已解锁 | ✦ | a four-pointed sparkle star, gold | ui.js:222 |
| 3 | `ic_ui_lock.png` | 未解锁/词缀锁定 | 🔒 | a closed padlock, gold | ui.js:222,481,825 |
| 4 | `ic_ui_trophy.png` | 成就达成/天骄已胜 | 🏆 | a small trophy cup, gold | ui.js:398,825 |
| 5 | `ic_ui_grow.png` | 灵田生长中 | 🌱 | a small green sprout with two leaves | ui.js:686 |
| 6 | `ic_ui_plus.png` | 空地种植 | ➕ | a bold plus sign inside a thin circle, gold | ui.js:691 |
| 7 | `ic_ui_vs.png` | 战斗VS标记 | ⚔ | two crossed swords, gold | ui.js:296 |
| 8 | `ic_ui_unknown.png` | 未知物品兜底 | ❓ | a question mark inside a thin rounded frame, gold | items.js:71 |
| 9 | `ic_ui_up.png` | 战力提升 | ↑ | a bold upward arrow, jade green | ui.js:474 |
| 10 | `ic_ui_down.png` | 战力下降 | ↓ | a bold downward arrow, red | ui.js:474 |
| 11 | `ic_ui_check.png` | 已完成/首领已击败 | ✔ ✓ | a bold check mark, jade green | ui.js:252,768 |
| 12 | `ic_ui_circle.png` | 未完成 | ○ | a thin hollow circle outline, dim grey-gold | ui.js:768 |

#### 3.6 站点图标（1 张 · 风格 D · 导出 64×64）

`index.html:7` 的 favicon 目前是 data-URI 里的百分号编码 emoji（`%E2%9A%94%EF%B8%8F`），需单独处理。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `favicon.png` | 浏览器标签页图标 | ⚔️ | app icon, a stylized gold immortal sword on a deep ink-blue rounded square, xianxia style, flat vector, centered | index.html:7 |

### 妖兽层（72 张）— 现有 4 张图被复用成 61 处，另有两处面板完全没有立绘

#### 3.7 区域小怪（42 张 · 风格 M · 导出 1024×1024）

14 个区域 × 3 只 = **42 只**，目前只在 4 张图里轮换（全量出图，不做合并）。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `mob_qingyun_wolf.png` | 青云狼 | mob_wolf.png | a lean grey-green wolf with wind-swept fur and a faint cyan wind aura, snarling | data.js:109 |
| 2 | `mob_spirit_rabbit.png` | 山野灵兔 | pet_fox.png | a plump wild spirit rabbit with soft brown fur and faintly glowing eyes | data.js:109 |
| 3 | `mob_grey_mandrill.png` | 灰毛山魈 | mob_dragon.png | a grey-furred mountain mandrill with a fierce blue-red face and bared fangs | data.js:109 |
| 4 | `mob_bamboo_viper.png` | 竹叶青蛇 | mob_dragon.png | an emerald green bamboo viper coiled on a bamboo branch, tongue flicking | data.js:110 |
| 5 | `mob_stone_macaque.png` | 灵明石猴 | pet_fox.png | a stone-skinned spiritual macaque with glowing runes carved on its body | data.js:110 |
| 6 | `mob_poison_frog.png` | 毒瘴血蛙 | mob_wolf.png | a bloated blood-red frog surrounded by purple venom mist, bulging eyes | data.js:110 |
| 7 | `mob_glow_finch.png` | 落霞雀 | pet_fox.png | a small bird with sunset-orange and rose feathers and a glowing tail | data.js:111 |
| 8 | `mob_red_boar.png` | 赤眼野猪 | mob_wolf.png | a black wild boar with glowing red eyes, sharp tusks and bristled mane | data.js:111 |
| 9 | `mob_sand_rogue.png` | 沙盗散修 | boss_ghost.png | a ragged rogue cultivator in desert cloth holding a curved blade | data.js:111 |
| 10 | `mob_blackwind_bandit.png` | 黑风盗 | boss_ghost.png | a masked bandit in dark leather armor wielding twin daggers | data.js:112 |
| 11 | `mob_ironback_bear.png` | 铁背苍熊 | mob_wolf.png | a huge brown bear with iron-plated back plates, roaring | data.js:112 |
| 12 | `mob_goldrat.png` | 噬金鼠 | pet_fox.png | a rat with golden teeth and metallic fur, gnawing a chunk of ore | data.js:112 |
| 13 | `mob_tiger.png` | 斑斓猛虎 | mob_wolf.png | a fierce striped tiger with amber eyes, muscular build, mid-prowl | data.js:113 |
| 14 | `mob_stone_beast.png` | 石甲巨兽 | mob_dragon.png | a hulking beast covered in cracked stone armor plates, moss on its back | data.js:113 |
| 15 | `mob_cyan_eagle.png` | 青翼鹰 | pet_fox.png | a large eagle with cyan-blue wings and sharp talons, wings spread | data.js:113 |
| 16 | `mob_wandering_ghost.png` | 孤魂野鬼 | boss_ghost.png | a lone wandering ghost in a tattered white shroud with hollow dark eyes | data.js:114 |
| 17 | `mob_bone_general.png` | 白骨战将 | boss_ghost.png | a skeletal warrior in corroded ancient armor holding a bone spear | data.js:114 |
| 18 | `mob_ghostface_spider.png` | 鬼面蛛 | mob_dragon.png | a giant spider with a ghostly human-face pattern on its abdomen | data.js:114 |
| 19 | `mob_flame_lizard.png` | 火焰蜥 | mob_dragon.png | a lizard wreathed in flames, orange-red scales, embers rising | data.js:115 |
| 20 | `mob_magma_beast.png` | 岩浆巨兽 | mob_wolf.png | a massive beast with cracked magma skin and glowing molten veins | data.js:115 |
| 21 | `mob_threefoot_crow.png` | 三足火鸦 | pet_fox.png | a three-legged crow with blazing feathers and burning eyes | data.js:115 |
| 22 | `mob_ice_wolf.png` | 冰原狼 | mob_wolf.png | an ice wolf with white-blue frost fur and freezing breath | data.js:116 |
| 23 | `mob_frost_rhino.png` | 霜甲犀 | mob_dragon.png | a rhinoceros with a frost-armored hide and a crystalline icy horn | data.js:116 |
| 24 | `mob_snow_wraith.png` | 雪魅 | boss_ghost.png | a pale female snow wraith in flowing white robes, icy mist around her | data.js:116 |
| 25 | `mob_thunder_eel.png` | 雷纹鳗 | mob_dragon.png | an eel with lightning-patterned scales and crackling electricity along its body | data.js:117 |
| 26 | `mob_thunder_eagle.png` | 雷鹰 | pet_fox.png | an eagle with crackling lightning feathers and stormy eyes | data.js:117 |
| 27 | `mob_magnet_golem.png` | 磁暴石灵 | mob_wolf.png | a stone elemental crackling with magnetic storm energy, rocks orbiting it | data.js:117 |
| 28 | `mob_sand_scorpion.png` | 沙蝎 | mob_dragon.png | a giant sand scorpion with a golden stinger and armored carapace | data.js:118 |
| 29 | `mob_sand_worm.png` | 噬沙巨虫 | mob_wolf.png | a huge burrowing worm rearing up with a circular toothed maw | data.js:118 |
| 30 | `mob_desert_chief.png` | 沙匪首领 | boss_ghost.png | a scarred desert bandit chief in dark robes swinging a scimitar | data.js:118 |
| 31 | `mob_star_beast.png` | 星兽 | mob_wolf.png | a beast made of condensed starlight with constellation patterns on its hide | data.js:119 |
| 32 | `mob_meteor_demon.png` | 陨星魔 | boss_ghost.png | a demon with a meteorite body and burning cracks, trailing embers | data.js:119 |
| 33 | `mob_void_wisp.png` | 虚空游魂 | boss_ghost.png | a drifting void wraith, translucent purple, empty glowing eyes | data.js:119 |
| 34 | `mob_immortal_servant.png` | 仙灵侍 | pet_fox.png | an immortal attendant in white celestial robes holding a jade tablet | data.js:120 |
| 35 | `mob_ancient_soul.png` | 古仙残魂 | boss_ghost.png | the translucent golden remnant soul of an ancient immortal | data.js:120 |
| 36 | `mob_golden_roc.png` | 金翅大鹏 | pet_fox.png | a giant golden-winged roc, mythic bird of prey, wings spread wide | data.js:120 |
| 37 | `mob_heaven_soldier.png` | 天庭天兵 | boss_ghost.png | a celestial soldier in ornate gold-and-white armor holding a halberd | data.js:121 |
| 38 | `mob_palace_beast.png` | 仙宫灵兽 | mob_wolf.png | a celestial palace guardian beast, white fur with gold ornaments | data.js:121 |
| 39 | `mob_star_general.png` | 星宿神将 | mob_dragon.png | a star-lord general in constellation-patterned armor with a star blade | data.js:121 |
| 40 | `mob_chaos_beast.png` | 混沌凶兽 | mob_dragon.png | a chaotic beast with a shifting void-black body and many eyes | data.js:122 |
| 41 | `mob_void_shadow.png` | 虚无之影 | boss_ghost.png | a shadowy faceless void figure with dark tendrils reaching out | data.js:122 |
| 42 | `mob_dao_echo.png` | 大道残影 | boss_ghost.png | a faint golden silhouette of the great dao, covered in glowing runes | data.js:122 |

#### 3.8 区域首领（14 张 · 风格 MB · 导出 1024×1024）

14 个区域各 1 只，**优先度最高**——首领是区域解锁的里程碑。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `boss_howling_wolf.png` | 啸月狼王 | mob_wolf.png | a giant alpha wolf howling at the moon, silver fur, moonlight aura | data.js:109 |
| 2 | `boss_bamboo_python.png` | 竹海灵蟒 | mob_dragon.png | a colossal emerald python coiled among bamboo, spirit aura, scaled hood | data.js:110 |
| 3 | `boss_sunset_swordsman.png` | 落霞剑客 | boss_ghost.png | a wandering swordsman in sunset-red robes drawing a glowing blade | data.js:111 |
| 4 | `boss_blackwind_chief.png` | 黑风寨主 | boss_ghost.png | a towering bandit chieftain in a dark cloak hefting a great axe | data.js:112 |
| 5 | `boss_beast_king.png` | 万兽之王 | mob_wolf.png | a giant lion-tiger hybrid beast king with a crown-like mane, roaring | data.js:113 |
| 6 | `boss_nether_cultivator.png` | 幽冥鬼修 | boss_ghost.png | a ghostly cultivator in black robes holding a ghost lantern, yin energy swirling | data.js:114 |
| 7 | `boss_flame_dragon.png` | 赤炎蛟龙 | mob_dragon.png | a crimson flame flood-dragon with burning scales and blazing mane | data.js:115 |
| 8 | `boss_ice_phoenix.png` | 北溟冰凤 | pet_fox.png | a frost phoenix with icy blue-white feathers and a trailing frozen tail | data.js:116 |
| 9 | `boss_thunder_king.png` | 天雷兽王 | mob_dragon.png | a thunder beast king with lightning horns and a crackling electric mane | data.js:117 |
| 10 | `boss_desert_demon.png` | 荒漠古魔 | boss_ghost.png | an ancient mummified desert demon giant wrapped in dark magic and bandages | data.js:118 |
| 11 | `boss_void_whale.png` | 太虚古鲸 | mob_dragon.png | a colossal void whale swimming through starry space, glowing runes on its hide | data.js:119 |
| 12 | `boss_ancient_general.png` | 远古仙将 | boss_ghost.png | an ancient immortal general in golden armor wielding a divine halberd | data.js:120 |
| 13 | `boss_heaven_lord.png` | 九天仙尊 | boss_ghost.png | a supreme celestial lord in white-gold robes with nine halos behind him | data.js:121 |
| 14 | `boss_chaos_god.png` | 混沌魔神 | mob_dragon.png | a chaos demon god with a void body, cosmic eyes and shattered space around it | data.js:122 |

#### 3.9 灵兽立绘（4 张 · 风格 P · 导出 1024×1024）

5 只灵兽只有「九尾白狐」有专属图，其余 4 只借用怪物图（玄龟甚至复用了龙的立绘）。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `pet_wolf.png` | 青云天狼 | mob_wolf.png（复用怪物） | a young azure sky-wolf companion with wind aura, loyal alert pose | data.js:325 |
| 2 | `pet_dragon.png` | 赤炎蛟 | mob_dragon.png（复用怪物） | a small crimson flame serpent-dragon companion, embers around it | data.js:326 |
| 3 | `pet_ghost.png` | 幽冥鬼侍 | boss_ghost.png（复用怪物） | a ghostly attendant spirit companion wreathed in purple-blue flames | data.js:327 |
| 4 | `pet_turtle.png` | 玄龟 | mob_dragon.png（**错配**） | a dark jade-shelled mystic turtle companion with glowing runes on its shell | data.js:328 |

#### 3.10 世界妖魔立绘（4 张 · 风格 MB · 导出 1024×1024）

`js/world.js:610` 的 4 只世界妖魔目前**纯文字渲染，没有任何立绘**。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `wb_sky_ape.png` | 噬天魔猿 | 无（纯文字） | a colossal demon ape that devours the sky, black fur, crimson eyes, mouth open | world.js:610 |
| 2 | `wb_ninehell_phoenix.png` | 九幽冥凤 | 无（纯文字） | a nine-hell dark phoenix wreathed in purple-black flames, spreading wings | world.js:610 |
| 3 | `wb_primordial_dragon.png` | 太古苍龙 | 无（纯文字） | an immense primordial azure dragon coiling through the air, ancient and majestic | world.js:610 |
| 4 | `wb_chaos_god.png` | 混沌凶神 | 无（纯文字） | a chaos god of destruction with a void body cracked by cosmic energy | world.js:610 |

#### 3.11 天骄榜立绘（8 张 · 风格 H · 导出 1024×1024）

`js/world.js:689` 的 8 位天骄目前**纯文字**（名字 + 战力 + 挑战按钮）。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `rival_li_hanshan.png` | 剑痴·李寒山 | 无（纯文字） | a cold sword fanatic cultivator in blue robes holding a chipped ancient sword | world.js:689 |
| 2 | `rival_su_ruoxue.png` | 丹尊·苏若雪 | 无（纯文字） | a female alchemy master in white robes with a floating pill furnace | world.js:689 |
| 3 | `rival_yan_shisan.png` | 刀皇·燕十三 | 无（纯文字） | a saber emperor in black-red armor resting a massive blade on his shoulder | world.js:689 |
| 4 | `rival_yin_wujiu.png` | 魔君·殷无咎 | 无（纯文字） | a demon lord in dark purple robes with demonic aura and a horned crown | world.js:689 |
| 5 | `rival_jiang_taixu.png` | 雷帝·姜太虚 | 无（纯文字） | a thunder emperor in gold armor with a lightning crown and crackling aura | world.js:689 |
| 6 | `rival_gui_wuchang.png` | 幽冥子·鬼无常 | 无（纯文字） | a netherworld ghost cultivator holding a chain sickle, pale mask | world.js:689 |
| 7 | `rival_xuanji.png` | 天机子·玄玑 | 无（纯文字） | a heavenly-mechanism diviner with star charts and a floating compass | world.js:689 |
| 8 | `rival_ye_guhong.png` | 剑仙·叶孤鸿 | 无（纯文字） | a sword immortal in white robes with a flying sword orbiting him | world.js:689 |

### 场景层（14 张）— 每个区域一张专属场景图

#### 3.12 区域场景背景（14 张 · 风格 BG · 导出 1536×1024）

14 个区域目前共用 5 张通用背景。**注意：`D.AREAS[].img` 字段是死配置 —— 全项目没有任何代码读取它**，换图的同时必须接线。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `bg_area01_qingyun.png` | 青云山脚 | bg_battle.png | the foot of a misty green mountain at dawn, a winding trail, distant mortal village, pine trees | data.js:109 |
| 2 | `bg_area02_bamboo.png` | 幽篁竹海 | bg_battle.png | a vast emerald bamboo sea with drifting mist and shafts of light between stalks | data.js:110 |
| 3 | `bg_area03_sunset.png` | 落霞谷 | bg_battle.png | a valley at sunset, molten-gold clouds, scattered cultivator camps, winding river | data.js:111 |
| 4 | `bg_area04_blackwind.png` | 黑风岭 | bg_battle.png | a dark wind-swept ridge with black rocks, tattered bandit banners, storm clouds | data.js:112 |
| 5 | `bg_area05_beastrange.png` | 万兽山脉 | bg_ruins.png | a wild mountain range strewn with giant bones, beast silhouettes on the cliffs | data.js:113 |
| 6 | `bg_area06_abyss.png` | 幽冥渊 | bg_ruins.png | a bottomless yin abyss with green ghost fire, drifting spirits, ruined stone pillars | data.js:114 |
| 7 | `bg_area07_flamefield.png` | 赤炎火域 | bg_tribulation.png | a scorched volcanic field with lava rivers, fire spouts and ash-filled sky | data.js:115 |
| 8 | `bg_area08_iceplain.png` | 北溟冰原 | bg_ruins.png | an endless frozen plain with jagged ice spires and a green aurora sky | data.js:116 |
| 9 | `bg_area09_thundermarsh.png` | 天雷泽 | bg_tribulation.png | a storm marsh with towering thunderclouds and lightning striking the water | data.js:117 |
| 10 | `bg_area10_desert.png` | 无尽荒漠 | bg_ruins.png | an endless desert with half-buried colossal demon bones and blowing sand | data.js:118 |
| 11 | `bg_area11_starvoid.png` | 太虚星空 | bg_main.png | a starry void with a river of stars, floating shattered rocks and nebula clouds | data.js:119 |
| 12 | `bg_area12_immortalruins.png` | 上古仙域 | bg_sect.png | ruins of an ancient immortal palace among clouds, broken jade pillars | data.js:120 |
| 13 | `bg_area13_heaven.png` | 九天仙界 | bg_sect.png | a celestial heaven realm with jade palaces, floating islands and golden clouds | data.js:121 |
| 14 | `bg_area14_chaosvoid.png` | 混沌虚空 | bg_main.png | the end of all things, a chaotic void with swirling primordial energy and broken space | data.js:122 |

### 界面层（181 张）— 把纯文字交互改造成可视化界面所需的全部图片资源

#### 3.13 创建角色 · 灵根（7 张 · 风格 CA · 导出 512×512）

`index.html:33` 的灵根选择目前是纯文字 chip（名称 + 数值），7 种灵根无任何图形。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `root_wuling.png` | 五灵根（伪灵根） | — | five intertwined elemental wisps (metal wood water fire earth) forming a chaotic dim knot | — |
| 2 | `root_siling.png` | 四灵根 | — | four elemental wisps (metal wood water fire) circling unevenly, slightly disordered | — |
| 3 | `root_sanling.png` | 三灵根 | — | three elemental wisps (metal wood water) circling in balance, steady glow | — |
| 4 | `root_shuangling.png` | 双灵根 | — | two bright elemental wisps (water and fire) intertwined in harmony, clear light | — |
| 5 | `root_bianyi.png` | 变异灵根 | — | a storm of wind, lightning, ice and dark energy swirling into a single sigil | — |
| 6 | `root_tianling.png` | 天灵根 | — | a single pure elemental wisp radiating brilliant white-gold heavenly light | — |
| 7 | `root_hundun.png` | 混沌灵根 | — | a primordial chaos vortex where all colors merge into white, cosmic scale | — |

#### 3.14 创建角色 · 体质（8 张 · 风格 CA · 导出 512×512）

`index.html:40` 的体质选择同样是纯文字，8 种体质无图形。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `body_fanti.png` | 凡体 | — | a plain unadorned human silhouette outline, simple grey tone | — |
| 2 | `body_lingti.png` | 灵体 | — | a translucent human silhouette with glowing jade meridians inside | — |
| 3 | `body_daoti.png` | 道体 | — | a human silhouette with a glowing taiji pattern at its core | — |
| 4 | `body_xianti.png` | 仙体 | — | a radiant human silhouette surrounded by golden celestial light and floating runes | — |
| 5 | `body_jianxin.png` | 剑心通明 | — | a glowing sword piercing a human heart silhouette, sharp white light | — |
| 6 | `body_xuanyin.png` | 玄阴之体 | — | a human silhouette wrapped in cold dark-yin mist and pale moonlight | — |
| 7 | `body_jiuyang.png` | 九阳之体 | — | a human silhouette blazing with nine golden suns of fire | — |
| 8 | `body_hundunti.png` | 混沌道胎 | — | a fetal human silhouette inside a cosmic chaos egg of primordial energy | — |

#### 3.15 创建角色 · 出身（6 张 · 风格 CA · 导出 512×512）

`index.html:45` 的出身选择纯文字，6 种出身无图形。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `origin_shancun.png` | 山村少年 | — | a humble village boy silhouette carrying firewood on a misty mountain path | — |
| 2 | `origin_shijia.png` | 没落世家 | — | a worn noble family crest beside a half-empty treasure chest | — |
| 3 | `origin_yigu.png` | 宗门遗孤 | — | a lone child silhouette standing before the ruins of a sect gate | — |
| 4 | `origin_chuancheng.png` | 上古传承 | — | ancient glowing memory fragments and a jade slip descending from light | — |
| 5 | `origin_sanxiu.png` | 散修孤儿 | — | a wandering youth with a worn pack and a bamboo staff on a long road | — |
| 6 | `origin_shanggu.png` | 坊市商贾 | — | a merchant abacus with coin strings and a rolled ledger | — |

#### 3.16 宗门徽记（5 张 · 风格 E · 导出 256×256）

`js/ui.js:597` 未加入宗门时是纯文字卡片（宗门名 + 描述 + 加成），无徽记。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `sect_qingyun.png` | 青云宗 | — | a serene sect emblem of azure clouds above a mountain peak | — |
| 2 | `sect_wanjian.png` | 万剑阁 | — | a sect emblem of countless swords radiating around a sword tower | — |
| 3 | `sect_danding.png` | 丹鼎宗 | — | a sect emblem of a bronze alchemy cauldron with flame and a floating pill | — |
| 4 | `sect_tianji.png` | 天机阁 | — | a sect emblem of an astrolabe with star charts and a compass | — |
| 5 | `sect_youming.png` | 幽冥殿 | — | a sect emblem of a dark hall with a skull motif and ghost fire | — |

#### 3.17 宗门职位徽章（6 张 · 风格 E · 导出 192×192）

`js/ui.js:630` 职位只是文字（外门弟子 → 宗主），无徽章。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `rank_1.png` | 外门弟子 | — | a plain bronze sect disciple token, simple and unadorned | — |
| 2 | `rank_2.png` | 内门弟子 | — | a silver sect disciple token with a cloud pattern | — |
| 3 | `rank_3.png` | 真传弟子 | — | a gold sect disciple token with a jade inlay | — |
| 4 | `rank_4.png` | 长老 | — | a jade-and-gold elder badge with an ancient seal | — |
| 5 | `rank_5.png` | 副宗主 | — | an ornate dark-gold vice-leader badge with twin dragons | — |
| 6 | `rank_6.png` | 宗主 | — | a supreme sect-leader badge, gold with nine dragons and a jade crown | — |

#### 3.18 宗门大比对手（5 张 · 风格 H · 导出 1024×1024）

`js/world.js:204` 的 5 位大比对手目前只有名字，无立绘。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `war_1.png` | 同门弟子 | — | a young sect disciple in plain blue robes holding a practice sword | — |
| 2 | `war_2.png` | 内门翘楚 | — | a confident inner-sect disciple in white robes with a jade pendant | — |
| 3 | `war_3.png` | 真传师兄 | — | a true-disciple senior brother in silver-trimmed robes, composed stance | — |
| 4 | `war_4.png` | 执事长老 | — | a stern sect elder in dark gold robes holding a command token | — |
| 5 | `war_5.png` | 首席大师兄 | — | the chief senior brother in ornate robes wielding a legendary sword | — |

#### 3.19 功法图标（18 张 · 风格 SI · 导出 128×128）

`js/ui.js:566` 的功法卡片只有文字（名称 + 类型 + 描述），18 门功法无图标。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `skill_s_jianqi.png` | 基础剑诀 | — | a simple sword-slash rune, clean single stroke | — |
| 2 | `skill_s_huoyan.png` | 三昧真火 | — | a samadhi flame rune with three tongues of fire | — |
| 3 | `skill_s_leiyin.png` | 掌心雷 | — | a thunder rune shaped like an open palm releasing lightning | — |
| 4 | `skill_s_bingfeng.png` | 玄冰封印 | — | a frost seal rune, ice crystal bound by a ring | — |
| 5 | `skill_s_wanfo.png` | 万剑归宗 | — | a rune of countless swords converging into a single point | — |
| 6 | `skill_s_fanxu.png` | 返虚神光 | — | a returning-void radiance rune with concentric light rings | — |
| 7 | `skill_s_kaitian.png` | 开天斧法 | — | a rune of a great axe cleaving the sky apart | — |
| 8 | `skill_s_hundun.png` | 混沌劫光 | — | a chaos tribulation rune, void lightning in a spiral | — |
| 9 | `skill_p_tuna.png` | 太上吐纳诀 | — | a breathing circulation rune, qi spiraling through a body outline | — |
| 10 | `skill_p_jingang.png` | 金刚不坏功 | — | a vajra indestructibility rune, diamond-hard shield sigil | — |
| 11 | `skill_p_xingyi.png` | 星移步法 | — | a star-shift footwork rune with a constellation trail | — |
| 12 | `skill_p_jiansha.png` | 杀伐剑意 | — | a killing-intent sword rune, sharp crimson blade sigil | — |
| 13 | `skill_p_wuxin.png` | 无心诀 | — | a no-mind rune, an empty circle with a faint fading heart | — |
| 14 | `skill_p_changsheng.png` | 长生经 | — | a longevity rune, endless knot entwined with a life tree | — |
| 15 | `skill_p_yinling.png` | 引灵秘术 | — | a spirit-guiding rune, qi streams converging into a hand seal | — |
| 16 | `skill_p_daoyun.png` | 道韵天成 | — | a dao-rhythm rune, natural concentric ripples around a lotus | — |
| 17 | `skill_p_taixu.png` | 太虚纳灵诀 | — | a grand-void qi-absorption rune, an empty sphere drinking light | — |
| 18 | `skill_p_hundun.png` | 混沌大道 | — | a chaos-great-dao rune, taiji dissolving into primordial chaos | — |

#### 3.20 神通图标（6 张 · 风格 SI · 导出 128×128）

`js/ui.js:222` 的神通列表只有 ✦/🔒 符号与文字，6 个神通无图标。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `st1.png` | 剑心通明 | — | a sword-heart clarity rune, an eye set inside a sword blade | — |
| 2 | `st2.png` | 真元护体 | — | a true-essence ward rune, a protective sphere of light | — |
| 3 | `st3.png` | 五行遁术 | — | a five-element escape rune, five colored wisps slipping through space | — |
| 4 | `st4.png` | 法相天地 | — | a dharma-form rune, a giant silhouette looming behind a small one | — |
| 5 | `st5.png` | 阴阳轮转 | — | a yin-yang rotation rune, taiji turning with a rebirth spiral | — |
| 6 | `st6.png` | 大道无形 | — | a formless-great-dao rune, an invisible blade of pure light | — |

#### 3.21 灵兽天赋技图标（6 张 · 风格 SI · 导出 96×96）

`js/ui.js:718` 的灵兽天赋技是纯文字标签（`.pskill`），6 个技能无图标。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `pskill_ps1.png` | 噬咬 | — | a beast bite rune, two fang marks | — |
| 2 | `pskill_ps2.png` | 护主 | — | a guardian beast rune, a shield with a paw print | — |
| 3 | `pskill_ps3.png` | 疾风 | — | a gale rune, swift wind lines | — |
| 4 | `pskill_ps4.png` | 狂暴 | — | a berserk rune, a roaring beast head with rage aura | — |
| 5 | `pskill_ps5.png` | 吸髓 | — | a marrow-drain rune, a blood drop spiral | — |
| 6 | `pskill_ps6.png` | 坚甲 | — | a hard-shell rune, an armored scale plate | — |

#### 3.22 战斗状态 buff 图标（5 张 · 风格 BF · 导出 64×64）

`js/ui.js:94` 的侧栏状态区是纯文字（`C.buffName()` 返回的中文名），无图标。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `buff_atk.png` | 烈焰（攻击+） | — | a flame symbol inside a thin round frame | — |
| 2 | `buff_def.png` | 护体（防御+） | — | a shield symbol inside a thin round frame | — |
| 3 | `buff_crit.png` | 暴怒（暴击+） | — | a bursting star symbol inside a thin round frame | — |
| 4 | `buff_break.png` | 破境（突破率+） | — | an upward chevron with a crack symbol inside a thin round frame | — |
| 5 | `buff_qi.png` | 悟道（修炼+） | — | a lotus symbol inside a thin round frame | — |

#### 3.23 秘境入口图（3 张 · 风格 SEC · 导出 512×512）

`js/ui.js:323` 的秘境选择是 3 个纯文字按钮（普通 / 精英 / 地狱），无任何图形。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `secret_normal.png` | 普通秘境 | — | a weathered stone gate portal with faint green runes | — |
| 2 | `secret_elite.png` | 精英秘境 | — | a blue-glowing ancient portal with swirling elite energy | — |
| 3 | `secret_hell.png` | 地狱秘境 | — | a crimson hellish portal with demonic runes and licking fire | — |

#### 3.24 奇遇插画（14 张 · 风格 EV · 导出 1024×768）

`js/ui.js:753` 的奇遇页**完全没有任何图形** —— 只有一段文字 + 2~3 个抉择按钮。14 个事件各需一张插画。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `event_e1.png` | 灵草与毒蛇 | — | a mountain stream where a glowing herb grows beside a striking green viper | — |
| 2 | `event_e2.png` | 垂死老修士 | — | a dying old cultivator slumped by the roadside clutching an old book | — |
| 3 | `event_e3.png` | 山洞灵气波动 | — | a dark cave mouth leaking faint spiritual light, treasure glimmer inside | — |
| 4 | `event_e4.png` | 天降甘霖 | — | auspicious rain falling over a mountain with dense visible spiritual energy | — |
| 5 | `event_e5.png` | 散修兜售储物袋 | — | a shifty rogue cultivator offering a suspicious storage pouch | — |
| 6 | `event_e6.png` | 雷云渡劫 | — | thunder clouds rolling as a distant cultivator undergoes tribulation | — |
| 7 | `event_e7.png` | 炼丹宗师缺材 | — | an alchemy master frowning at a nearly empty ingredient tray | — |
| 8 | `event_e8.png` | 古碑参悟 | — | an ancient weathered stone stele covered in faded glowing script | — |
| 9 | `event_e9.png` | 铸剑大师求材 | — | a master swordsmith examining refined gold ore at a glowing forge | — |
| 10 | `event_e10.png` | 灵药园妖虫 | — | an herb garden being devoured by demonic insects | — |
| 11 | `event_e11.png` | 古洞灵兽蛋 | — | a glowing spirit-beast egg with runes on its shell inside an ancient cave | — |
| 12 | `event_e12.png` | 血阵屠村 | — | a blood ritual formation encircling a burning village | — |
| 13 | `event_e13.png` | 天降流星 | — | a meteor streaking down to earth while cultivators rush toward the impact | — |
| 14 | `event_e14.png` | 上古洞府邀约 | — | two cultivators agreeing before the entrance of an ancient cave mansion | — |

#### 3.25 道途章节印章（15 张 · 风格 QC · 导出 192×192）

`js/ui.js:767` 的道途主线是纯文字列表（✔/○ + 描述），15 个章节无图形。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `quest_01.png` | 第 1 章 初窥仙途 | — | a stone seal carved with a single rising qi wisp | — |
| 2 | `quest_02.png` | 第 2 章 凝聚金丹 | — | a stone seal carved with a golden core pearl | — |
| 3 | `quest_03.png` | 第 3 章 斩妖除魔 | — | a stone seal carved with a broken demon horn | — |
| 4 | `quest_04.png` | 第 4 章 拜入宗门 | — | a stone seal carved with a sect gate | — |
| 5 | `quest_05.png` | 第 5 章 元婴出窍 | — | a stone seal carved with an infant spirit rising above a lotus | — |
| 6 | `quest_06.png` | 第 6 章 丹道初成 | — | a stone seal carved with a pill and a flame | — |
| 7 | `quest_07.png` | 第 7 章 神兵利器 | — | a stone seal carved with a hammer and an anvil | — |
| 8 | `quest_08.png` | 第 8 章 化神显威 | — | a stone seal carved with a spirit leaving a body | — |
| 9 | `quest_09.png` | 第 9 章 灵兽相伴 | — | a stone seal carved with a paw print and a jade collar | — |
| 10 | `quest_10.png` | 第 10 章 踏遍山河 | — | a stone seal carved with a mountain range map | — |
| 11 | `quest_11.png` | 第 11 章 天骄扬名 | — | a stone seal carved with a laurel and a name tablet | — |
| 12 | `quest_12.png` | 第 12 章 半步登仙 | — | a stone seal carved with a half-ascended immortal figure | — |
| 13 | `quest_13.png` | 第 13 章 洞府兴盛 | — | a stone seal carved with a cave dwelling courtyard | — |
| 14 | `quest_14.png` | 第 14 章 渡劫飞升 | — | a stone seal carved with tribulation lightning and a rising figure | — |
| 15 | `quest_15.png` | 第 15 章 道祖之境 | — | a stone seal carved with a taiji and nine eternal rings | — |

#### 3.26 成就勋章（44 张 · 风格 E · 导出 192×192）

`js/ui.js:825` 的成就卡只有 🏆/🔒 与文字，44 个成就无勋章（全量出图，不做分类合并）。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `ach_a_kill1.png` | 初露锋芒 | — | a bronze medallion with a single small sword scratch mark | — |
| 2 | `ach_a_kill2.png` | 斩妖除魔 | — | a silver medallion with a demon horn crossed by a blade | — |
| 3 | `ach_a_kill3.png` | 血染苍穹 | — | a crimson medallion with a sky drenched in blood and a sword | — |
| 4 | `ach_a_boss1.png` | 初斩强敌 | — | a bronze medallion with a broken crown | — |
| 5 | `ach_a_boss2.png` | 威震一方 | — | a gold medallion with a mountain and a banner | — |
| 6 | `ach_a_lv10.png` | 筑基大成 | — | a jade medallion with a stable foundation stone platform | — |
| 7 | `ach_a_lv20.png` | 金丹结成 | — | a gold medallion with a glowing golden core pearl | — |
| 8 | `ach_a_lv30.png` | 元婴出窍 | — | a violet medallion with an infant spirit above a lotus | — |
| 9 | `ach_a_lv40.png` | 化神显威 | — | a cyan medallion with a spirit form radiating clouds | — |
| 10 | `ach_a_lv50.png` | 半步登仙 | — | a white-gold medallion with a half-ascended immortal silhouette | — |
| 11 | `ach_a_lv56.png` | 道祖之境 | — | a supreme medallion with nine rings around a taiji, eternal glow | — |
| 12 | `ach_a_pill1.png` | 初识丹道 | — | a bronze medallion with a small pill and a flame | — |
| 13 | `ach_a_pill2.png` | 丹道小成 | — | a gold medallion with a cauldron and rising pill fragrance | — |
| 14 | `ach_a_stone1.png` | 小有身家 | — | a bronze medallion with a small pile of spirit stones | — |
| 15 | `ach_a_stone2.png` | 富甲一方 | — | a gold medallion with a mountain of spirit stones and coins | — |
| 16 | `ach_a_equip1.png` | 神兵在手 | — | a violet medallion with a radiant immortal weapon | — |
| 17 | `ach_a_enh1.png` | 千锤百炼 | — | a medallion with a hammer striking an anvil and ten sparks | — |
| 18 | `ach_a_sect1.png` | 拜入宗门 | — | a medallion with a sect gate and a disciple token | — |
| 19 | `ach_a_sect2.png` | 位极人臣 | — | a medallion with an elder badge and jade seal | — |
| 20 | `ach_a_pet1.png` | 灵兽契约 | — | a medallion with a paw print inside a contract ring | — |
| 21 | `ach_a_pet2.png` | 兽王之友 | — | a medallion with a beast silhouette and a transformation halo | — |
| 22 | `ach_a_event1.png` | 机缘不断 | — | a medallion with a swirling fortune cloud and a small star | — |
| 23 | `ach_a_rebirth1.png` | 轮回重生 | — | a medallion with a rebirth wheel and a spiral of light | — |
| 24 | `ach_a_farm1.png` | 灵田丰收 | — | a medallion with a sheaf of golden spirit herbs | — |
| 25 | `ach_a_skill1.png` | 博闻强识 | — | a medallion with five stacked scrolls and a glowing eye | — |
| 26 | `ach_a_skill2.png` | 功参造化 | — | a medallion with a scroll marked ten and a radiant rune | — |
| 27 | `ach_a_area5.png` | 踏遍山河 | — | a medallion with a mountain range and footprints | — |
| 28 | `ach_a_area13.png` | 登临九天 | — | a medallion with nine layered heavens and a stairway of clouds | — |
| 29 | `ach_a_online.png` | 一心向道 | — | a medallion with an incense stick burning beside a meditation mat | — |
| 30 | `ach_a_die.png` | 九死一生 | — | a medallion with a cracked heart and nine scratch marks | — |
| 31 | `ach_a_sw1.png` | 横扫千军 | — | a medallion with a sweeping blade and a hundred tiny silhouettes | — |
| 32 | `ach_a_sw2.png` | 所向披靡 | — | a medallion with an unstoppable blade aura and shattered spears | — |
| 33 | `ach_a_wb1.png` | 妖魔克星 | — | a medallion with a demon skull pierced by a blade | — |
| 34 | `ach_a_wb2.png` | 斩妖专业户 | — | a medallion with ten demon skulls arranged in a ring | — |
| 35 | `ach_a_dmg1.png` | 力拔山河 | — | a medallion with a fist cracking a mountain | — |
| 36 | `ach_a_dmg2.png` | 毁天灭地 | — | a medallion with a shattered world and a fist imprint | — |
| 37 | `ach_a_streak.png` | 连斩不绝 | — | a medallion with a chain of thirty blade marks | — |
| 38 | `ach_a_refine.png` | 千锤百炼·极 | — | a medallion with a hammer and five hundred spark runes | — |
| 39 | `ach_a_quest.png` | 道途坦荡 | — | a medallion with ten milestones along a straight road | — |
| 40 | `ach_a_petskill.png` | 兽王觉醒 | — | a medallion with a beast head crowned by three awakened runes | — |
| 41 | `ach_a_gem.png` | 灵玉满堂 | — | a medallion with nine inlaid gems of four colors | — |
| 42 | `ach_a_elem.png` | 五行俱全 | — | a medallion with five elemental wisps in a perfect ring | — |
| 43 | `ach_a_talis.png` | 符箓大师 | — | a medallion with a fan of talisman papers and a brush | — |
| 44 | `ach_a_event50.png` | 机缘深厚 | — | a medallion with fifty fortune stars gathered in a cloud | — |

#### 3.27 称号徽章（10 张 · 风格 E · 导出 192×192）

`index.html:65` 的称号只是顶栏一个文字标签（`.title-tag`），10 个称号无徽章。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `title_t1.png` | 初入仙途 | — | a simple jade tag with a single wisp of qi | — |
| 2 | `title_t2.png` | 筑基修士 | — | a jade badge with a stable foundation stone | — |
| 3 | `title_t3.png` | 金丹真人 | — | a gold badge with a golden core pearl | — |
| 4 | `title_t4.png` | 元婴老怪 | — | a badge with a translucent infant spirit above a lotus | — |
| 5 | `title_t5.png` | 化神大能 | — | a badge with a spirit leaving a body amid clouds | — |
| 6 | `title_t6.png` | 炼虚尊者 | — | a badge with a dharma form silhouette | — |
| 7 | `title_t7.png` | 合体道君 | — | a badge with heaven and man united, taiji | — |
| 8 | `title_t8.png` | 大乘老祖 | — | a badge with a half-ascended immortal | — |
| 9 | `title_t9.png` | 渡劫仙尊 | — | a badge with tribulation lightning and a rising immortal | — |
| 10 | `title_t10.png` | 万古道祖 | — | a supreme badge with the dao, nine rings and eternity | — |

#### 3.28 洞府 / 灵田 / 炼丹房（5 张 · 风格 混合 · 导出 见条目）

洞府页目前是「emoji 图标 + 文字卡片」，灵田是 emoji（🌾/🌱/➕）地块。需要场景头图与地块贴图。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `bg_home.png` | 洞府全景头图 <span style="opacity:.6">（1536×1024）</span> | — | an immortal cave dwelling courtyard carved into a mountain, herb fields and pavilions, 1536x1024 | ui.js:694 |
| 2 | `plot_empty.png` | 灵田·空地 <span style="opacity:.6">（256×256）</span> | ➕ | an empty tilled soil plot seen from above, neat furrows | ui.js:691 |
| 3 | `plot_grow.png` | 灵田·生长中 <span style="opacity:.6">（256×256）</span> | 🌱 | a tilled soil plot with young green sprouts, top-down view | ui.js:686 |
| 4 | `plot_ripe.png` | 灵田·成熟 <span style="opacity:.6">（256×256）</span> | 🌾 | a tilled soil plot with ripe glowing golden herbs ready to harvest, top-down view | ui.js:686 |
| 5 | `alchemy_furnace.png` | 炼丹炉 <span style="opacity:.6">（128×128）</span> | — | an ancient bronze alchemy furnace with glowing fire, rising pill fragrance and swirling smoke | ui.js:550 |

#### 3.29 天命天赋图标（5 张 · 风格 SI · 导出 128×128）

`js/ui.js:841` 的轮回页天命加点是纯文字卡片（名称 + 描述 + 按钮）。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `fate_qi.png` | 修炼天赋 | — | a cultivation talent rune, spiraling qi ascending | — |
| 2 | `fate_atk.png` | 攻伐天赋 | — | an attack talent rune, a sharp blade sigil | — |
| 3 | `fate_hp.png` | 长寿天赋 | — | a longevity talent rune, a life tree with deep roots | — |
| 4 | `fate_stone.png` | 财运天赋 | — | a wealth talent rune, a coin and a gold ingot | — |
| 5 | `fate_exp.png` | 悟道天赋 | — | an enlightenment talent rune, a glowing insight eye | — |

#### 3.30 轮回盘 / 品质边框 / 灵孔（9 张 · 风格 混合 · 导出 见条目）

轮回页是纯文字卡片；装备卡的品质只靠文字颜色区分；灵孔是 `＋` 字符。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `rebirth_wheel.png` | 轮回盘 <span style="opacity:.6">（192×192）</span> | — | a celestial rebirth wheel with six paths and a taiji hub | ui.js:848 |
| 2 | `frame_q0.png` | 品质边框·凡品 <span style="opacity:.6">（256×256）</span> | — | plain worn iron corner ornaments, hollow center | ui.js:503 |
| 3 | `frame_q1.png` | 品质边框·灵品 <span style="opacity:.6">（256×256）</span> | — | green jade corner ornaments, hollow center | ui.js:503 |
| 4 | `frame_q2.png` | 品质边框·宝品 <span style="opacity:.6">（256×256）</span> | — | blue treasure-metal corner ornaments, hollow center | ui.js:503 |
| 5 | `frame_q3.png` | 品质边框·仙品 <span style="opacity:.6">（256×256）</span> | — | purple immortal-metal corner ornaments, hollow center | ui.js:503 |
| 6 | `frame_q4.png` | 品质边框·神品 <span style="opacity:.6">（256×256）</span> | — | orange divine-metal corner ornaments, hollow center | ui.js:503 |
| 7 | `frame_q5.png` | 品质边框·道品 <span style="opacity:.6">（256×256）</span> | — | crimson dao-metal corner ornaments, hollow center | ui.js:503 |
| 8 | `frame_q6.png` | 品质边框·混沌 <span style="opacity:.6">（256×256）</span> | — | iridescent chaos-metal corner ornaments, hollow center | ui.js:503 |
| 9 | `socket_bg.png` | 灵孔底图 <span style="opacity:.6">（256×256）</span> | ＋ | an empty circular gem socket recess, metallic rim, hollow center | ui.js:484 |

#### 3.31 界面场景头图（4 张 · 风格 BG · 导出 1536×1024）

宗门 / 天骄榜 / 世界妖魔 / 坊市 四个页面目前只有纯色底 + 文字，缺头图。

| # | 文件名 | 名称 | 现用 | 提示词主体 | 引用 |
|---|---|---|---|---|---|
| 1 | `bg_sect_hall.png` | 宗门大殿 | — | the grand hall of an immortal sect, hanging banners, incense smoke, disciples in rows | — |
| 2 | `bg_rival_board.png` | 天骄榜 | — | a stone ranking stele under moonlight with hanging name plaques and lanterns | — |
| 3 | `bg_worldboss.png` | 世界妖魔战场 | — | a devastated battlefield under a blood-red sky with dark clouds and craters | — |
| 4 | `bg_shop_stall.png` | 坊市摊位 | — | a bustling immortal market street with stalls, lanterns and hanging wares | — |

---

## 四、可视化界面改造方案

把「纯文字交互」改造成可视化界面的逐页方案。**资产编号对应第三节的表格。**

| 页面 | 现在的样子 | 改造方案 | 需要资产 |
|---|---|---|---|
| 创建角色 | 灵根/体质/出身都是文字 chip（名称 + 数值），三组列表 | 每项左侧加 48px 意象图，选中项加金色描边 + 放大动效 | `root_*` 7 + `body_*` 8 + `origin_*` 6 = **21** |
| 顶栏 | 6 个 emoji + 数字 | 换成图标 + 数字 + 单位，数字加千分位 | `ic_res_*` **6** |
| 侧栏·装备 | 8 个 emoji 部位格 | 部位图标 + 品质边框（按装备品质换色） | `ic_slot_*` 8 + `frame_q*` **7** |
| 侧栏·状态 | 纯文字 buff 名（"烈焰 30s"） | 图标 + 倒计时进度环 | `buff_*` **5** |
| 修炼页 | 主角立绘 + 文字数值 | 已有立绘；补突破/打坐的动效帧（可选） | — |
| 历练页 | 区域列表 + 怪物缩略图 + 战斗区 | 怪物缩略图换成专属立绘；战斗区背景接区域场景图 | `mob_*` 42 + `boss_*` 14 + `bg_area*` **14** |
| 背包 | 图标 + 名称 + 数量，一行一条 | 改为网格视图（每格 = 品质边框 + 图标 + 角标数量），可切列表/网格 | 复用 `ic_*` + `frame_q*` |
| 装备 | 装备卡列表，孔位是 `＋` 字符 | 品质边框包边；孔位换成 `socket_bg.png` 凹槽，镶入后显示灵玉图标 | `frame_q*` 7 + `socket_bg` **1** |
| 丹道 | 丹方卡片（纯文字 + 材料名） | 卡片左侧加丹药图标，成功率做成圆环进度 | 复用 `ic_p_*` + `alchemy_furnace` **1** |
| 功法 | 18 张纯文字卡片 | 卡片顶部加功法图标，已装配项加高亮边框 | `skill_*` **18** |
| 神通 | 文字列表 + ✦/🔒 | 图标 + 解锁态/锁定态（灰度） | `st*` **6** + `ic_ui_star/lock` 2 |
| 宗门（未加入） | 5 张纯文字卡片 | 每张加宗门徽记 + 加成图标化 | `sect_*` **5** |
| 宗门（已加入） | 文字面板 + 任务/兑换列表 | 顶部加宗门大殿头图 + 职位徽章；任务/兑换加物品图标 | `bg_sect_hall` 1 + `rank_*` **6** |
| 宗门大比 | 文字弹窗 | 对手立绘 + 战力对比条 | `war_*` **5** |
| 洞府 | 8 张 emoji 卡片 + emoji 地块 | 顶部加洞府全景头图；建筑用图标 + 等级星；灵田改地块贴图（空地/生长/成熟 3 态） | `bg_home` 1 + `plot_*` **3** + 复用 `ic_bld_*` 8 |
| 灵兽 | 立绘 + 文字属性 + 文字天赋标签 | 天赋技换图标 + 悬浮说明；灵兽立绘补全 | `pskill_*` **6** + `pet_*` **4** |
| 奇遇 | **完全无图**：一段文字 + 按钮 | 顶部大插画 + 抉择按钮带代价/收益图标 | `event_*` **14** |
| 道途 | 纯文字列表（✔/○ + 描述） | 章节印章 + 连接线做成进度长卷 | `quest_*` **15** |
| 秘境 | 3 个纯文字按钮 | 秘境入口图卡片（普通/精英/地狱配色区分） | `secret_*` **3** |
| 世界妖魔 | 名字 + 血条，**无立绘** | 加立绘 + 战场背景 + 伤害飘字 | `wb_*` **4** + `bg_worldboss` **1** |
| 天骄榜 | 纯文字卡片 | 立绘 + 排行榜样式（名次徽章） | `rival_*` **8** + `bg_rival_board` **1** |
| 成就 | 文字 + 🏆/🔒 + 进度条 | 勋章墙（未达成灰度），进度条改环形 | `ach_*` **44** |
| 轮回 | 纯文字卡片 | 轮回盘 + 天命图标 + 天劫场景 | `rebirth_wheel` 1 + `fate_*` **5** |
| 坊市 | 图标 + 名称 + 价格，一行一条 | 商品网格 + 摊位头图；价格用灵石图标替代 💠 | `bg_shop_stall` **1** + 复用 `ic_res_stone` |
| 设置 | 纯复选框 | 无需图形（保持文字即可） | — |

> **视觉一致性建议**：全部徽章类（`sect_*` / `rank_*` / `ach_*` / `title_*`）统一用「圆形金属浮雕」风格，
> 按稀有度换金属色（青铜 → 白银 → 黄金 → 紫晶 → 混沌彩）；
> 全部技能类（`skill_*` / `st*` / `pskill_*` / `fate_*`）统一用「发光符文」风格，按五行换色。

---

## 五、装备镶嵌系统：灵玉来源诊断与修复（已实施）

### 5.1 诊断：修复前全项目只有 2 处来源

| 来源 | 位置 | 产出 | 问题 |
|---|---|---|---|
| 装备分解 | `js/items.js` `IT.dismantle` | 品质 ≥ 宝品（q≥3）必得 1 颗 | **唯一的稳定来源**，但要求分解宝品以上装备 —— 而这类装备恰恰是要留着用的 |
| 奇遇 e9「献上精金」 | `js/data.js:406` | 消耗精金×3 → 1 颗 | 随机触发，完全不可控 |
| 坊市 | `D.SHOP` | ❌ 无 | 22 项商品里没有灵玉 |
| 宗门兑换 | `W.SECT_SHOP` | ❌ 无 | 9 项兑换里没有灵玉 |
| 妖兽掉落 | `js/battle.js` | ❌ 无 | 6 种掉落物里没有灵玉 |
| 秘境 / 世界妖魔 / 天骄 | — | ❌ 无 | — |

**连带后果**：成就 `a_gem`「灵玉满堂」要求**镶嵌 9 颗灵玉**（`data.js:492`），
而 8 个部位 × 3 孔共 24 个孔位 —— 按修复前的来源，这个成就基本不可达，
整个镶嵌系统在正常游玩流程里几乎是「死系统」。

### 5.2 修复：4 条来源，已落盘

| # | 来源 | 改动 | 数值 | 定位 |
|---|---|---|---|---|
| 1 | **坊市常售** | `data.js` `D.SHOP` 新增 4 项 | 攻击/生命/防御灵玉 8000 灵石；暴击灵玉 20000 | **主来源**，稳定可控 |
| 2 | **宗门兑换** | `world.js` `W.SECT_SHOP` 新增 4 项 | 三种 600 贡献；暴击 1500 贡献 | 次来源，给贡献一个长期用途 |
| 3 | **首领掉落** | `battle.js` 首领击杀新增掉落 | 概率 `(12% + 区域×1%) × 气运` | 挂机惊喜，区域越深越容易 |
| 4 | **分解强化** | `items.js` `IT.dismantle` | 原 q≥3 得 1 颗；新增 q≥5 再 +1 颗 | 让「分解神品」有确定回报 |

**定价依据**：打孔成本 `800 × 1.6^孔数 × (1 + 等级×0.2)`，55 级三孔约 24576 灵石，
灵玉取 8000（约三分之一），保证「先打孔再镶玉」的节奏顺滑。

**为什么固定价不会失控**：灵玉需求有**硬上限** —— 8 部位 × 3 孔 = 24 颗。
镶满之后再多买也没有意义，所以不存在「后期灵石爆量 → 灵玉变免费」的失衡问题。

### 5.3 验证

新增 `test/headless.js` 第 24 段（6 项断言）：坊市在售 4 种、宗门兑换在售 4 种、
价格量级合理、坊市可实际购入并扣费、分解神品产出 2 颗、`a_gem` 门槛与来源可达。
`test/verify-fixes.js` 同步新增 4 条防回滚标记。

### 5.4 顺带发现的口径问题（未改，供决策）

`js/core.js` `C.equipBase` 中，**同一件装备上的多颗同类灵玉是「逐颗相乘」**：

```js
if (gm.k === 'atkP') out.atk *= 1 + gm.v;   // 3 颗攻击灵玉 = 1.12³ = ×1.405，而非 ×1.36
```

这与项目「同类加成组内加算再一次性应用」的铁律不一致。
但影响有限：单件装备最多 3 孔，且灵玉加成是**按件生效**（8 件装备各 ×1.405，总和 ×1.405），
所以满配收益是 **×1.405 攻击 / ×1.52 生命 / ×1.48 防御 / +72% 暴击（暴击有 85% 硬上限）**，
远不足以压垮境界曲线。如需严格统一口径，可改为组内加算（会小幅削弱，约 -3%）。

---

## 六、可直接复用的现有资产（省 2 张）

| 现有文件 | 内容 | 建议 |
|---|---|---|
| `item_sword.png` | 青玉灵剑立绘（1024²） | → 改名 `ic_slot_weapon.png`，直接当「法宝」部位图标 |
| `item_pill.png` | 紫色虚空水晶簇（1024²） | → 改名 `ic_ore4.png`，直接当「虚空晶」物品图标 |
| `item_stone.png` | **与 `item_pill.png` 字节完全相同**（md5 `eca0649…`） | → 删除冗余文件 |
| `bg_market.png` | 坊市街景 | 可兼作坊市摊位头图，省 1 张 |
| `bg_cave.png` | 洞府/丹道场景 | 可兼作洞府全景头图，省 1 张 |
| `pet_fox.png` | 九尾白狐 | 已是灵兽专属图，无需重出 |

---

## 七、落地步骤

### 7.1 ⚠️ 先拆掉硬编码 emoji 判断（不做会静默出错）

`js/items.js:398` 用 emoji 判定符箓，换图标后**符箓会开始累积丹毒**：

```js
// 现在（危险）
if (def.icon !== '🔥' && use.kind !== 'cleanse' && !key.startsWith('talis')) {
// 改为
if (use.kind !== 'cleanse' && !key.startsWith('talis')) {
```

### 7.2 图标层：统一渲染层 + 灰度迁移

`js/util.js` 新增：

```js
/** 图标渲染：值是文件名 → 出 <img>；否则原样输出（兼容灰度迁移） */
U.icon = function (v, cls) {
  if (!v) return '';
  return /\.(png|webp|svg)$/i.test(v)
    ? `<img class="ico-img ${cls || ''}" src="assets/${v}" alt="" loading="lazy">`
    : `<span class="ico-txt ${cls || ''}">${v}</span>`;
};
```

好处：`data.js` 可以**逐条灰度替换**，换一条生效一条，不会出现「改完一半全是碎图」。

`css/style.css` 新增：

```css
.ico-img { width: 1em; height: 1em; object-fit: contain; vertical-align: -0.15em; }
.bi-ico .ico-img { width: 26px; height: 26px; }
.eq-ico .ico-img, .eq-slot .ico-img { width: 18px; height: 18px; }
.tb-right .res .ico .ico-img { width: 14px; height: 14px; }
.bc-head .ico-img { width: 18px; height: 18px; }
.plot-ico .ico-img { width: 26px; height: 26px; }
```

需要替换的 14 个拼接点：

| 位置 | 现状 | 改为 |
|---|---|---|
| `ui.js:91,93` | `${sl.icon}` | `${U.icon(sl.icon)}` |
| `ui.js:442` | `${it.icon}` | `${U.icon(it.icon)}` |
| `ui.js:483` | `${D.ITEMS[g].icon}` | `${U.icon(D.ITEMS[g].icon)}` |
| `ui.js:503` | `${sl.icon} ${sl.name}` | `${U.icon(sl.icon)} ${sl.name}` |
| `ui.js:539` | `${out.icon} ${out.name}` | `${U.icon(out.icon)} ${out.name}` |
| `ui.js:624,869` | `${IT.iconOf(...)}` | `${U.icon(IT.iconOf(...))}` |
| `ui.js:671` | `${b.icon} ${b.name}` | `${U.icon(b.icon)} ${b.name}` |
| `ui.js:882` | `${it.icon}` | `${U.icon(it.icon)}` |
| `ui.js:1068` | `${D.ITEMS[g].icon}` | `${U.icon(D.ITEMS[g].icon)}` |
| `ui.js:73,74,222,296,398,474,481,686,691,768,825` | 内联 emoji | `U.icon('ic_ui_xxx.png')` |
| `items.js:71` | `'❓'` | `'ic_ui_unknown.png'` |
| `index.html:73-78` | `<span class="ico">emoji</span>` | `<img class="ico-img" src="assets/ic_res_xxx.png">` |
| `index.html:7` | favicon data-URI | `<link rel="icon" href="assets/favicon.png">` |
| `data.js:133-310` | `icon: '🌿'`（63 处） | `icon: 'ic_grass1.png'`（只存文件名） |

### 7.3 妖兽层：改 `data.js` 的图片字段 + 接线两处「无图」面板

**区域敌人**（`data.js:109-122`）把 `mobs[].1` / `boss[].1` 换成新文件名即可，代码无需改动：

```js
// 现在
{ name: '青云山脚', img: 'bg_battle.png', mobs: [['青云狼','mob_wolf.png'], ...], boss: ['啸月狼王','mob_wolf.png'] }
// 改为
{ name: '青云山脚', img: 'bg_area01_qingyun.png', mobs: [['青云狼','mob_qingyun_wolf.png'], ...], boss: ['啸月狼王','boss_howling_wolf.png'] }
```

**灵兽**（`data.js:324-328`）把 `img` 换成 `pet_wolf.png` / `pet_dragon.png` / `pet_ghost.png` / `pet_turtle.png`。

**世界妖魔**（当前无图）在 `ui.js:783` 附近补立绘：

```js
const wbImg = ['wb_sky_ape.png','wb_ninehell_phoenix.png','wb_primordial_dragon.png','wb_chaos_god.png'][wb.idx];
// 在 .wb-name 上方插入 <img src="assets/${wbImg}" class="wb-p" />
```
配合 CSS：`.wb-p { width: 180px; height: 180px; object-fit: contain; }`

**天骄榜**（当前无图）在 `ui.js:397` 的 `.rival` 卡片里补：

```js
const RIVAL_IMG = ['rival_li_hanshan.png','rival_su_ruoxue.png','rival_yan_shisan.png','rival_yin_wujiu.png',
  'rival_jiang_taixu.png','rival_gui_wuchang.png','rival_xuanji.png','rival_ye_guhong.png'];
```
配合 CSS：`.rival img { width: 64px; height: 64px; object-fit: contain; }`

### 7.4 场景层：`D.AREAS[].img` 是死配置，必须接线

**全项目没有任何代码读取 `D.AREAS[].img`** —— 这 14 个字段写了但从未生效。
换图的同时要把它接进渲染，否则新场景图永远不会显示。推荐接在历练页的战斗区：

```js
// ui.js 的 render_explore：
battle = `<div class="battle-stage" style="background:url(assets/${A.img}) center/cover">`
```
并给 `.battle-stage` 加一层暗化遮罩，避免背景压过立绘：

```css
.battle-stage { position: relative; overflow: hidden; }
.battle-stage::before { content: ""; position: absolute; inset: 0; background: rgba(6,10,16,.62); z-index: 0; }
.battle-stage > * { position: relative; z-index: 1; }
```

### 7.5 界面层：按第四节的改造方案逐页接线

界面层不涉及数据字段替换，主要是给渲染函数补 `<img>` 与 CSS。建议顺序：

1. **创建角色**（`js/main.js:28-36`）：三个 `chip` 里加 `<img>`，21 张一次到位
2. **奇遇**（`js/ui.js:753`）：`.event-card` 顶部加插画，14 张
3. **宗门**（`js/ui.js:597/630`）：徽记 + 职位徽章 + 大殿头图
4. **功法 / 神通**（`js/ui.js:566/222`）：卡片加图标
5. **灵田**（`js/ui.js:685`）：`plot-ico` 的 emoji 换成 `plot_*.png` 背景图
6. **成就 / 称号 / 道途 / 天命**：徽章墙与印章
7. **品质边框**（`js/ui.js:503`）：给 `.eq-card` 加 `background-image` 或 `::after` 边框层

### 7.6 防回归断言（加进 `test/verify-fixes.js`）

```js
/** 禁用清单：彩色 emoji + 变体选择符 + emoji 箭头；放过 ↑ ← → ↓ ✓ ✗ 等排版符号 */
const EMOJI_RE = new RegExp(
  '[\\u{1F000}-\\u{1FAFF}\\u{1F1E6}-\\u{1F1FF}' +   // 图形 emoji 与国旗
  '\\u{2600}-\\u{27BF}' +                            // 杂项符号（☯⚔⚡⚠✦✓✔✴❄❤➕❓）
  '\\u{2B00}-\\u{2BFF}\\u{23E9}-\\u{23FA}' +         // 补充箭头 / 媒体控制（⏱）
  '\\u{2194}-\\u{21FF}\\u{25A0}-\\u{25FF}' +         // emoji 箭头 / 几何图形（○）
  '\\u{FE0F}\\u{200D}]', 'u');
['index.html', 'css/style.css', ...fs.readdirSync('js').map((f) => 'js/' + f)].forEach((f) => {
  const txt = fs.readFileSync(f, 'utf8');
  ok('无 emoji：' + f, !EMOJI_RE.test(txt));
});
ok('favicon 未使用 emoji data-URI', !/%EF%B8%8F/i.test(fs.readFileSync('index.html', 'utf8')));
```

### 7.7 验收

```bash
node test/scan-emoji.js      # emoji 审计（只读，退出码 1 = 仍有残留）
node test/headless.js        # 104 项（含第 24 段灵玉来源断言）
node test/verify-fixes.js    # 79 条修复标记
```

### 7.8 建议施工顺序

| 批次 | 内容 | 张数 | 理由 |
|---|---|---|---|
| 1 | 图标层 P0（物品 47 + 部位 8 + 建筑 8 + 顶栏 6） | 69 | 换完立刻告别 emoji |
| 2 | 区域场景 14 + 首领 14 | 28 | 视觉升级最明显的一批 |
| 3 | 界面层高价值项：奇遇 14 + 创建角色 21 + 宗门 16 | 51 | 把「纯文字」变「有画面」 |
| 4 | 功法 18 + 神通 6 + 灵兽天赋 6 + 天命 5 | 35 | 卡片类批量换图 |
| 5 | 灵兽 4 + 世界妖魔 4 + 天骄 8 + 大比 5 | 21 | 补「无图 / 错配」硬伤 |
| 6 | 界面层收尾：徽章墙 44 + 称号 10 + 道途 15 + 其余 | 80 | 装饰性，可慢慢补 |
| 7 | 小怪 42 | 42 | 量最大、收益最缓 |
| **合计** | | **349** | |

> 全部按**全量**列出，不做合并；若后续想压缩工期，可优先砍第 6、7 批。
