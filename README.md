# 星落平原 Wiki

「星落平原」Minecraft 服务器的文档站：**Docusaurus 3.10.2** + 左侧边栏 + 右侧目录 + 本地搜索 + 暗色模式，首页用 Tailwind 自定义成板块选择页。

站点分成三个互相独立的板块，各有自己的目录、侧边栏与路由：

| 板块 | 目录 | 路由 | 侧边栏文件 | 内容 |
| --- | --- | --- | --- | --- |
| 游玩文档 | `docs/guide/` | `/guide` | `sidebars.ts` | 介绍、玩家守则、登录方式、进服地址、本服特色 |
| 插件文档 | `docs/plugins/` | `/plugins` | `sidebars.plugins.ts` | SFP-main 与 SFP-login 的玩家手册 / 腐竹手册 |
| 实用文档 | `docs/practical/` | `/practical` | `sidebars.practical.ts` | 0 基础 GitHub 贡献指南 + NeoForge 官方文档中文镜像 |

## 技术栈

| 组件 | 版本 | 说明 |
| --- | --- | --- |
| Docusaurus | 3.10.2 | 站点框架 |
| React | 18.3.1 | 由 preset-classic 固定 |
| Tailwind CSS | 4.3.5 | 自定义页面样式（v4，PostCSS 插件方式接入） |
| @easyops-cn/docusaurus-search-local | 0.55.3 | 本地搜索，构建时生成索引，三个板块共用一个索引 |
| @docusaurus/theme-mermaid | 3.10.2 | 文档内流程图 |
| docusaurus-plugin-image-zoom | 3.0.1 | 图片点击放大 |
| webpack | 5.101.3（overrides 锁定） | 见下方「已知坑」 |

## 常用命令

```bash
npm start        # 开发服务器（默认 3000 端口）
npm run build    # 生产构建，输出到 build/
npm run serve    # 预览 build/ 产物
npm run typecheck
```

## 本地调试

```bash
npm start                      # 开发服务器（默认 3000），改文件自动重编译 + 浏览器刷新
npm start -- --port 3101 --no-open
npm start -- --poll 1000       # 文件监听不生效时（虚拟机 / 网络盘 / WSL）改用轮询
npm run clear && npm start     # 删掉 .docusaurus 缓存重来
```

改动 `docs/**/*.md` 或 `src/**` 后，终端会多一行 `Compiled successfully`（实测 0.5–1 秒），页面自动刷新；刷新不生效就手动 F5。

**构建期报错**（SSG 阶段 React 抛错时，堆栈会被压缩成 `Can't render static file for pathname ...` 这种没用的东西）：

```bash
npm run build -- --dev            # 保留完整 React 错误信息，最容易定位
npm run build -- --no-minify      # 不压缩 JS，堆栈行号可读
npm run build -- --bundle-analyzer  # 打开包体积分析页
```

**断点调试**

- 前端：浏览器 DevTools + React DevTools，开发模式有 source map，可直接断在 `src/pages/index.tsx`。
- Node 侧（`docusaurus.config.ts`、`plugins/`、SSG 渲染）：
  `node --inspect-brk ./node_modules/@docusaurus/core/bin/docusaurus.mjs start --no-open`，再打开 `edge://inspect` 或 `chrome://inspect` attach 上去。
- 类型：`npm run typecheck`。

**两个容易误判的现象**

1. `npm start` 下用 `curl` 抓页面抓不到正文——开发服务器只返回客户端渲染的壳，正文由浏览器 JS 渲染；要看真实 HTML 得 `npm run build` 后看 `build/`。
2. 搜索框在 `npm start` 下提示 *The search index is only available when you run docusaurus build!*，属正常，搜索索引只在构建时生成。

## 部署（宝塔 Git，deploy 分支）

生产站在 `docs.starfallplain.cn`（阿里云杭州，备案在江苏，所以不能上 GitHub Pages / Cloudflare）。走「本地构建 → 推 `deploy` 分支 → 宝塔 Webhook 拉取」这条路，服务器不装 Node、不跑构建。

```bash
bash scripts/publish-deploy.sh   # npm run build + 追加提交到 deploy 分支
```

服务器端只需一条部署脚本：

```bash
git pull   # deploy 每次追加提交，可快进；服务器本地还是旧版单提交历史时先 reset 一次
# git fetch origin deploy && git reset --hard origin/deploy
```

旧版发布脚本是单提交 + force push，与服务器本地历史分叉，`git pull` 会失败；现在改为追加提交，reset 一次之后就能一直用 `git pull`。建站、Webhook、nginx（含 `/.git/` 拒绝访问与缓存策略）的完整步骤见 [deploy/baota-git.md](deploy/baota-git.md)。

