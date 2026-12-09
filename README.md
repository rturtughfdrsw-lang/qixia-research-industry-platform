# 栖霞区科研生产大数据服务平台

打开系统首先进入产业地图。首页使用栖霞区域真实卫星影像、局部建筑轮廓和明确标记的模拟企业资料，可直接浏览。顶部的“数据管理”进入需要登录的企业台账，录入、修改与审核写入 PostgreSQL。

## 启动地图原型

使用 Node.js 20.19+ 或 22.12+，浏览器需支持 WebGL 2。项目根目录执行以下命令。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

打开 Vite 显示的地址，默认是[本机产业地图](http://127.0.0.1:5173/)。首次安装依赖需要联网。默认底图、3D 建筑、演示档案和产品图均在本地，单独启动前端即可体验。

1. 点击总览上带名称的“南京某智能制造有限公司”，也可用顶部搜索定位。地图高亮节点，并实际执行飞行、缩放与倾斜。
2. 镜头到达后，从浮卡选择“查看完整档案”。右侧面板展示地址、行业、主营产品、简介、经纬度、数据来源与扩展示例。关闭面板可继续在当前视角浏览。
3. 使用左侧主体、产业和图层筛选，切换 3D 建筑或点击“返回总览”。手机上从“筛选”按钮打开筛选面板。

当前卫星底图是 2024-10-02 的 Sentinel-2 历史影像。主企业周边叠加 732 个建筑轮廓，高度统一按 8 米示意。全部演示企业和坐标都是虚构数据。影像无法加载时自动切换到具有同样镜头交互的本地模拟地图。[来源、许可及覆盖范围](docs/MAP_SOURCE.md)

本机实测截图：[首页总览](docs/acceptance/industry-map-home.jpg) · [飞近后的右侧企业档案](docs/acceptance/industry-map-detail.jpg)。

### 地图组件与数据接口

| 位置 | 输入与职责 |
| --- | --- |
| `src/data/enterprises.json`、`src/types/enterprise.ts` | 演示企业档案；坐标为 WGS84 十进制度，ID 用于关联点位、摘要和详情。 |
| `src/maps/nodes.ts` | `toEnterpriseNode` 将档案投影为 `MapNode`，只传递 ID、名称、坐标、颜色和重点节点标记。 |
| `src/components/map/MapView.vue` | 接收节点与图层开关，用 MapLibre 控制相机、投影和标记，选中时向上返回 ID。 |
| `src/views/IndustryMapView.vue` | 按 ID 关联档案，协调搜索、筛选、到达后显示摘要和详情开关。浮卡与详情位于 `src/components/enterprise/`。 |
| `src/maps/providers.ts` | 按配置加载底图，支持已授权的 MapLibre 样式、内置卫星影像与本地模拟地图。 |

现有管理端通过带登录会话的 `GET /api/map/enterprises` 读取审核通过且有坐标的企业，通过 `GET /api/enterprises/{id}` 获取详情。接入业务数据时可将接口返回映射为 `MapNode[]`，保留来源与测试标记，详情按 ID 查询。公开演示页面独立使用本地演示档案。高校和科研院所保留主体入口，当前标为“待接入”。

### 地图交互复验

启动 Vite 后，在另一终端运行 `npm run test:map`。默认配置下，该测试分别验证桌面、手机以及卫星文件加载失败后的流程。Windows 使用已安装的 Edge，其他系统可先通过 `npx playwright-core install chromium` 安装测试浏览器，也可通过 `BROWSER_CHANNEL` 指定已安装的 Chrome。使用非默认端口时设置 `PLATFORM_URL`。

## 使用 Docker Compose 启动

在项目根目录操作，需要 Docker 和 Compose v2。

1. 复制 `.env.example` 为 `.env`。分别设置 `DB_PASSWORD`、`ADMIN_PASSWORD`、`MINIO_ROOT_PASSWORD`。管理员密码至少 8 个字符，最多 72 个 UTF-8 字节。MinIO 密码至少 8 个字符。默认管理员用户名为 `admin`。
2. 执行以下命令。首次构建会下载前后端依赖并从固定版本源码编译 MinIO。

```sh
docker compose up -d --build
docker compose ps -a
docker compose logs backend
```

从地图顶部进入[数据管理工作台](http://127.0.0.1:5173/#/workspace)，用第一步设置的管理员账号登录。端口已占用时可在 `.env` 中修改 `WEB_PORT` 等端口映射。默认后端端口为 8080，PostgreSQL 为 5432，MinIO S3 和控制台分别为 9000、9001。容器端口绑定到本机环回地址。

后端启动时由 Flyway 执行数据库迁移。管理员密码只在空用户表首次启动时用于创建账号。对象存储的初始化服务 `storage-init` 成功执行后退出，创建私有桶 `qixia-files`。PostgreSQL 和 MinIO 分别使用命名卷 `pg-data`、`object-data`。使用 `docker compose down` 停止整套服务，之后用 `docker compose up -d` 恢复。

## 本地开发

准备 JDK 17、Maven 3.9、PostgreSQL 16，以及 Node.js 20.19+（或 22.12 及以上版本）。本地开发可使用 Compose 的基础服务，或使用已有 PostgreSQL 实例。已有实例需创建由应用账号管理的空数据库，例如 `qixia`，并授予该账号创建表和索引的权限。

在一个 PowerShell 7.1 或更高版本的终端从项目根目录启动后端。将示例值替换为实际数据库信息及首次引导密码。单独运行 Java 时从进程环境读取配置。

```powershell
$env:DB_URL = 'jdbc:postgresql://127.0.0.1:5432/qixia'
$env:DB_USER = 'qixia'
$env:DB_PASSWORD = Read-Host '数据库密码' -MaskInput
$env:ADMIN_USERNAME = 'admin'
$env:ADMIN_PASSWORD = Read-Host '初始管理员密码' -MaskInput
mvn -f backend/pom.xml spring-boot:run
```

在另一个终端启动前端。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

打开 Vite 实际打印的地址。浏览器通过同源 `/api` 调用后端，开发代理默认转发到 `127.0.0.1:8080`。验证生产构建可运行 `npm run build` 和 `mvn -f backend/pom.xml package`。部署构建好的前端时须同时提供 `/api` 反向代理，参考 `deploy/nginx.conf`。

## 从录入到上图

1. 在“数据录入”填写企业名称、数据来源和已有资料。需要上图时，成对填写 WGS84 十进制度经纬度。使用虚构资料时勾选“此记录为测试数据”。
2. 保存后打开企业详情，状态为“待审核”。审核员在“数据审核”选择企业，核对字段和来源后点击“审核通过”，或填写原因后点击“退回修改”。
3. 在“企业管理”按企业名称或信用代码检索，打开详情或修改资料。修改后重新进入待审核队列。写入和审核都校验版本，遇到冲突请重新载入当前资料。
4. 在[审核企业点位](http://127.0.0.1:5173/#/workspace/map)选择点位，镜头飞至企业，卡片可打开同一份企业详情。此页显示审核通过且经纬度完整的有效记录，使用本地模拟地貌，测试企业会显示测试标记。

## 核心接口与权限

接口统一使用 `/api` 前缀。浏览器通过 HttpOnly 会话 Cookie 鉴权。成功响应返回 JSON，退出及删除成功返回 204。业务错误使用 HTTP 状态码和 `{"message":"说明"}`。

| 接口 | 用途 | 角色 |
| --- | --- | --- |
| `POST /auth/login`，`GET /auth/me`，`POST /auth/logout` | 登录、获取当前账号、退出 | 登录入口公开，其余需登录 |
| `GET /enterprises?q=关键词&status=PENDING`，`GET /enterprises/{id}` | 搜索、状态过滤、详情 | 全部登录账号 |
| `POST /enterprises`，`PUT /enterprises/{id}` | 创建、更新并提交审核 | EDITOR、ADMIN |
| `DELETE /enterprises/{id}?version=N` | 软删除，保留来源及审核记录 | EDITOR、ADMIN |
| `POST /enterprises/{id}/review` | 提交 decision、comment、version；退回必填原因 | REVIEWER、ADMIN |
| `GET /map/enterprises` | 查询可展示的企业点位 | 全部登录账号 |
| `GET /users`，`POST /users`，`PUT /users/{id}` | 列出、创建、调整角色、重设密码或停用账号 | ADMIN |

创建用户时提交 `username`、`displayName`、`password` 和 `role`，修改时可传 `active` 及新密码。新增企业至少提供 `name`、`sourceName`。修改企业时提交整份基础资料及读取时的 `version`，测试记录使用 `isTestData: true`。审核结论取 `APPROVED` 或 `REJECTED`。

## 项目结构

| 位置 | 内容 |
| --- | --- |
| `src/router.ts`、`src/services/api.ts` | 页面路由、会话与统一请求 |
| `src/views/admin/`、`src/components/admin/` | 工作台、业务页面与公共组件 |
| `src/views/EnterpriseMapPage.vue`、`src/maps/providers.ts` | 业务地图及底图接口，后续可接入经批准的卫星影像和建筑样式 |
| `backend/src/main/java/cn/qixia/platform/` | Spring Boot API、角色校验、事务与数据访问 |
| `backend/src/main/resources/db/migration/` | Flyway 初始化及后续增量迁移 |
| `compose.yaml`、`deploy/` | 容器、数据库、对象存储和前端代理 |

企业使用稳定主键 `enterprise.id`。来源记录和审核记录通过外键关联企业与操作用户，审核历史同时记录版本。后续技术需求或专利等实体可通过增量迁移关联企业，高校和科研成果可建立独立主表。MinIO 已预留文件桶，本期企业表单收集结构化资料。

## 复验

通过前端地址执行以下脚本，使用管理员会话验证录入、退回、修改、旧版本冲突、批准、地图筛选、重新登录读取及删除。脚本自动创建一条具名测试企业，结束时软删除，历史记录仍保存在数据库。

```powershell
$env:PLATFORM_URL = 'http://127.0.0.1:5173'
$env:ADMIN_PASSWORD = Read-Host '验收账号密码' -MaskInput
node scripts/verify-enterprise-flow.mjs
```

管理系统的实测范围见 [企业录入与审核联调记录](docs/PHASE1_ACCEPTANCE.md)。

