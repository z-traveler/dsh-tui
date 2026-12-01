# 下游开发流程

通用规范见工作区 `../AGENTS.md`，功能清单与上游接入点见 [README.md](README.md)，发布与安装见 [release.md](release.md)。

## 分支与提交

- `main` 纯镜像上游，`z` 为稳定分支（在上游标签之上保持线性功能提交，每功能一个提交，conventional 前缀）。主工作目录 `dsh-tui/` 固定停在 `z`，开发在 `.worktree/dsh-tui/<功能>/` 的 `feature/<功能>` 分支进行。
- 修改已有未发布功能时，用 `git commit --fixup` + `rebase --autosquash` 并回对应提交；新功能整理为单个提交并 fast-forward 合入 `z`（改写历史推送用 `--force-with-lease`）。
- 若 `z` 顶端已打发布标签，后续改动直接追加新提交，留待下次上游 rebase 时再并回各自功能提交。交付后清理 worktree 与已合入分支。

## 实现与文档

- 业务插件所需的通用 TUI 能力（卡片、补全、浮窗、会话接口、外部集成）以通用接口实现，具体业务逻辑留在业务插件。
- 新逻辑放独立模块，上游文件只加调用点与声明；外观与布局默认保持上游行为，卡片改动需同时适配 `legacy` 和 `pi-like`。
- 读取未在 `inject` 中声明的可选 Cordis 服务必须用 `ctx.get('<服务>')` 探测（直接读 `ctx.<服务>` 在服务已注册时会抛错），测试需覆盖该场景。
- 代码与注释中不提及 Pi；下游文档（中文）只写在 `docs/downstream/`、`docs/adr/` 和 `GLOSSARY.md`，不改上游 README 与手册。`.scratch/` 为不入库的本地工作区。

## 验证与跟进上游

- **定向验证**：日常只跑受影响的 `scripts/downstream/verify-*` 与必要编译；改动 `channel/`、`dsh-adapter/` 等共享路径时加跑对应 CI 分组（`node scripts/run-ci-group.mjs <组> --shard <n>/<总数>`）。
- **视觉与真实环境**：终端可见改动用 `scripts/downstream/*-demo.tsx` 核对（`pi-like`、inline/fullscreen、窄屏）；本地真实环境临时挂载用 `node scripts/downstream/run-local-dst.mjs`（退出自动还原）。
- **上游同步**：
  1. 用 `git fetch upstream --tags` 拉取上游标签（因启用了 `fetch.prune`，勿对 `origin` 显式拉取标签 refspec 以免误删本地 `v*` 标签）。
  2. 在候选 worktree 上 `git rebase --onto <上游稳定标签> <当前基线标签>`，用 `git range-diff` 核对并删除已被上游实现的补丁。
  3. 编译并通过 `scripts/downstream/verify-*` 及冲突相关上游回归后，推进 `z` 并 fast-forward `main`。
- 初次检出：`git submodule update --init --recursive && pnpm install --frozen-lockfile --ignore-scripts && pnpm compile`。
