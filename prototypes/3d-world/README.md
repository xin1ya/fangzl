# 3D 世界技术验证/灰盒原型

这是独立于旧版主页面的浏览器 3D 纵切片原型，避免第一轮 3D 验证影响原游戏。当前用 Three.js 程序化基础几何体验证场景比例、第三人称移动、昼夜、采集点和简单生物行为；**不是最终高精度模型，也尚未接入旧存档/奖励**。

## 本地运行

```sh
npm install
npm run dev
```

浏览器打开 Vite 输出的本地地址。生成静态包：

```sh
npm run build
npm run preview
```

## 当前验证范围

- 青云宗山门、院落、石阶、竹林、溪流、木桥、灵草坡的程序化 3D 灰盒。
- 第三人称 WASD/鼠标控制与触屏移动摇杆。
- 宗门建筑矩形碰撞、树木/山石圆形碰撞、地图边界，以及溪流仅能通过木桥通行；碰撞为灰盒近似，不是正式物理或 NavMesh。
- 从宗门院落出发、跨过外山门进入探索；采集灵草/观察生灵后可沿路回宗，HUD 会显示行程与带回数量。
- 日夜循环、可采集并再生的灵草节点。
- 驻守型巡山 NPC 可交谈；草食/捕食生物具有简化状态行为。完整 NPC 日程与生态种群模拟尚未实现。

## 本原型自动化测试

```sh
npm test
```

`node:test` 覆盖开放地面移动、建筑/树石碰撞、沿障碍滑动、地图边界与溪流/桥面通行。浏览器运行 smoke test 另见主控文档；自动化结果不能替代实体手机触控和性能验收。

全灵草节点的静态可达性检查（需要 Node 24+、Chrome 和另一个终端中运行的 Vite dev server）：

```sh
npm run dev -- --host 127.0.0.1 --port 5177 --strictPort
# 另开终端
npm run test:map
```

`test:map`（脚本位于 `scripts/map-connectivity-smoke.cjs`）通过 CDP 读取开发模式只读碰撞探针，以 1 world-unit 网格检查 6 个灵草节点是否均可由宗门抵达并返回、路线是否避开阻挡并通过桥道。它是**地图连通性检查**，不模拟键盘移动；实际 WASD 采集/归宗闭环仍以 `docs/3d-world-m3-smoke.md` 中的 herb-1 E2E 为准。可用 `VITE_URL`、`CHROME_PATH` 环境变量指定本地地址或 Chrome 路径。

实际键盘旅程可用 `npm run test:route -- herb-2`（需要同一 Vite server、Node 24+ 和 Chrome）。该脚本对指定灵草执行 headless CDP WASD/Shift 移动、E 采集与归宗；它依赖开发探针确认行程状态，不是实体手机触控测试。

开发服务器中提供只读的 `window.__qingyunDebug.getState()` 状态快照，供浏览器 smoke test 检查玩家位置、行程和灵草再生；该调试钩子仅在 Vite development 模式注册，不包含在 production build 中。

## 暂不包含

正式 Blender/GLB 美术、NavMesh/Rapier、跳跃/坡度物理、完整生态种群模拟、战斗、存档/领域服务桥接、剧情任务和线上功能。完成几何灰盒与性能评估后按主控文档的里程碑逐项接入。

## 2026-10-05 旧灰盒修复（主控 v0.20）

本目录仍是旧布局，**不是已确认 L0.1 的实现**。修复了130块石板参数反置；新 `FrameMetrics` 用原始前台 rAF 间隔计量，模拟 dt 仍单独限幅；新增按静态分网格包围盒裁剪的第三人称相机，出生镜头从角色附近初始化。

`npm test` 现含16项：原4项碰撞 + 12项道路/相机/帧计量回归，其中场景集成使用真实 Three.js、替身 DOM/renderer，不冒充 WebGL 或实机。浏览器 smoke 在 Arena 的 headless Chromium/SwiftShader 另执行；本机安装/构建/测试未代执行。

