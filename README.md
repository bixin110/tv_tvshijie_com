# 良家影视 · TVShiJie

<img src="public/liangjia.png" width="64" height="64" alt="良家影视 Logo">

良家影视是基于 LibreTV Next.js 版独立维护的自托管影视聚合工具。支持多片源搜索、按片源和类型浏览、点播、IPTV 直播与观看历史。公开仓库提供应用代码，部署后可从设置添加自己有权使用的片源。

[公开仓库](https://github.com/bixin110/tv_tvshijie_com) · [安装与部署](#安装与部署) · [首次使用](#首次使用) · [常见问题](#常见问题) · [许可证](LICENSE)

## 功能

- 多片源并行搜索，同名影片合并显示，可比较来源、测速并换源。
- 按片源和类型浏览，支持地区、年份、演员或导演筛选。加载设置可选每批 10 至 200 条。
- 点播支持进度续播、自动连播、广告过滤、倍速、画中画，以及手动切换浏览器原生 HLS 和 HLS.js。
- 直播支持 M3U 列表、频道分组、收藏、频道检测和可选 XMLTV 节目单。
- 首页推荐支持豆瓣、Bangumi 和影视榜单。观看历史和个人偏好保存在当前浏览器。

## 安装与部署

| 方式 | 适用场景 |
| --- | --- |
| [Cloudflare Workers](#方式一-cloudflare-workers) | 通过 GitHub 自动构建并部署到公网 |
| [Docker Compose](#方式二-docker-compose) | 在 NAS、VPS 或装有 Docker 的电脑运行 |
| [Node.js](#方式三-nodejs) | 本地开发或在 Node.js 服务器运行 |

### 方式一 Cloudflare Workers

1. 登录 GitHub，将本仓库复制到自己的账号下。后续在自己的仓库修改配置，并确保 Cloudflare 的 GitHub 集成有权读取该仓库。
2. 在仓库根目录打开 `wrangler.jsonc`。公开版默认 Worker 名称为 `tv-clean`。如果改名，同时更新 `name`、`services` 中 `WORKER_SELF_REFERENCE` 对应的 `service`，以及 `cloudflare/check-deploy.mjs` 中检查的名称。三个值必须与 Cloudflare 中的 Worker 名相同。
3. 在 Cloudflare 控制台打开 **Workers 和 Pages → 创建应用 → 连接 Git 仓库**。选择自己的仓库，并将生产分支设为 `main`。若已有 Worker，可在该 Worker 的构建设置中连接仓库。
4. 填写下表的构建配置，保存并启动部署。构建日志应先生成 OpenNext 产物，再由 Wrangler 部署。[Workers 构建配置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

   | 配置 | 值 |
   | --- | --- |
   | 项目根目录 | 仓库根目录 |
   | 构建命令 | `npm run cf:build` |
   | 部署命令 | `npm run cf:deploy` |
   | 构建环境 Node.js | 22.16 或更新的 Node.js 22，必要时设置 `NODE_VERSION` |

5. Worker 创建后，打开它的 **设置 → 变量和机密**，添加名为 `PASSWORD` 的**运行时机密**，填入自己的访问密码并部署。登录接口读取运行时机密，构建环境变量用于构建过程。[Workers 运行时机密](https://developers.cloudflare.com/workers/configuration/secrets/)
6. 在 **部署**页确认最新版本成功。打开项目的 `workers.dev` 地址，确认出现登录页。输入密码和验证码后，按[首次使用](#首次使用)添加片源，测试搜索、点播和直播。
7. 如需自定义域名，在 Worker 的 **域和路由**中添加自己的域名并确认 HTTPS 正常。若用 Git 管理域名，也可以在 `wrangler.jsonc` 的 `routes` 中配置 `custom_domain`，填入自己的域名。[Workers 自定义域名](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
8. 后续向连接的生产分支推送更新。到 **部署**页检查新提交是否已生效。也可访问自己站点的 `/api/status`，查看 `revision`、`version` 和 `passwordRequired`。

### 方式二 Docker Compose

1. 安装 Git、Docker 和 Docker Compose 插件。确认 `docker compose version` 能正常输出版本。
2. 克隆仓库并进入项目目录。

   ```bash
   git clone https://github.com/bixin110/tv_tvshijie_com.git
   cd tv_tvshijie_com
   ```

3. 复制 `.env.example` 为 `.env`。Linux 或 macOS 可用 `cp .env.example .env`，Windows PowerShell 可用 `Copy-Item .env.example .env`。打开 `.env`，将 `PASSWORD` 的示例值替换成自己的密码。
4. 从本仓库源码构建并启动。Compose 文件的默认镜像标签沿用了上游名称，因此首次部署和后续更新都使用 `--build` 构建当前仓库的代码。如需自定义本地镜像标签，可在 `.env` 中设置 `LIBRETV_IMAGE`。

   ```bash
   docker compose up -d --build
   docker compose ps
   docker compose logs --tail=50
   ```

5. 在同一台设备打开 [http://localhost:8080](http://localhost:8080)。远程部署时，将主机名换成服务器地址，公网访问可在前面配置 HTTPS 反向代理。
6. 更新时在项目目录运行 `git pull --ff-only`，再运行 `docker compose up -d --build`。停止服务可运行 `docker compose down`。

### 方式三 Node.js

1. 安装 Git 和 Node.js 22.16 或更新的 Node.js 22。用 `node --version`、`npm --version` 确认安装成功。
2. 克隆公开仓库并进入目录，执行 `npm ci` 安装锁定的依赖。
3. 将 `.env.example` 复制为 `.env.local`，把 `PASSWORD` 改成自己的密码。
4. 开发时运行 `npm run dev`，打开 [http://localhost:8080](http://localhost:8080)。
5. 生产运行时，在项目目录依次执行：

   ```bash
   npm run build
   npm run start
   ```

6. 修改运行时变量后重启进程。更新代码后重新执行 `npm ci` 和 `npm run build`，再启动新进程。

## 首次使用

1. 打开站点，用部署时设置的访问密码和页面验证码登录。
2. **添加点播源**。进入 **设置 → 源管理 → 点播源 → 添加 API**，填写名称及兼容 Apple CMS 的 API 地址，保存并勾选启用。回首页搜索影片，或进入顶部「按片源」切换片源和类型。
3. **添加直播源**。进入 **设置 → 源管理 → 直播源**，添加可访问的 M3U 订阅地址。需要节目单时填写 XMLTV EPG 地址，保存并启用后到「直播」选择频道。
4. **导入订阅**。进入 **设置 → 源管理 → 数据源订阅**，添加 LibreTV-SourceList JSON 或兼容的 TVBox 配置地址并同步。完成后到点播源和直播源面板确认导入结果及启用状态。
5. **调整播放与加载**。点播画面的齿轮可选择可用的 HLS 播放方式。到 **设置 → 偏好设置 → 加载设置** 可修改封面加载方式及数据加载数量，默认 50 条。
6. **备份配置**。到 **设置 → 数据 → 配置导入导出** 导出设置和片源配置。导出文件可能包含私人订阅地址，请妥善保存。

## 常用环境变量

Cloudflare 部署请在 Worker 运行时设置。Node.js 部署使用 `.env.local`。Docker Compose 部署时，除 `PASSWORD` 外，可按需在 `docker-compose.yml` 的 `environment` 中启用相应变量。

| 变量 | 用途 |
| --- | --- |
| `PASSWORD` | 必填。站点访问密码 |
| `PROXY_SECRET` | 可选。会话签名密钥，多实例部署可配置同一个随机密钥 |
| `DEFAULT_SOURCES` | 可选。点播源 JSON 数组，条目包含 `name`、`url`，可附 `detail` |
| `DEFAULT_LIVE_SOURCES` | 可选。直播源 JSON 数组，条目包含 `name`、`url`，可附 `epg` |
| `DEFAULT_SUBSCRIPTIONS` | 可选。订阅 URL 字符串数组，或含 `url`、`name`、`refreshDays` 的对象数组 |
| `DEFAULT_RECOMMEND_SOURCE` | 可选。首页推荐默认来源，可用 `douban`、`bangumi`、`hot-list` |
| `SEARCH_MAX_PAGES` | 可选。每个点播源搜索时最多请求的页数 |
| `SEARCH_SOURCE_TIMEOUT_MS` | 可选。单个搜索源的请求总时限，单位为毫秒 |
| `REQUEST_TIMEOUT` / `MAX_RETRIES` | 可选。代理请求超时（毫秒）和重试次数 |
| `COOKIE_SECURE` | 可选。通过 HTTPS 访问时可用 `true` 强制会话 Cookie 只经 HTTPS 发送 |

密码、会话密钥和私人订阅请通过运行时机密或本机环境文件配置。开发时保持实际的 `.env`、`.env.local`、`.dev.vars` 在版本控制之外。

## 常见问题

- **提示需要设置密码**。检查 `PASSWORD` 已配置在正在访问的 Worker 或容器运行时，重新部署或重启后查看 `/api/status`。
- **登录了却搜不到影片**。先检查至少一个点播源已勾选，再在源管理中测试该源。首页推荐与点播片库是两份数据，推荐有条目时也需要可用点播源来播放。
- **能搜索但播放失败**。先换同名资源的其他来源；HLS 流可在播放器齿轮中切换浏览器原生 HLS 或 HLS.js。某个选项显示不可用时，当前浏览器未报告支持。
- **Cloudflare 没部署最新提交**。检查 Git 连接的仓库、生产分支和最近一次构建日志。Worker 名称、自绑定和部署检查脚本要一致。
- **自建 IPTV 无法访问内网地址**。Workers 版本使用公网出站并限制私网目标。需要访问自己的私网 IPTV 时，请使用位于同一网络的 Node.js 或 Docker 部署，并按 Compose 文件注释配置。
- **换设备看不到历史**。观看记录和续播数据存于当前站点的浏览器 IndexedDB。清理站点数据、切换浏览器或换域名后，会使用不同的存储空间。

## 开发校验

```bash
npm ci
npm run typecheck
npm test
npm run build
```

验证 Workers 构建可在 Linux 或 WSL 执行 `npm run cf:build`。构建成功后，可用 `npm run cf:preview` 预览；在项目根目录的 `.dev.vars` 中配置测试用的 `PASSWORD`。

## 项目来源与许可证

良家影视由本仓库独立维护，基于 [LibreSpark/LibreTV](https://github.com/LibreSpark/LibreTV) 的 Next.js 版本开发。感谢原作者与社区贡献者。项目继续采用 [GNU AGPL-3.0](LICENSE)，请保留许可和版权声明，并依许可条款提供相应源代码。

本站软件仅聚合并播放用户配置的数据源。请使用有权访问和播放的内容，并遵守当地法律与来源服务条款。
