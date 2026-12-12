# 宝塔 Git 部署（接法 A：deploy 分支只放构建产物）

- 站点：`docs.starfallplain.cn`（阿里云杭州 `120.27.149.247`，大陆备案，nginx）
- 仓库：`https://github.com/Starfallplain/SFP-wiki`
- 思路：本地构建 → 把 `build/` 推成 `deploy` 分支 → 宝塔拉这个分支 → 站点根目录就是产物。**服务器不装 Node、不跑构建**。

```text
main（源码）──npm run build──▶ build/ ──追加提交──▶ deploy 分支
                                                      │
                                      宝塔 git pull（首次需 reset）
                                                      ▼
                                    /www/wwwroot/docs.starfallplain.cn
```

## 1. 本地发布

```bash
bash scripts/publish-deploy.sh
```

脚本做三件事：`npm run build` → 在 `build/` 里按当前产物生成一个新提交（父提交是远端 `deploy`）→ `git push origin deploy`。每次发布都在远端历史后追加，服务器 `git pull` 可以正常快进。

推送需要非交互凭据：本机已配 GitHub SSH key，或 `git config --global credential.helper` 里存了 HTTPS 凭据。想换地址就 `REMOTE=git@github.com:Starfallplain/SFP-wiki.git bash scripts/publish-deploy.sh`。

## 2. 宝塔建站（只做一次）

**先备份旧站**：把现在 `docs.starfallplain.cn` 的站点目录打包到站点外（例如 `/www/backup/`），并导出 SSL 证书。宝塔**一个域名只能挂一个站点**，同域名建 Git 站点前必须先停用/删除旧站点；删站会带走 SSL 配置，之后要重新申请或把证书路径填回去。

然后：**网站 → 添加站点 → Git 创建**

| 项 | 值 |
| --- | --- |
| 域名 | `docs.starfallplain.cn` |
| 网站目录 | `/www/wwwroot/docs.starfallplain.cn`（**必须为空**） |
| 仓库 | `https://github.com/Starfallplain/SFP-wiki.git` |
| 分支 | `deploy` |

首次创建时面板会提示安装 **Webhook 插件**，按提示装。面板会生成一对 SSH Key，把它加到 GitHub 仓库 **Settings → Deploy keys**（只读即可），否则私有化或 SSH 方式拉取会失败。

## 3. 部署脚本

宝塔 **网站 → 站点 → Git 管理 → 仓库 → 部署脚本**：

```bash
# 正常发布：deploy 每次追加提交，直接快进
git pull

# 服务器本地还是旧版「单提交 + force push」历史时，先 reset 一次，
# 之后就能一直用上面的 git pull：
# git fetch origin deploy && git reset --hard origin/deploy
```

旧版发布脚本是单提交 + force push，服务器本地与远端没有共同历史，`git pull` 会报 `Need to specify how to reconcile divergent branches`。2026-12 起发布脚本改为追加提交，只有还没 reset 过的服务器需要手工 reset 一次。

## 4. GitHub Webhook

宝塔 Git 管理页面会给出 Webhook URL，复制到 GitHub 仓库：

**Settings → Webhooks → Add webhook**

- Payload URL：面板给的地址
- Content type：`application/json`
- Which events：Just the `push` event
- SSL verification：面板地址是 https 就保持开启

推完 `deploy` 后到 **Recent Deliveries** 看响应码，200 才算通。

## 5. nginx

宝塔站点默认配置里补这几段（SSL 在面板「SSL」页签开）：

```nginx
root /www/wwwroot/docs.starfallplain.cn;
index index.html;

# 网站根目录里有 .git，禁止访问
location ^~ /.git/ {
    deny all;
}

# Docusaurus 的 /assets/ 文件名带内容哈希，可以长期缓存
location ^~ /assets/ {
    expires 1y;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

# 静态图片、字体文件名不带哈希，缓存短一些，换图才能及时生效
location ~* \.(?:png|jpe?g|webp|gif|svg|ico|woff2?)$ {
    expires 7d;
}

# 入口页不缓存，保证发版立即生效
location = /index.html {
    add_header Cache-Control "no-cache";
}

location / {
    try_files $uri $uri/ =404;
}

error_page 404 /404.html;
```

注意别把 `try_files` 写成 `$uri $uri/ /index.html`：这是静态站，不是 SPA，错误路由应该真的 404，否则不存在页会返回 200。

## 6. 验收

```bash
curl -sI https://docs.starfallplain.cn/ | head -1          # 200
curl -sI https://docs.starfallplain.cn/guide/rules | head -1
curl -s  https://docs.starfallplain.cn/.git/config         # 403 / 404
```

页面上再看三处：顶栏 GitHub 按钮、搜索能出结果（索引是构建产物）、暗色模式正常。

## 7. 回滚

`deploy` 分支现在保留每次发布的提交历史（每条提交都是一份完整构建）。要回滚就在源码里退回上一个提交重新发布，新提交会正常接在历史后面：

```bash
git checkout <上一个提交>
bash scripts/publish-deploy.sh
git checkout main
```

更稳的做法：发版前把当前 `build/` 打个 zip 留在服务器 `/www/backup/`，出事直接解压覆盖。

## 8. 常见问题

**服务器 clone 超时**：大陆机器访问 GitHub 经常卡住。三个备选：Gitee 镜像仓库；SSH 走 443（`ssh.github.com:443`）；或改成 GitHub Actions 构建后 rsync/scp 到服务器，由 GitHub 侧主动连服务器。

**Webhook 一直超时/401**：GitHub 访问不到面板地址（端口没放行、面板没开 https、或地址填错）。先在服务器上 `curl -I <webhook url>` 看是否通，再看 GitHub 的 Recent Deliveries。

**push 卡住等密码**：没配凭据。配 SSH key，或先手动 `git push` 一次让 credential manager 记住。

**页面空白**：`docusaurus.config.ts` 的 `baseUrl` 必须是 `/`（现在就是），且 nginx 的 `root` 指向仓库根而不是 `build/`（接法 A 里仓库根就是产物）。

**改了图不生效**：图片路径没哈希，浏览器缓存 7 天。要么换文件名，要么临时强刷。
