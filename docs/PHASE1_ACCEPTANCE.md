# 第一阶段联调记录

2026 年 12 月 8 日，在 Windows 本机使用 Edge、Vue 3、Java 17、Spring Boot 3.5.8 和 PostgreSQL 16.4 完成验收。浏览器访问 Vite 的 5173 端口，所有业务请求经同源代理到 8080。PostgreSQL 使用独立数据目录和 55432 端口。系统未预置企业名录。

## 实测结果

| 验收项 | 操作和观测结果 |
| --- | --- |
| 前端构建 | `npm run build` 完成 Vue TypeScript 检查和 Vite 生产打包。MapLibre 依赖触发构建体积提示，地图页面按路由加载。 |
| 后端和数据库 | Maven 成功打包可执行 JAR。Flyway V1 已写入数据库迁移记录。连接真实 PostgreSQL 运行 3 项后端测试，0 失败、0 错误、0 跳过。 |
| 账号和权限 | 验证匿名访问返回 401，录入员审核被拒绝，管理员创建、停用账号成功。已停用用户的原会话再次访问返回 401。 |
| 企业操作 | 浏览器登录，录入有坐标的测试企业，提交审核，审核退回并填写原因，修改地址后重新提交，最终审核通过。企业列表可按名称查询，详情页刷新后仍有完整记录。 |
| 数据持久化 | 使用独立 PostgreSQL 连接查询本次浏览器产生的企业。最终状态 APPROVED、版本 4、测试标记为真。数据库包含 2 条来源记录和 2 条审核记录，退回发生于版本 2，通过发生于版本 4，审核人均为本地验收管理员。 |
| 产业地图 | 待审核记录未进入点位接口。审核后从业务地图点击点位，镜头飞至倾斜视角，卡片展示企业名称和测试标记，点击卡片进入同一档案。 |
| 冲突和删除 | 使用过期版本修改返回 409。软删除后原详情返回 404，地图查询移除该点位。 |
| 前端布局 | Edge 中完成真实业务操作，390 像素宽度的详情页无横向溢出。另在桌面和手机尺寸验证登录页和管理页空状态、移动导航。 |
| 文件存储 | 本机独立运行 MinIO。在私有桶 `qixia-files` 写入测试对象，重启后读回并比对内容，删除成功。匿名访问私有桶返回 403。 |
| 容器配置 | Compose v2 配置解析通过。本机缺少 Docker 守护程序，整套容器启动留待有 Docker 的环境验证。 |

浏览器验收后保留一条带测试标记的企业档案（本机企业 ID 4），可在工作台、企业管理和地图中查看。自动接口复验脚本创建的其他记录均已软删除。下图均来自本次本机验收。

![工作台显示已审核的测试企业](acceptance/workbench.png)

![点击审核通过的企业后展示模拟底图与企业卡片](acceptance/map.png)

## 本机运行实例

- 企业管理工作台位于[本机数据管理入口](http://127.0.0.1:5173/#/workspace)。用户名为 `admin`。本机随机生成的密码位于当前用户的 `%LOCALAPPDATA%\qixia-platform\admin-password.txt`。
- PostgreSQL 数据目录为 `%LOCALAPPDATA%\qixia-platform\pgdata`。数据库和用户均为 `qixia`，数据库密码位于同目录上一级的 `pg-password.txt`。
- MinIO 的 API 位于本机 9000 端口，[控制台](http://127.0.0.1:9001/)位于 9001 端口。用户名为 `qixia-storage`，密码文件为 `%LOCALAPPDATA%\qixia-platform\minio-password.txt`，持久化目录为同级的 `objects`。

本机服务停止后可在项目根目录用 PowerShell 恢复。以下命令分别启动 PostgreSQL、MinIO 和前台运行的后端，仅执行需要恢复的部分。

```powershell
$runtime = Join-Path $env:LOCALAPPDATA 'qixia-platform'
& "$runtime/pg16/bin/pg_ctl.exe" -D "$runtime/pgdata" -l "$runtime/postgres.log" -o "-h 127.0.0.1 -p 55432" -w start
& "$runtime/start-minio.ps1"

$env:DB_URL = 'jdbc:postgresql://127.0.0.1:55432/qixia'
$env:DB_USER = 'qixia'
$env:DB_PASSWORD = (Get-Content -Raw "$runtime/pg-password.txt").Trim()
$jdk = Join-Path $env:TEMP 'qx-stage1-build/jdk17.0.21_1'
& "$jdk/bin/java.exe" '-Dserver.address=127.0.0.1' -jar backend/target/research-platform-0.1.0.jar
```

另开终端执行 `npm run dev -- --host 127.0.0.1`。如果临时 JDK 已被系统清理，可改用安装的 Java 17 运行同一个 JAR。新环境的建库、构建和启动步骤见 [项目启动说明](../README.md)。

## 重复测试

在项目根目录设置指向验收数据库的 `DB_URL`、`DB_USER` 和 `DB_PASSWORD` 后，可用以下命令运行后端测试。空库首次运行时另需设置 `ADMIN_PASSWORD`。

```powershell
$env:RUN_PG_TESTS = 'true'
mvn -f backend/pom.xml test
```

前端服务和后端同时运行时，在本机验收环境执行以下命令可复验整条代理和数据库链路。

```powershell
$env:PLATFORM_URL = 'http://127.0.0.1:5173'
$env:ADMIN_PASSWORD = (Get-Content -Raw "$env:LOCALAPPDATA/qixia-platform/admin-password.txt").Trim()
node scripts/verify-enterprise-flow.mjs
```

