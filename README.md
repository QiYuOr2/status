# status.qiyuor2.me

个人服务与项目状态监控页，用于追踪 **NanaBot**、**Boku** 及 `qiyuor2.me` 相关服务的可用率、响应延迟与自动事故记录。

## 架构概览

由于 Vercel Hobby 计划限制每日仅可触发 1 次 Cron 且无本地持久化存储，本项目采用免费、零外部数据库依赖的分离架构：

1. **定时探测（GitHub Actions）**：`.github/workflows/probe.yml` 每 5 分钟执行一次 `pnpm probe`，将脱敏后的 30 天可用率与事故快照提交至独立的 `data` 分支（`status.json`）。
2. **边缘接口与展示（Vercel）**：
   - 前端使用 **Vue 3 + TypeScript + Tailwind CSS v4 + Vite+ (`vite-plus`)** 构建，字体为 **Geist / Geist Mono**，图标为 **Reicon (`reicon-vue`)**，设计规范见 [`DESIGN.md`](./DESIGN.md)。
   - `api/status.ts` 读取 `data` 分支最新快照并提供边缘缓存；`api/feed.atom.ts` 输出标准 Atom 事故订阅源。

## 监控清单与隐私配置

服务清单位于 [`shared/monitors.config.ts`](./shared/monitors.config.ts)：

- **公开站点**（`qiyuor2.me`、`blog.qiyuor2.me`、`tabi.qiyuor2.me`）直接配置公开 URL。
- **自托管 / 私有服务**（`NanaBot`、`Boku Sync Server`、`Boku Rei Bridge`）仅在代码中声明环境变量名，**不将真实 IP、域名或凭据提交到公开仓库**。

在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中添加以下 Secrets 即可启用对应探测：

| Secret 名称           | 说明                                           | 探测端点                                                                  |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- |
| `NANABOT_SITE_URL`    | NanaBot Web 控制台基础地址（如 `https://...`） | `GET /api/status`（含 `bot` / `channels` / `storage`）、`GET /api/health` |
| `BOKU_SYNC_URL`       | Boku Sync Server 基础地址                      | `GET /status`（含 `database` / `storage` / `auth`）、`GET /healthz`       |
| `BOKU_REI_BRIDGE_URL` | Boku Rei Bridge 基础地址                       | `GET /status`（含 `config` / `storage`）、`GET /health`                   |

未配置的 Secret 对应服务会自动显示为 `无数据`（待配置），不会产生误报。配置完成后可在 GitHub Actions 手动运行一次 **Probe Services** 立即生成快照。

## Vercel 部署

1. 在 Vercel 导入本仓库 `QiYuOr2/status`，默认构建命令 `pnpm build`、输出目录 `dist` 即可零配置部署。
2. 在 Vercel 项目设置中绑定自定义域名 `status.qiyuor2.me`。
3. （可选）如需指向自定义数据源，在 Vercel 环境变量中配置 `STATUS_DATA_URL`。

## 本地开发

```bash
pnpm install
pnpm probe        # 执行一次探测并写入 public/data/status.json
pnpm dev          # 启动本地开发服务器 (vp dev)
pnpm check        # Oxlint + Oxfmt + 类型检查 (vp check)
pnpm type-check   # vue-tsc 类型检查
pnpm test         # 运行单元测试 (vp test run)
pnpm build        # 生产构建 (vp build)
```

## License

[MIT](./LICENSE) © 2026 qiyuor2