> 注意：宝塔一个域名只能挂一个站点，同域名建 Git 站点要先备份并删除旧站，SSL 需要重新配置。

## 目录结构

```text
.
├─ docs/
│  ├─ guide/                    # 游玩文档（/guide）
│  │  ├─ intro.md               # 介绍（slug: /）
│  │  ├─ rules.md               # 玩家游玩守则（必读）
│  │  ├─ play/                  # 登录方式、进服地址
│  │  └─ features/              # 本服特色、玩家决策制度、举报制度
│  ├─ plugins/                  # 插件文档（/plugins）
│  │  ├─ index.md               # 插件总览
│  │  ├─ sfp-main/              # Paper 整合插件：player/ 玩家手册 + admin/ 腐竹手册
│  │  └─ sfp-login/             # Velocity 登录插件：player.md + admin/
│  ├─ practical/                # 实用文档（/practical）
│  │  ├─ github/                # GitHub 贡献指南：注册、网页编辑、Desktop、本地预览、PR
│  │  └─ mirror/                # NeoForge 中文镜像
│  ├─ intro.mdx、tutorial-*/    # 协作者的模板示例，不在任何实例目录里，不参与构建
├─ src/
│  ├─ css/custom.css            # 主题变量 + Tailwind 引入 + 备案栏/滚动动画样式
│  ├─ components/ManualSwitch/  # 文档页「玩家/腐竹」大按钮选择器
│  ├─ theme/Footer/index.tsx    # 包裹默认页脚，追加备案号条
│  └─ pages/                    # index.tsx（板块选择页）/ about.md
├─ static/img/                  # logo.png、favicon.png、beian-emblem.png、anniversary-banner.png
│  └─ gallery/                  # 首页「服务器掠影」的三张实拍图
├─ plugins/postcss-tailwindcss-loader/   # 把 Tailwind 接进 Docusaurus 的 PostCSS 管线
├─ docusaurus.config.ts         # 站点配置（三个 docs 实例）
├─ sidebars.ts                  # 游玩文档侧边栏
├─ sidebars.plugins.ts          # 插件文档侧边栏
├─ sidebars.practical.ts        # 实用文档侧边栏
├─ scripts/publish-deploy.sh     # 构建并追加提交到 deploy 分支
├─ deploy/baota-git.md           # 宝塔 Git 部署步骤与 nginx 片段
└─ package.json
```

## 三个文档实例是怎么配的

Docusaurus 的 preset 只允许一个 `docs` 配置，所以：

- **游玩文档**用 preset 里的 `docs`（默认实例，id 就是 `default`）：

  ```ts
  docs: {path: 'docs/guide', routeBasePath: '/guide', sidebarPath: './sidebars.ts'}
  ```

- **插件文档 / 实用文档**在 `plugins` 里各挂一个 `@docusaurus/plugin-content-docs`，分别用 id `plugins`、`practical`。

三条必须记住的规则：

1. **slug 是相对 `routeBasePath` 的**。目录首页要写成 `slug: /`（得到 `/guide`、`/plugins`、`/practical`），子页写 `slug: /rules`（得到 `/guide/rules`）。写成 `/guide/rules` 会得到 `/guide/guide/rules`。
2. **导航栏的 `docSidebar` 指向非默认实例时要写 `docsPluginId`**，否则 SSG 报 `Can't find any sidebar with id "xxx" in version current`。
3. **侧边栏文件一个实例一份**：同一个文件里塞别的实例的文档 id 会校验失败。

本地搜索插件同样要按实例配置，否则只有 `/guide` 会被索引：

```ts
docsRouteBasePath: ['/guide', '/plugins', '/practical'],
docsDir: ['docs/guide', 'docs/plugins', 'docs/practical'],
```

## 仓库里还有一份协作者搭的脚手架

仓库最初由协作者用 `create-docusaurus` 起了个雏形（提交「基础结构构建」「更改结构」），合并时全部保留，只是不上线：

| 保留的东西 | 位置 | 为什么不上线 |
| --- | --- | --- |
| 示例文档 | `docs/intro.mdx`、`docs/tutorial-basics/`、`docs/tutorial-extras/` | 三个文档实例只扫描 `docs/guide`、`docs/plugins`、`docs/practical`，这些文件不在扫描范围内，自然不会构建 |
| 原始首页 | `src/pages/_scaffold/{index.js,index.module.css,markdown-page.mdx}` | 会和 `src/pages/index.tsx` 抢 `/` 路由；`_` 开头的目录 Docusaurus 不参与构建 |
| 原始配置 | `docusaurus.config.js`、`sidebars.js` | Docusaurus 优先读 `.ts`，这两个不会被加载，留作参考 |
| 博客示例 | `blog/` | 配置里 `blog: false` |
| IDEA 设置 | `.idea/` | 协作者的编辑器配置，原样保留 |

