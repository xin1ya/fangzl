# 原创瑞兽｜UV、石材与射线AO试样

> 当前文件已同步并校验；下文保留制作阶段来源，实际同步状态见../../../../docs/3d-world-guardian-sync035.md。

2026-10-06 / v0.35，Arena本地，未MCP同步。build-guardian-material.mjs与lib/bake-vertex-ao.mjs制作；无外部网格/图像或参考图复制。

使用v0.34修正灰模，几何不改；xatlasjs 0.2.0展开与67个微岛补片保持。预留条带由256压到64像素，当前1399×1458，覆盖40.2%。仍有1290个亚像素面；采样无覆盖冲突不等于精确UV无重叠认证。

两张嵌入PNG为原创程序化sRGB基色与线性ORM。R是基于实际灰模的有限半径顶点射线AO：34709顶点×64方向、12cm半径、1mm法线偏移；重心插值写入图集，glTF occlusionTexture强度0.7。G粗糙度、B金属度0。不是逐像素射线、高模投射或场景AO；无法线贴图或切线。

当前GLB4530420 bytes，SHA及采样统计见material-report.json。它与灰模是同一当前几何的对照，不是保留旧模型。npot、UV效率/微岛接缝、细节法线、LOD/碰撞/实机及最终美术仍未验收。

npm run assets:guardian-material重建；guardian-study.html中可切换灰模/石材与AO。详见../../../../docs/3d-world-guardian-ao.md。未采购外部美术资产。
