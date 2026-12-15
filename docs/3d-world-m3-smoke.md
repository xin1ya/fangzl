# M3 灰盒浏览器验收记录

日期：2026-10-05  
范围：`prototypes/3d-world` 独立原型；未连接旧主游戏或旧存档。

## 自动化旅程

环境：Windows 工作区、Vite dev server、Chrome headless + SwiftShader。通过 Chrome DevTools Protocol 发送键盘事件；开发模式下用只读 `window.__qingyunDebug.getState()` 观测位置与资源状态。行走仍由场景中的 WASD/Shift 输入和碰撞系统驱动。

1. 起点：宗门院落 `(0, -56)`，HUD 显示“沿石阶出门”。
2. 根据 `isBlocked()` 在网格上规划到可交互灵草的通路；目标为 `herb-1`，世界位置 `(-14, 28)`，路径 92 格、5 个方向段。规划避开建筑/树石碰撞，并只能从桥道穿过溪流。
3. 实际键盘移动后到达 `(-10.8864, 24.9086)`，距灵草 4.39 米（交互半径 5.5 米）。按 E 后，总采集数与本次行程采集数均为 1，灵草隐藏并进入再生计时。
4. 沿原路返回，位置约 `(-2.0369, -50.5410)`；HUD 显示“已归宗 · 带回 1 株”。
5. 等待游戏时钟越过再生时刻：灵草恢复为 `harvested=false`、`visible=true`。

结果：**通过**；Chrome runtime exceptions 为 0。

## 第二条实际键盘旅程

运行 `npm run test:route -- herb-2`；Chrome headless 通过 CDP 实际发送 WASD/Shift/E 键，按碰撞地图路线移动，不是静态路径推算。

- herb-2 坐标 `(16, 39)`；去程规划 104 网格步、12 个转向段。
- 实际采集位置约 `(12.94, 35.14)`，距 herb-2 约 4.93（交互半径 5.5）；目标节点隐藏，总采集数/本次行程数均为 1。
- 回程规划 101 网格步；实际归宗位置约 `(1.00, -53.90)`；HUD 为“已归宗 · 带回 1 株”。
- Chrome runtime exceptions：0；命令 exit code：0。此旅程未等待 herb-2 再生；再生仍由 herb-1 闭环验证。

## 全灵草节点连通性

新增 `prototypes/3d-world/scripts/map-connectivity-smoke.cjs`（`npm run test:map`）。它用 Chrome CDP 读取开发模式的碰撞探针，以 1 world-unit 网格分别搜索宗门→采集范围→宗门的静态通路。**这是碰撞地图连通性扫描，不是键盘行走模拟；真正按键采集闭环仍只对 herb-1 做了完整浏览器 E2E。**

| 节点 | 去程网格步数 | 回程网格步数 | 去程转向段 | 桥道/阻挡检查 |
|---|---:|---:|---:|---|
| herb-1 | 91 | 87 | 4 | 过桥；全程避开阻挡 |
| herb-2 | 104 | 100 | 12 | 过桥；全程避开阻挡 |
| herb-3 | 99 | 95 | 3 | 过桥；全程避开阻挡 |
| herb-4 | 123 | 119 | 8 | 过桥；全程避开阻挡 |
| herb-5 | 111 | 107 | 4 | 过桥；全程避开阻挡 |
| herb-6 | 111 | 107 | 7 | 过桥；全程避开阻挡 |

结果：**6/6 节点均能规划去回程**；每条路线终点距灵草不超过 5 world units（交互半径 5.5），且只经桥道跨越溪流。

## 视觉点检

Chrome headless 启动截图：[`evidence/3d-world-m3-startup-headless.png`](evidence/3d-world-m3-startup-headless.png)。1440×900 下 canvas、HUD、角色、院落铺地及建筑轮廓均可见；截图时钟为子时，夜景偏暗。因此它只证明启动渲染与灰盒轮廓可见，**不作为昼景、美术质量或实体设备验收**。

## 回归与构建

- 原型 `npm test`：4 项通过，0 失败（边界、建筑/圆形碰撞、滑动、桥面通行）。
- `npm run test:map`：6/6 灵草节点均存在避障去回程，且都通过桥道（静态网格扫描）。
- `npm run test:route -- herb-2`：实际键盘移动、采集与归宗通过；0 runtime exceptions。
- 原型 `npm run build`：成功；JS 500.86 kB，gzip 129.42 kB。仍有超过 500 kB 的 advisory warning。
- 对生产构建 `dist` 检索 `__qingyunDebug`：无匹配；开发专用探针未进入构建产物。
- 旧项目根目录 `npm test`：139 项通过；旧游戏代码与存档未改。

## 尚未覆盖

- headless + SwiftShader 不是实体 GPU；没有据此宣称 FPS 达标。
- 触屏是窄屏 CSS smoke，不是实体手机触控测试；实体手机验收按用户选择延后。
- herb-3 至 herb-6 仅通过静态碰撞地图连通性搜索；尚未逐条用实际键盘移动完成采集闭环。
- 未验证所有散布障碍组合、战斗、NPC 日程、完整生态、存档接入或最终 Blender/GLB 美术。
- WebGL 禁用提示另有独立 headless smoke；不代表所有浏览器/驱动均已验证。
