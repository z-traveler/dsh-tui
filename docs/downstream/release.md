# 下游发布与安装

日常开发与合入 `z` 见 [development.md](development.md)。本仓库源码与 Release 均公开，仅通过 GitHub Actions 发布产物，不发 npm（上游发布 workflow 保持禁用）。

## 自动滚动发布（`.github/workflows/downstream-release.yml`）

推送到 `z`（或手动 `workflow_dispatch`）自动执行：
1. 递归检出子模块并安装依赖（缓存 `vendor/dsh-std` 与 `mathjax` 构建）。
2. 运行 `pnpm compile` 与 `pnpm verify:package`。
3. 用 `node scripts/with-publish-manifest.mjs npm pack --ignore-scripts` 打包，并上传 `deepseek-harness-tui-dsh-tui-*.tgz` 到滚动 Release `z-latest`（`--clobber` 并清理旧名资产）。

## 本机安装与更新

统一运行 `node ~/.dsh/scripts/update-plugins.mjs` 同步最新 `dsh-tui` 与全部插件（`dsh-tui` / `dst` 直接指向 profile 内产物，无需额外全局安装，详见 `$DSH_HOME/README.md`）。不要使用 `/update` 或 `dsh-tui update`（会拉取公开上游包）。
