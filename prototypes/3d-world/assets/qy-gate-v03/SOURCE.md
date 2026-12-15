# 原创主门阙 v0.3｜来源与重建

2026-10-05；D-018原创方法、D-019新造型方向。结构研究样板，未获视觉/布局/设备验收，未集成主地图。

几何由项目脚本 `scripts/build-gate-tower-asset.mjs` 原创构建；贴图由 `scripts/generate-gate-tower-textures.py` 使用固定随机种子生成。没有下载模型、照片、纹理，没有采购。所选AI概念仅用于造型方向；没有把概念图贴在模型表面。本记录不是法律清权结论或全项目许可审计。Three.js等软件依赖沿用各自许可，不属于购入美术素材。

- 14个标准glTF组件，全部自包含；6种材料、12张原创源PNG（木材/独立端面/石材/瓦材各色彩、法线、ORM；ORM绿通道为粗糙度）。金属和玉不使用这些法线图。
- POSITION采用1/1024m网格量化，normal/tangent为normalized SHORT，切线由MikkTSpace计算。导入软件须支持KHR_mesh_quantization；不同引擎外观未逐一验收。
- 组件共享同名材质；检视器导入后先按材质名复用，再交GPU。33个primitive不是整个场景/阴影的draw call预算。
- PNG源文件、合并glTF/GLB在交付包附带；组件路径及SHA见asset-report.json。组件最大645,011 bytes；合并glTF 5,099,097 bytes、GLB 3,805,544 bytes，不能假装适配历史2MiB MCP读回限制。
- 瑞兽只有安装座；尺度人形仅在检视页，未导出。无LOD、Meshopt/Draco、KTX2、碰撞代理或可进入室内承诺。

## 在隔离副本复现

基于现有原型与v0.25组件/检视页。Node依赖沿用锁文件，未新增运行时依赖。`npm ci`后，正常`npm test`和`npm run build`使用已经导出的组件，不需要Python或QA工具。

重建需要Python、NumPy、Pillow及项目Node依赖：`npm run assets:gate-tower`；源PNG落到art-source/qy-gate-v03/textures，模型落到assets/qy-gate-v03。相同已安装环境重复生成29文件SHA一致；不是跨版本逐字节保证。

可选格式QA：另装gltf-validator@2.0.0-dev.3.10，运行`npm run test:gate-tower:format`。可选浏览器QA：另装Playwright 1.63.0/Chromium；开发服务就绪后设置VITE_URL为gate-tower.html地址，运行`npm run test:gate-tower`。TEST_OUTPUT可指定证据目录；QA依赖不加入游戏依赖，不授权在用户主机安装/执行。

生产入口gate-tower.html始终使用14个组件；合并glTF/GLB仅在开发QA参数中加载。导入测试不是正式角色碰撞或性能验收。
