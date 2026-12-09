# 地图资源与使用条件

核验日期为 2026 年 12 月 8 日。首页产业地图默认从本地读取栖霞区域 Sentinel-2 卫星影像和演示企业附近的 OpenStreetMap 建筑轮廓。影像为历史遥感观测，三维建筑由真实轮廓按示意高度挤出。企业名称、地址、点位及业务档案均为演示资料。

## 首页卫星影像

| 项目 | 本次交付 |
| --- | --- |
| 来源 | Copernicus Sentinel-2A，Level-2A 真彩色 TCI，分辨率 10 米，影像日期 2024-10-02 |
| 源景 | `S2A_T50SPA_20241002T024809_L2A`，MGRS 网格 50SPA。STAC 元数据给出 `visual` COG 地址。 |
| 本地文件 | `public/maps/qixia-sentinel2-20241002.webp`，4096 × 3155 像素 |
| 处理 | 从 EPSG:32650 的真彩栅格读取覆盖区域，重投影到 EPSG:3857，双线性重采样，编码为质量 88 的 WebP。源影像 10 米空间细节决定最大有效细节，镜头放大不会增加观测分辨率。 |
| 覆盖 | 西界 118.68°E，南界 31.99°N，东界 119.14°E，北界 32.29°N。四角以经纬度传给 MapLibre 图像源。 |
| 署名 | **Contains modified Copernicus Sentinel data 2024** |