帧率悬停提示含短窗口均值/P95/长帧；DEV 只读 `getState()` 增加 camera/frameMetrics 快照，production 不含该探针。后台不纳入帧计量。旧模拟限步仍可能造成长帧时模拟变慢，不能用于正式业务收益计时。相机是静态保守代理，复杂资产/动态门/新台地仍需改造与实走。

详见 `../../docs/3d-world-graybox-fixes.md` 和 `../../docs/3d-world-graybox-reuse-plan.md`。用户参与的电脑/手机实机测试依 D-017 延后，不等于通过。

## L0.1新布局入口（G0.1 / 主控v0.21）

开发服务启动后访问 `/l01.html`，或点击旧首页“进入 L0.1 新灰盒”。`index.html`仍是旧对照地图；Vite双入口生产构建同时输出两页。新页直接导入已确认 `../../docs/m1-layout/layout.json`，不存在手工维护的第二份坐标。

已生成36建筑体量、25节点/24路段、台阶与桥头，支持广场出发、三处采集/再生/归宗及上层可选支线；侧院/室内不开，非电影写实资产，不接旧存档/奖励。WASD/鼠标/Shift/E与触屏控件，栏杆/边线内是当前可走区域。

本轮26/26测试及双入口生产构建通过。浏览器H01/H02/H03三条键鼠闭环完成，使用受控时钟，不作游玩时长/FPS证据；上层浏览器长程检查因耗时预算未完成，完整脚本不记通过。详见 `../../docs/3d-world-l01-runtime.md`；用户实机仍依D-017延期。

`window.__l01Debug`仅DEV存在，提供只读快照/路线数据/通行查询，不提供传送或状态写入；production新旧调试探针均剔除。旧原型代码保留，双入口共享Three与相机/计量模块。

## v0.22控制修复（两个入口）

针对用户反馈的无法抬头及左右方向问题，新旧入口统一使用 `camera-controls.js`：观察方向与跟随位置分离；上拖可抬头越过水平线，下拖俯视；A/D、左右方向键和摇杆沿镜头画面左/右移动。新页装饰HUD穿透pointer，实际链接/按钮仍可用。

本轮35/35测试、双入口键鼠/模拟触控专项和生产smoke通过；3000个节点/朝向/俯仰静态相机样本通过。浏览器读取实际相机世界方向/位移投影，不仅检查输入角度。详见 `../../docs/3d-world-control-fix.md`。前轮完整路线与本轮短程控制测试分别记录，不能用前轮W行走结果代表横移/仰视曾经正常。用户实体设备与上层浏览器长程仍未验收，本轮不扩场景或改存档/奖励。

## v0.23 分段新布局回归

新增 `npm run test:l01 -- upper`，也可指定 `H01` / `H02` / `H03` / `all`。脚本位于 `scripts/l01-segment-smoke.cjs`，需要另行准备的Playwright 1.63.x与Chromium，以及运行中的Vite服务；**它们不是本原型新增的依赖，本轮也没有在项目主机安装软件**。可通过`NODE_PATH`指向独立QA目录的`node_modules`。

环境变量：`VITE_URL`默认`http://127.0.0.1:5174/l01.html`；`TEST_OUTPUT`默认`artifacts/l01-smoke`，不同路线建议使用不同输出目录以保留证据。每段写检查点，包含卡住/段预算和整次10分钟保护；失败不标PASS。

浏览器脚本通过真实DOM键鼠事件驱动页面，不提供传送/改状态；为控制软件渲染成本，在测试环境使用480×320视口和50ms合成rAF调度，实际游戏frame/渲染仍执行。**不要把其FPS或模拟秒数当真机性能/游玩时长**。普通用户页面仍使用原生rAF，无运行时代码修改。