想启用模板文档：把它们移进某个实例目录（比如 `docs/guide/tutorial-basics/`），再在对应的侧边栏文件里加进去。

## 插件文档（docs/plugins → /plugins）

SFP-main 与 SFP-login 的 wiki 都在 `docs/plugins/`：

```text
docs/plugins/
├─ index.md                    # 插件文档总览（/plugins）
├─ sfp-main/                   # Paper 整合插件
│  ├─ index.md                 # 总览、功能地图、两种工作模式
│  ├─ player/                  # 玩家手册：菜单 / 传送 / 清扫与连锁 / 常见问题
│  └─ admin/                   # 腐竹手册：安装 / 配置 / 权限 / 假人 / 处罚 / 数据
└─ sfp-login/                  # Velocity 登录认证插件（HyperZoneLogin fork）
   ├─ index.md                 # 总览、架构、模块表
   ├─ player.md                # 玩家指南：注册登录、邮箱找回、TOTP
   └─ admin/                   # 腐竹手册：安装 / 配置 / 命令 / 排错
```

内容取自两个仓库的源码与配置默认值（克隆在 `.tmp/repos/`，不提交）：SFP-main 的 `features.md`、`玩家说明.md`、`src/main/resources/*.yml`；SFP-login 的各个 `*Config.kt` 与模块 README。改插件版本后记得同步版本号与默认值。

## 实用文档（docs/practical → /practical）

面向两类人：想给仓库补内容、但没碰过 GitHub 的玩家，以及想写 NeoForge 模组的开发者。

```text
docs/practical/
├─ index.md                    # 实用文档总览（/practical）
├─ github/                     # GitHub 贡献指南
│  ├─ index.md                 # 指南总览、三条贡献路线
│  ├─ start.md                 # 5 分钟改第一篇（网页版）
│  ├─ account.md               # 注册、邮箱验证、隐私、2FA
│  ├─ web-edit.md              # 网页编辑完整流程
│  ├─ desktop.md               # GitHub Desktop 本地流程
│  ├─ local.md                 # Node.js 本地预览与构建
│  ├─ markdown.md              # 本仓库的写作约定（front matter / slug / 组件）
│  ├─ pr.md                    # Commit、PR、评审、冲突
│  └─ faq.md                   # 404、Fork 落后、权限 403、大文件等
└─ mirror/                     # NeoForge 中文镜像
   ├─ index.md                 # 镜像总览（/practical/mirror）
   └─ registries.md            # 注册表
```

侧边栏 `sidebars.practical.ts` 分成「GitHub 贡献指南」「镜像文档」两个分类，全部显式列出，不走 autogenerate。

> 外部贡献者只能给 **Public** 仓库提 PR。仓库仍是 Private 时，贡献指南里的 Fork / 网页编辑流程走不通，需要维护者改成公开，或把贡献者加为 Collaborator。

## 首页与页脚

**站点 logo / 图标**：导航栏用 `static/img/logo.png`（服务器像素星星，原图 100×100，放大了 192px 输出），浏览器标签图标用 `static/img/favicon.png`，都在 `docusaurus.config.ts` 的 `favicon` 和 `themeConfig.navbar.logo` 里。logo 在 CSS 里加了 7px 圆角（`.navbar__logo img`）。

**备案号条**：页脚最下面那条「国徽 + 苏ICP备2026054751号-1」不是配置出来的，而是 swizzle 了页脚组件：

```bash
npx docusaurus swizzle @docusaurus/theme-classic Footer --wrap --typescript
```

生成的 `src/theme/Footer/index.tsx` 包住原页脚，在后面追加一个 `.sfp-beian` 条，链接指向 `https://beian.miit.gov.cn/`。国徽是 `static/img/beian-emblem.png`（原图 1024px 缩到 128px）。改文案或备案号改这个文件即可，样式在 `src/css/custom.css` 的 `.sfp-beian` 段。

