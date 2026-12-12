#!/usr/bin/env bash
#
# 构建站点，并把 build/ 作为一次新提交追加到 deploy 分支。
# 宝塔「网站 → Git 创建」拉取这个分支，站点根目录就是构建产物，服务器上不需要 Node。
#
# 和旧版「单提交 + force push」的区别：现在每次发布都是在远端 deploy 历史后追加提交，
# 服务器上的 `git pull` 可以直接快进，不会再因为历史分叉而失败。
#
# 用法：
#   bash scripts/publish-deploy.sh
#   REMOTE=git@github.com:Starfallplain/SFP-wiki.git bash scripts/publish-deploy.sh
#
# 前提：本机能非交互推送（已配 SSH key，或 git credential manager 已登录 GitHub）。
set -euo pipefail

cd "$(dirname "$0")/.."

REMOTE="${REMOTE:-$(git remote get-url origin)}"
BRANCH="${BRANCH:-deploy}"

if [ "${SKIP_BUILD:-0}" = "1" ]; then
  echo "==> 跳过构建（已由 CI 的上游 job 完成）"
else
  echo "==> 构建（npm run build）"
  npm run build
fi

echo "==> 生成 $BRANCH 提交（接在远端历史之后）"
# 复用 build/.git（如果上次发布留下过），但每次都按当前 build/ 重建索引。
git -C build init -q
git -C build add -A
TREE="$(git -C build write-tree)"

MSG="deploy $(date '+%Y-%m-%d %H:%M:%S')"
if git -C build fetch -q "$REMOTE" "$BRANCH" 2>/dev/null; then
  PARENT="$(git -C build rev-parse FETCH_HEAD)"
  echo "    上一个提交：$(git -C build log -1 --format='%h %s' FETCH_HEAD)"
  COMMIT="$(printf '%s\n' "$MSG" | git -C build -c user.name=deploy -c user.email=deploy@local \
    commit-tree "$TREE" -p "$PARENT")"
else
  echo "    远端没有 $BRANCH，创建首个提交"
  COMMIT="$(printf '%s\n' "$MSG" | git -C build -c user.name=deploy -c user.email=deploy@local \
    commit-tree "$TREE")"
fi
git -C build update-ref "refs/heads/$BRANCH" "$COMMIT"

echo "==> 推送到 $REMOTE（$BRANCH）"
git -C build push "$REMOTE" "$BRANCH"

echo
echo "完成。宝塔部署脚本可以继续用 git pull；如果服务器本地历史仍是旧版单提交，"
echo "先在站点目录执行一次 git fetch origin $BRANCH && git reset --hard origin/$BRANCH。"
