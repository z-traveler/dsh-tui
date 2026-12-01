# 下游发布与安装

日常开发与合入 `z` 见 [development.md](development.md)。本仓库源码与 Release 均公开，仅通过 GitHub Actions 发布产物，不发 npm（上游发布 workflow 保持禁用）。

## CI 制包（`.github/workflows/downstream-release.yml`）

只能在 `z` 分支手动触发，传入不可变标签 `z-<上游版本>.<序号>`（推送 `z` 本身不触发 CI）。工作流编译一次并复用产物跑全量门禁与下游回归，通过后发布含 `.tgz`、`RELEASE.json`、`SHA256SUMS` 的 Release（仅校验流水线不发布可加 `-f publish=false`）：

```sh
git push origin z "$TAG"
git ls-remote --tags origin "$TAG"
gh workflow run downstream-release.yml --repo z-traveler/dsh-tui --ref z -f tag="$TAG"
gh run watch "$RUN_ID" --repo z-traveler/dsh-tui --exit-status
```

包内保留上游版本号，下游身份以标签和 `RELEASE.json` 为准；CI 失败后修复并递增序号重发。

## 本机安装

1. 按 `$DSH_HOME/README.md` 更新 `packages.lock.json` 与 profile 模板，安装 `web` 和 `dsh-tui` profile。
2. 用同一份 `.tgz` 同步全局 `dsh-tui` 启动器：

```sh
npm install -g --legacy-peer-deps --ignore-scripts "$PACKAGE"
```

不要使用 `/update` 或 `dsh-tui update`（会拉取公开上游包）。
