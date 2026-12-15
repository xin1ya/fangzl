# M1-L0.1 设计数据

状态：accepted_design_baseline_not_implemented。用户已接受 L0.1 设计范围（D-016、approval.json），尺寸仍为设计参数，不是概念图测绘或已实现的游戏坐标。

入口说明：../3d-world-m1-layout.md。平面 site-plan.svg 与剖面 route-profile.svg 使用 layout.json 同一数据源，CSV 为表格导出。参数变更后应同步重出图表并重新校验，不单独改某张图。

静态验证脚本只读取同目录 layout.json，不加载游戏/存档，不做网络请求，不写文件。可在受控环境运行：

```text
python validate-layout.py
```

本轮结果已保存为 validation.json。校验 PASS 仅指设计图数据一致性和所声明的几何约束，不是游戏实走、相机、设备性能或 M1 用户验收。

占位建筑未包含正式资源、碰撞代理、LOD、许可与预算。节点/边数据未接入现有原型，不能直接覆盖旧场景或旧存档坐标。