本轮41/41回归、上层往返及三条采集往返分别成功，共94检查点；另有原生rAF短程控制smoke。上次未完成的上层检查已有新通过证据，但原历史记录不改写。详见 `../../docs/3d-world-upper-validation.md`。正式资产/任意镜头边界及D-017实体设备出口仍保留。

## v0.24 原创山门独立检视

入口 `gate-sample.html`，Vite第三构建输入；主地图/旧入口的代码、设计和控制没有替换。`npm run dev -- --port 5175` 后访问 `/gate-sample.html`；正式构建仍用 `npm run build`，按HTTP方式预览，不直接双击glTF/HTML文件。外部预览代理可通过Vite标准环境变量 `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` 配置，不需要改游戏代码。

模型位于 `assets/qy-gate-v01/original-gate.gltf`，已经自包含9张原创PNG。普通页面运行与 `npm test` 不需要Python、Playwright或GLB。本轮45/45；模型34,324三角形/24 primitives，glTF约1.97MB。它是第一件研究样板，**不是电影写实验收完成**。

可选重建：`npm run assets:gate`，需要Python/Pillow/NumPy及现有Node依赖；输出glTF、GLB、报告和9张源PNG。用户项目主机本轮没有运行重建/安装。远端只归档UTF-8 glTF与脚本；GLB、PNG随交付包提供，也可手动重建。

可选浏览器QA：`npm run test:gate`，需要独立Playwright 1.63.x/Chromium以及运行中的5175服务；默认测试glTF和GLB，**先从交付包放入GLB或手动重建**。通过`NODE_PATH`指向外部QA依赖，`VITE_URL`设置完整检视页URL，`TEST_OUTPUT`设置输出目录；这些QA包未添加为游戏依赖。`?qa`仅开发环境暴露只读统计/检视相机和射线接口，生产构建移除。

可选格式校验：`node scripts/validate-gate.cjs`，另需Khronos `gltf-validator@2.0.0-dev.3.10`，可用`NODE_PATH`指向单独QA目录；先准备GLB。当前两格式各0错误、23个运行时切线警告，警告原样留存，不叫零警告合格。

详见 `../../docs/3d-world-gate-sample.md` 与资产目录 `SOURCE.md`。包围范围含外挑屋檐，与20×10设计占地不同；主地图安放、碰撞/相机代理与替换后路线尚未验证。新增入口改变production共享分块，旧/新灰盒不请求山门文件，但不宣称构建字节或设备成本不变。

## v0.25本地草稿：原创山门v0.2近景细化（尚未同步）

新增第四入口 `gate-refined.html`；保留前三入口与v0.1原资产。运行Vite后访问 `/gate-refined.html`，可在相同相机/曝光/光照下切换第一版与细化版。不是主地图模型替换。

正式构建 `npm run build` 使用5个 `assets/qy-gate-v02/part-*.gltf` 标准组件；不需要合并文件或Python。`npm test` 为50项，组件自包含/hash、真实切线、量化后UV/三角形/净空新增5项。组件共约3.15MB；20 primitives/37,196三角形/59,616顶点/5材质/12图。顶点与体积高于v0.1，不是设备预算已通过。

可选重建 `npm run assets:gate-refined`，需要Python/Pillow/NumPy及现有Node依赖。生成7个模型文件、12张源PNG与报告。使用Three所附MikkTSpace及标准KHR_mesh_quantization，原始POSITION短整数必须应用节点的1/2048缩放才是米。合并glTF与GLB随交付包提供，待同步目录只包含小于2MiB的标准组件，不伪造二进制。

可选QA：`npm run test:gate-refined`，需要独立Playwright/Chromium、正在运行的5175服务，以及已经重建或从包中放入的完整glTF/GLB；默认URL为`http://127.0.0.1:5175/gate-refined.html`，可设置`VITE_URL`、`TEST_OUTPUT`和`NODE_PATH`。`npm run test:gate-refined:format`需独立Khronos gltf-validator@2.0.0-dev.3.10，检查7文件；当前全部0错误/0警告/0信息。QA依赖未加入游戏依赖，主机未安装或执行。

