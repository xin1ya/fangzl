# 山门LOD与地面代理研究｜v0.29

源模型是原始qy-gate-v03，未改动任何原件。assets/qy-gate-runtime为新衍生产物；不改变已选造型或D-016布局，不构成美术/设备/布局验收。

由项目脚本scripts/build-gate-runtime.mjs生成。开发依赖meshoptimizer 0.25.0（MIT，锁文件固定实际版本）只在离线减面时使用；运行时不加载其WASM或增加压缩解码扩展。没有下载美术或复制参考图。保留原6种材料和12张源模型内嵌PBR图，贴图不是概念参考图。

原v0.3 POSITION1/1024m与normalized SHORT法线/切线继续保留。只使用源顶点，保留primitive极值点；保留源顶点的UV/法线/切线，不重新烘焙法线/重算新Mikk域。出现退化三角形/UV的primitive减面候选回退到已验证的较高档；L2不比L1面数更多，不隐藏整块装饰。

28个标准自包含glTF组件，L1/L2各14个；无Draco/Meshopt运行时压缩，无KTX2、纹理LOD。文件和算法误差数据见runtime-report.json。算法返回的绝对误差不是Hausdorff距离证明，不能推断全机位轮廓误差。

player-proxy.json只含6个保守AABB用于地面站立角色的扫掠粗检测。未覆盖屋顶/上层/飞行/镜头；不能直接作为整座建筑的完整碰撞代理。碰撞脚本不会修改正式角色或世界布局。

npm ci遵循更新锁文件；普通npm test/build使用已生成组件。可选再生成npm run assets:gate-runtime；可选QA npm run test:gate-runtime和test:gate-runtime:format需要单独Playwright/Chromium或gltf-validator（不加入游戏运行依赖）。未在用户主机执行这些命令。原14组件与新28组件的总储存增加，惰性加载/旧档释放也不表示切换时没有峰值内存。
