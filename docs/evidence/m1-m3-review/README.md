# 前序 M1—M3 隔离审查结果

这些日志与 JSON 来自 2026-10-05 的前序审查，本次只归档，未重新执行。被测原型源文件当时与远端 SHA-256 一致；Linux 隔离副本、Node 20.20.2、锁文件 Vite 6.4.3、Three.js r180、Chromium/SwiftShader，不是用户 Windows 本机或实体手机验收。

- unit-test.log：4/4 碰撞逻辑通过。
- build.log：构建通过，仍有大 chunk 提示。
- map-test.log：6/6 静态可达，不是六次实际键盘旅程。
- route-herb-1.log：原键盘脚本超时，不能计通过，也不能直接据此判地图堵路。
- runtime-audit.json / browser-audit.json：道路对象非法、FPS 和相机定点复现，未修复。
- replica-hashes.json / snapshot-consistency.json：审查当时的源文件与版本核对，不表示本次主控更新后文档版本仍相同。

原脚本、被测副本及启动截图保存在 Arena 工作区，不属于本次项目文件归档范围。当前 M1 已重启，新布局尚未实现；本目录的旧布局证据不自动适用于新地图。