**服务器掠影（首页滚动图）**：图片在 `static/img/gallery/`，列表写在 `src/pages/index.tsx` 顶部的 `gallery` 数组里（src / alt / caption）。横向无限滚动靠 CSS 实现：`.sfp-marquee-track` 把同一组图渲染两遍，`@keyframes sfp-marquee` 位移 `-50%`；每张图用 `margin-right` 而不是 `gap`，这样两遍之间没有半个间距，循环才看不出接缝。鼠标悬停暂停，`prefers-reduced-motion` 下不滚动，两端用 `mask-image` 渐隐。

换图时保持 16:9（368×207 会裁切），建议长边 ≤ 1600px 并存成 WebP，三张合计几百 KB 即可。右下角有「暂停滚动 / 继续滚动」按钮（`aria-pressed` + `.is-paused`），键盘也能停，满足 WCAG 2.2.2。

## 可访问性与可读性

2026-11 用 playwright-core 驱动本机 Edge，在 1440 / 390 两个宽度、明暗两套主题下逐页量过对比度与点击区域。下面这些是量出来并已修掉的点，改样式时别再退回去：

| 位置 | 之前 | 现在 |
| --- | --- | --- |
| 导航搜索 placeholder / `ctrl K` 提示 | `#bec3c9` 压 `#ebedf0`，1.48:1 | `#475569`（浅色）/ `#cbd5e1`（暗色），≥ 6:1 |
| 键盘焦点环 | 浏览器默认 `auto 1px` 黑框，暗色下看不见 | `:focus-visible` 2px `--ifm-color-primary`，offset 2px |
| 首页三张卡 CTA | 底边 860 / 916 / 939px 不齐 | 卡片 `flex flex-col` + 按钮 `mt-auto`，三卡底边对齐 |
| 滚动图 | 只有 `:hover` 暂停 | 「暂停滚动 / 继续滚动」按钮（`aria-pressed`）+ `.is-paused` 类 |
| 移动端汉堡 / 搜索 | 30×30 / 44×32 | 均 ≥ 44×44（`@media (max-width: 996px)`） |
| 正文行宽 | 823px（约 40 汉字/行） | 47rem ≈ 752px（`.theme-doc-markdown`） |
| 正文字体 | 只有 `system-ui`，中文逐系统变化 | 显式 CJK 栈（PingFang SC / Hiragino Sans GB / Microsoft YaHei / Noto Sans SC） |
| 手册大按钮（暗色） | 说明文字 `#eff6ff` 压 indigo-500，约 3.9:1 | 渐变改 `indigo-600` |
| 首页标题区（暗色） | 渐变收在 slate-900，与页面 slate-950 有接缝 | `dark:to-slate-950`，两端同色 |
| 卡片 / 按钮图标 | 装饰性 svg 会被读屏念出来 | 加 `aria-hidden` + `focusable="false"`（外链图标保留 `aria-label`） |

首页标题下方还有一个搜索框，直接 `GET /search/?q=…`；搜索插件从 `URLSearchParams` 读 `q`（`useSearchQuery.js` 的 `SEARCH_PARAM_QUERY`），所以不需要额外 JS。

## 改内容的地方

- **加游玩文档**：在 `docs/guide/` 下新建 `.md`，然后把 id 加进 `sidebars.ts` 的 `guideSidebar`。
- **加插件文档**：在 `docs/plugins/` 下新建并加进 `sidebars.plugins.ts` 的 `pluginsSidebar`。
- **加实用文档**：贡献指南放 `docs/practical/github/`，加进 `sidebars.practical.ts` 的 `practicalSidebar`；镜像文档放 `docs/practical/mirror/`，目前显式列在侧边栏（新增页面要补 `items`）。
- **改导航/页脚/站点名**：`docusaurus.config.ts` 的 `title`、`tagline`、`url`、`themeConfig.navbar`、`themeConfig.footer`。
- **改服务器地址/种子等事实信息**：`docs/guide/play/join.md`、`docs/guide/features/index.md`；首页只做进服引导，不直接展示地址。
- **改配色**：`src/css/custom.css` 顶部的 `--ifm-color-primary` 系列变量。
- **改首页**：`src/pages/index.tsx`（纯 Tailwind 写法，三个板块入口卡片在顶部 `sections` 数组里，滚动图在 `gallery` 数组里）。
- **换 logo / 图标**：覆盖 `static/img/logo.png`、`static/img/favicon.png` 即可，尺寸与用途见上面「首页与页脚」。

## 文档里的强调样式

正文里的颜色、高亮、提示框走这套约定，加新页面时照抄即可（`docs/guide/rules.md` 是样板）：