本轮MCP不可用：这里只是本地待同步文件，不表示主机已更新。恢复连接后要先读取现状并核对SHA，不能盲目覆盖。详见 `../../docs/3d-world-gate-refinement.md`。设备、电影写实、主地图代理/路线和LOD/纹理压缩仍待验证。

## v0.28接续：主门阙v0.3与单份参考管理

v0.25以上段落是旧制作历史。当前入口新增`gate-tower.html`，共五入口；默认载入14个自包含组件，可与旧v0.2同机位比较。v0.2造型已被用户否定，仅作对照。已有v0.3证据：58项测试、16文件零格式错误/警告/提示、三方式各798净口射线、五入口短smoke，均来自Arena隔离环境，不是项目主机实测。

运行已有Vite服务后访问`/gate-tower.html`。本轮不在主机运行npm安装/构建/测试；现有dist不会因同步源文件自动刷新。普通npm test/build只依赖已导出的组件；可选完整格式QA需GLB/合并glTF（仍在原交付包），不能直接对缺少交换文件的主机目录宣称验证成功。资产再生成需要Python/Pillow/NumPy；没有主机安装授权。

参考概念图不参与运行时导入；只用`../../docs/reference-image-registry.json`中的单份路径，不复制进本目录。同步及后续边界见`../../docs/3d-world-gate-sync.md`。

## v0.29：独立LOD/地面代理研究

新增第六入口`gate-runtime.html`，原件L0与L1/L2同机位切换、带回差自动档、地面代理与净口/撞墩对照。不进入主地图。LOD没有运行时压缩扩展；再生成仅开发时使用meshoptimizer，正常网页只加载已导出的标准glTF。源文件与锁更新需自行获准后准备依赖，主机dist未刷新。本轮80/80及六入口短smoke均为Arena隔离结果；来源/限制见assets/qy-gate-runtime/SOURCE.md与../../docs/3d-world-gate-runtime.md。代理只覆盖地面站立角色，不是完整建筑碰撞。参考图仅路径引用，没有复制。

## v0.30：瑞兽独立形体稿（装配阻断）

第七入口guardian-study.html。当前仅灰石形体，5组件默认导入；原预留座与侧阙石墙发生冲突，不能直接安装。原山门、LOD/地面代理、布局与主地图保持。完整双格式QA需Arena保留的guardian-study.glb；主机仅同步组件时GLB单项测试会明确skip，普通网页/构建不依赖该二进制。详见../../docs/3d-world-guardian-study.md。

本轮先清理Arena旧交付/临时副本，再做形体；不删除Windows项目、不复制参考图。当前恢复包沿用一个文件名，包含当前原型和历史文本记录，不是完整主游戏/存档备份。

## v0.31：独立凹龛构造变体

第八入口guardian-assembly.html，可切换不透明原构造/凹龛及四机位。assets:guardian-niche生成三个增量glTF和组合清单；test:guardian-assembly为可选Playwright检查。原资产保持，局部净空筛查通过不代表结构/美术/主地图集成。详见../../docs/3d-world-guardian-niche.md。

## v0.32：当前瑞兽形体细化02

复用guardian-study.html与guardian-assembly.html，不新增入口。当前形体文件已原位更新；连续再生成需先assets:guardian-study，再assets:guardian-niche更新形体SHA/装配报告。93/93与双侧净空复验通过不是最终雕刻/拓扑/设备验收。详见../../docs/3d-world-guardian-sculpt.md。

## v0.33：体积融合稿03

复用原两个瑞兽入口，当前模型已原位融合角/牙/尾/眼部。组合后按位置焊接拓扑检查为1连通表面、边界/非流形边顶点0；并非每个分块单独闭合，也不表示自相交或UV/生产拓扑验收。98/98及凹龛复验通过，详见../../docs/3d-world-guardian-fusion.md。生成顺序不变。