Sentinel 使用条款允许在符合法律的前提下复制、分发、修改数据并与其他数据组合。裁切、重投影后的影像保留上述修改数据署名。STAC 镜像提供数据文件的获取地址。项目中分发区域影像及其来源信息，浏览器展示时直接访问本机文件。[Copernicus Sentinel 数据许可](https://cds.climate.copernicus.eu/licences/ec-sentinel) · [Copernicus Data Space 使用条件](https://dataspace.copernicus.eu/terms-and-conditions) · [本景 STAC 原始元数据](https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/50/S/PA/2024/10/S2A_T50SPA_20241002T024809_L2A/S2A_T50SPA_20241002T024809_L2A.json)

## 局部建筑轮廓

`public/maps/qixia-buildings.geojson` 包含示范企业附近 **732 个**完整的闭合建筑轮廓。2026-12-08 对 OpenStreetMap 官方地图数据 API 执行了一次区域提取，服务器返回 HTTP 200。查询范围为 118.9010°E 至 118.9300°E、32.1320°N 至 32.1560°N。提取带 `building` 标签的闭合路径（way），以其引用节点的位置重建 Polygon，统一外环方向，保留源 way ID。此范围有 732 条符合条件的路径，无建筑关系（relation），输出逐一核对了闭合性。

此提取中的 732 条建筑路径都未记录 `height` 或 `building:levels`。渲染器在缩放 13.5 级以上统一按 8 米示意高度挤出轮廓，原始 GeoJSON 保留平面几何。企业标记的位置和所属单位均属于演示资料。建筑轮廓的覆盖范围限于上述提取窗口。

建筑数据署名为 **© OpenStreetMap contributors**。本项目提供的可编辑 GeoJSON 提取物依 ODbL 1.0 提供，地图通过建筑源的 attribution 显示版权链接。影像和企业资料是单独的数据源。[OpenStreetMap 版权及署名](https://www.openstreetmap.org/copyright) · [ODbL 1.0 许可](https://opendatacommons.org/licenses/odbl/1-0/) · [原始区域数据接口](https://api.openstreetmap.org/api/0.6/map?bbox=118.9010,32.1320,118.9300,32.1560) · [可编辑的 GeoJSON](../public/maps/qixia-buildings.geojson)

## 可选服务与回退

| 顺序 | 条件 | 加载方式 |
| --- | --- | --- |
| 1. 项目授权样式 | 有许可用于本项目的 MapLibre Style JSON 地址及署名 | 同时设置 `VITE_AUTHORIZED_STYLE_URL` 和 `VITE_AUTHORIZED_ATTRIBUTION`。样式可提供影像和 `fill-extrusion` 建筑层。使用方需核对来源许可、坐标系和栖霞覆盖。 |
| 2. MapTiler 卫星 | 已配置本项目自己的受限浏览器 Key，套餐适用于实际用途 | 通过 Satellite v2 TileJSON 取影像，读取 Planet v3 的 `building` 图层及估算高度字段。保留对应来源署名和适用的 Logo。 |
| 3. 内置区域卫星 | 默认。随站点提供影像和局部建筑数据 | 本地文件读取，支持离线浏览、飞行、旋转、倾斜与缩放。 |
| 4. 本地模拟地图 | 前面的样式、资源加载报错或初始化超时 | 本地生成地形示意、道路、园区及建筑，继续相同企业交互并切换底图来源提示。 |

本机只存在空白地图凭据模板，运行环境未设置上述三个地图变量。对 MapTiler Satellite TileJSON 的无凭据请求返回 HTTP 403。MapTiler 要求使用自己的 Key，免费计划用途和额度有约束。镜像、离线分发和商用需核对相应许可。带授权凭据的服务连通性和栖霞覆盖情况留待实际配置时验证。[MapTiler Cloud 条款](https://www.maptiler.com/terms/cloud/) · [卫星图层](https://docs.maptiler.com/schema-raster/satellite/) · [建筑图层与高度字段](https://docs.maptiler.com/schema/planet/#building) · [地图署名规范](https://docs.maptiler.com/guides/map-design/attribution/add-attribution/)

另核验了免密的 NASA GIBS。其 EPSG:3857 WMTS 能力文档在本机返回 HTTP 200，Terra/MODIS 真彩层的矩阵为 `GoogleMapsCompatible_Level9`，格式为 JPEG。该图层约为 250 米/像素，可用于区域环境浏览；本次企业近景采用像素尺寸更小的 Sentinel-2 影像和单独的建筑图层。[GIBS 服务能力](https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml) · [NASA 真彩色图层说明](https://gis.earthdata.nasa.gov/portal/home/item.html?id=780c03ffe3dc42e8bb03ca3b07bb283e)

本次验收环境为本机前端原型。境内面向社会公开提供地图时，需结合实际公开内容、服务主体及适用例外核对地图审核、互联网地图服务和标注要求。本次资源核验覆盖素材许可及本机渲染，未取得公开成图审图号。[《地图管理条例》第二条、第十五条及第五章](https://www.fmprc.gov.cn/web/wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/dtdmxgfl/202303/P020230313586382250479.pdf)

## 配置与数据接口

将所需 `VITE_` 变量设在开发环境或项目根目录的 `.env.local`，重启 Vite，生产发布时重新构建。浏览器可读的 Key 应由提供者限制来源和配额。授权样式中的瓦片、字体、图标也须允许该前端来源访问。

`src/maps/providers.ts` 负责底图选择，`src/maps/sentinel.ts` 负责区域影像样式，`src/maps/buildings.ts` 负责提取轮廓的着色与高度。地图资源与演示企业数据分别维护。管理工作台的已审核企业点位仍由 `GET /api/map/enterprises` 提供，经纬度采用 WGS84 十进制度。该业务页面单独使用本地模拟地貌。

## 产品示意图

企业档案中三张产品示意图为本项目使用内置图像生成工具制作，作为模拟产品的配图。

| 文件 | 生成提示中的主体 |
| --- | --- |
| `public/products/robot.webp` | Industrial orange six-axis robotic arm with a small gripper in a clean manufacturing cell, cool graphite workbench |
| `public/products/automation.webp` | Modular automated manufacturing machine with aluminum frame, glass safety enclosure and a compact conveyor in a clean modern factory |
| `public/products/parts.webp` | Close-up of neatly arranged precision machined metal components, brushed silver flanges, turned bushings and a small gear on a graphite worktop |

三张图使用同一套构图提示，将表中的主体替换到 `{subject}`。

```text
Landscape 3:2 industrial product photograph for a Chinese enterprise resource directory, small thumbnail legibility. {subject}. Camera in three-quarter view, subject centered and fully legible, restrained cool-neutral commercial photography, gently diffused light, high material fidelity. No people, no captions, no branding, no watermark.
```