| 写法 | 效果 |
| --- | --- |
| `**粗体**` | 关键词强调，对应原腾讯文档里的 bold |
| `*斜体*` | 语气补充（吐槽、旁白） |
| `<mark>**…**</mark>` | 黄色马克笔高亮，标最容易踩的坑 |
| `<strong className="doc-red">…</strong>` | 红色底线（法律声明、永久封禁、必读） |
| `doc-blue` / `doc-amber` / `doc-orange` | 分级配色，守则处罚表的 1–4 级 |
| `:::danger` / `:::warning` / `:::caution` / `:::info` / `:::tip 标题` | 提示框；闭合的 `:::` 前留一个空行 |

四个语义色在浅色/暗色下各有一套取值（`src/css/custom.css` 的 `.doc-red` 段），都过了 4.5:1；不要直接写 `style={{color: ...}}`，暗色下会糊。

提示框标题默认 `text-transform: uppercase`，会把 LittleSkin 变成 LITTLESKIN；`custom.css` 里用 `.theme-admonition [class*='admonitionHeading']` 关掉了（要比主题的 `.admonitionHeading_xxx` 多一层，否则同权重、主题在后，压不住）。

## 已知坑（都已在工程里处理）

1. **webpack 5.112 与 webpackbar 6 冲突**
   新版 webpack 增加了 `compiler.hooks.validate`，webpackbar 继承 `ProgressPlugin` 后会拿自己的选项去过 schema，构建直接报
   `Invalid options object. Progress Plugin ... unknown property 'name'`。
   处理：`package.json` 里 `overrides.webpack = 5.101.3`。

2. **Docusaurus 各包版本必须一致**
   只装 `theme-mermaid` 会通过 peer 依赖拉进 **最新** 的 `theme-classic`/`theme-common`，导致 React Context 分裂，SSG 阶段报
   `Hook useColorMode is called outside the <ColorModeProvider>`。
   处理：所有 `@docusaurus/*` 锁同一版本（当前 3.10.2）。

3. **`future: {v4: true}` 需要 `@docusaurus/faster`**
   3.10 里该开关会切到 Rspack 编译器，本项目没用，所以去掉了。

4. **Tailwind 的 utilities 不能放进 `@layer`**
   Infima 的 `a`/`h1` 等规则在开发模式下是未分层的，放进 layer 的 utilities 永远输给它（首页标题会变小、按钮文字消失）。
   处理：`@import "tailwindcss/utilities.css";` 不加 layer，只把 theme 放进层里。

5. **preset 的 `docs` 不接受数组**
   `preset-classic` 的 `docs` 类型是 `false | DocsPluginOptions`，写成数组直接报 `"value" must be of type object`。
   处理：默认实例放 preset，其余实例用 `@docusaurus/plugin-content-docs` 挂到 `plugins`。

6. **MDX 里 `<...>` 一律当 JSX 解析**
   `<https://github.com/foo/bar/>` 这种自动链接会报 `Unexpected character `/` (U+002F) before local name`；正文里直接写 `<节点>` 会报 `Expected a closing tag for `<节点>``。
   处理：链接写成 `[文本](url)`，尖括号文字放进反引号或写成 `&lt;节点&gt;`。

7. **搜索索引只在 `build` 后可用**
   `npm start` 下点搜索会提示 *The search index is only available when you run docusaurus build*，属正常现象。

8. **`.footer` 上定义的 CSS 变量，页脚外面的元素取不到**
   页脚底色原本写在 `.footer` 里（`--ifm-footer-background-color: #0b1120`），但备案条是页脚的兄弟元素，var() 取不到值 → 背景变透明，浅色主题下白字白底看不见。
   处理：变量同时定义在 `:root`，备案条用 `var(--ifm-footer-background-color)`。

9. **页脚要加内容只能 swizzle**
   `themeConfig.footer` 只支持列与一行 `copyright` 文本，塞不了链接或图片，所以用 `swizzle ... Footer --wrap` 包一层再追加。

10. **搜索插件的 class 名带哈希**
   `ctrl K` 提示的类是 `searchHint_iIMx` 这种每次构建都变的名字，写死类名下次构建就失效。
   处理：CSS 用属性选择器 `[class*='searchHint']`。

11. **无缝滚动不能用 `gap`**
   `gap` 只作用于同一容器内相邻项，两遍拼接处的间距会少一半，动画到 `-50%` 时看得见跳一下。
   处理：每项用 `margin-right`，`.sfp-marquee-track` 不设 `gap`。

12. **提示框闭合的 `:::` 前要有空行**
   列表或表格紧贴 `:::` 时，最后一段会被并进容器，整块样式可能失效。
   处理：闭合行前留一个空行（`docs/guide/rules.md` 都按这个格式写）。
