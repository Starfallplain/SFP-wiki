---
slug: /sfp-login/admin/config
title: 配置说明
sidebar_label: 配置
---

:::warning 仓库已归档
SFP-login 的源码仓库已停止维护并归档为只读，本文档仅作历史存档，不再随插件更新；安装与使用请自行评估风险。
:::

:::info 本服现状
本服 Velocity 的 `plugins/hyperzonelogin/core.conf` 中已设置 `modules.auth-offline=false`，**离线认证已关闭**；玩家只能使用正版 / LittleSkin / 基岩版登录。
:::

所有配置文件都在代理的 `plugins/sfplogin/` 下。首次启动自动生成，改完执行 `/sfplogin reload`（部分项要重启代理）。

## 文件地图

| 文件 | 谁在用 | 管什么 |
| --- | --- | --- |
| `core.conf` | 主插件 | 数据库、模块开关、等待服模式、文案语言、调试 |
| `backend-server.conf` | `backend` 模式 | 未认证玩家被送去哪个等待服 |
| `vserver-outpre.conf` | `outpre` 模式 | 外部认证服的地址与握手信息 |
| `messages.conf` | 主插件 | 语言选择规则 |
| `messages/*.conf` | 主插件 | 各语言的文案正文 |
| `auth-offline.conf` | 离线模块 | 密码规则、登录保护、邮箱、会话、TOTP |
| `auth-yggd/*.conf` | 正版模块 | 每个认证入口一个文件 |
| `auth-floodgate.conf` | 基岩版模块 | 名字前缀剥离、UUID 透传 |
| `safe.conf` | 安全模块 | 限流、同 IP 上限、用户名校验、失败冷却 |
| `profile-skin.conf` | 皮肤模块 | 皮肤抓取与缓存 |

## core.conf

### database

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `database.type` | `SQLITE` | `SQLITE` / `MYSQL` / `MARIADB` |
| `database.sqlite.path` | `data/hyperzone_login.db` | 相对插件数据目录 |
| `database.mysql.host` | `localhost` | |
| `database.mysql.port` | `3306` | |
| `database.mysql.database-name` | `hyperzone_login` | |
| `database.mysql.username` / `password` | `root` / 空 | |
| `database.table-prefix` | `hz_` | 与别的插件共库时防止撞表 |
| `database.pool.*` | — | 连接池大小与超时 |

`mariadb` 段字段与 `mysql` 相同。

### 其余段

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `modules.authOffline` | `true` | 关掉后离线模块不生效（**本服已设为 `false`，关闭离线认证**） |
| `modules.authYggd` | `true` | 正版模块开关 |
| `modules.authFloodgate` | `true` | 基岩版模块开关 |
| `modules.safe` | `true` | 安全模块开关 |
| `modules.profileSkin` | `true` | 皮肤模块开关 |
| `modules.dataMerge` | `false` | 迁移模块，用完就关 |
| `modules.backendNanolimbo` | `true` | 内置 NanoLimbo 等待服 |
| `vserver.mode` | `outpre` | 等待区模式，见下 |
| `auth.disableRegistration` | `[]` | 列出禁用注册的认证入口 |
| `messages.defaultLocale` | `zh_cn` | 兜底语言 |
| `messages.fallbackLocale` | `en_us` | 缺文案时的回退 |
| `messages.useClientLocale` | `true` | 优先用客户端语言 |
| `remap.prefix` | `HyperZone` | 在线 UUID 重映射前缀 |
| `misc.killChatSession` | `true` | 认证期间清空聊天会话 |
| `debug.*` | — | 分模块调试日志，排错时开 |

:::note 模块开关不等于不用放 jar
`modules.*=false` 只是不启用；对应的 jar 还是会在代理启动时被加载。不想用就两个一起处理：jar 移走 + 开关关掉。
:::

## 等待区配置

### backend-server.conf

```yaml
vServerMode: backend
fallbackAuthServer: lobby
rememberRequestedServerDuringAuth: true
```

| 键 | 说明 |
| --- | --- |
| `vServerMode` | `backend` 或 `outpre` |
| `fallbackAuthServer` | 未认证玩家固定进入的等待服名，必须是 Velocity 里已注册的服 |
| `rememberRequestedServerDuringAuth` | 记住玩家原本要去的服，认证完直接送过去 |

### vserver-outpre.conf

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `authHost` | `127.0.0.1` | 外部认证服直连地址 |
| `authPort` | `30066` | 外部认证服端口 |
| `authLabel` | `outpre-auth` | 逻辑名，只用于日志；不必注册进 Velocity servers |
| `presentedHost` / `presentedPort` | 空 / `-1` | 握手时对后端展示的地址，留空则用 authHost/authPort |
| `presentedPlayerIp` | — | 握手时对后端展示的玩家 IP |
| `rememberRequestedServerDuringAuth` | `true` | 同 backend |

:::tip 用了 ViaVersion 时
需在 `velocity.toml` 的 servers 里加一条 `outpre-auth = "127.0.0.1:30066"`，但**不要**放进 `try` 队列。
:::

## auth-offline.conf

| 段 | 键 | 默认 | 说明 |
| --- | --- | --- | --- |
| 密码 | `password.min-length` / `max-length` | 6 / 64 | 长度限制 |
| 密码 | `password.deny-name` | `true` | 禁止密码包含 ID |
| 登录 | `login.max-attempts` | 5 | 连续错几次锁定 |
| 登录 | `login.block-seconds` | 300 | 锁定时长（秒） |
| 邮箱 | `email.enabled` | `true` | 是否开放 `/email` |
| 邮箱 | `email.delivery-mode` | `LOG` | `LOG` 打到控制台，`SMTP` 真发邮件 |
| 邮箱 | `email.code-length` | 6 | 验证码位数 |
| 邮箱 | `email.code-expire` | 15 | 验证码有效分钟 |
| 邮箱 | `email.recovery-cooldown` | 120 | 两次发码间隔（秒） |
| 邮箱 | `email.max-verify-attempts` | 3 | 单个码允许错几次 |
| 邮箱 | `email.reset-window` | 10 | 验证通过后可改密码的分钟数 |
| 会话 | `session.enabled` | `true` | 短期自动登录 |
| 会话 | `session.expire-minutes` | 30 | 会话有效期 |
| 会话 | `session.bind-ip` | `true` | 会话绑 IP |
| 会话 | `session.issue-on-register` | — | 注册后直接发会话 |
| TOTP | `totp.enabled` | `true` | 是否允许二步验证 |
| 其他 | `pass-offline-uuid` | `true` | 把离线 UUID 透传给档案解析 |

### SMTP 发信

`email.delivery-mode: SMTP` 时要填 `email.smtp.*`：`host`、`port`、`auth`、`username`、`password`、`start-tls`、`ssl`、三个超时、`from-address`、`from-name`，以及邮件模板 `recovery-subject` / `recovery-body`。

正文占位符：`%server%`、`%player%`、`%email%`、`%code%`、`%minutes%`，用 `\n` 换行。

:::warning 先用 LOG 验证流程
`delivery-mode` 保持 `LOG` 时验证码只打到代理控制台，适合先跑通再切 SMTP，免得被邮箱服务商限流。
:::

## auth-yggd/*.conf

目录下**每个 .conf 就是一个认证入口**，首次启动自动生成三个：

| 文件 | 对应 |
| --- | --- |
| `mojang.conf` | Mojang 正版 |
| `littleskin.conf` | LittleSkin |
| `elyby.conf` | Ely.by |

想加自建皮肤站就复制一份改名，改里面的地址与密钥；`example/example.conf` 是带注释的模板。

入口里常用键：`yggdrasil.passYggdrasilUuidToProfileResolve`（默认 `true`）。

:::danger 改错位置会直接报错
报错「请确认你修改的是插件数据目录下的 auth-yggd/*.conf，且不要放在 auth-yggd/example 中」= 文件放错层了。`example` 子目录里的文件**不会**被加载。
:::

## auth-floodgate.conf

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `stripUsernamePrefix` | `true` | 去掉基岩版名字前的 Floodgate 前缀（`username-prefix`，默认 `BE_`）；设为 `false` 则保留前缀，新档案才会生效 |
| `passFloodgateUuidToProfileResolve` | `true` | 透传 Floodgate UUID |

## safe.conf

### 限流与冷却

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `global-rate-limit.max-attempts` / `window-seconds` | 80 / 10 | 全服连接频率 |
| `ip-rate-limit.max-attempts` / `window-seconds` | 8 / 10 | 单 IP 连接频率 |
| `ip-limit.enable` / `max` | `true` / 3 | 同 IP 同时在线数，0 不限 |
| `ip-cooldown.trigger-attempts` | 3 | 窗口内触发几次限流后临时封 IP |
| `ip-cooldown.cooldown-seconds` | 300 | 封多久 |
| `strict-mode.enabled` | `true` | 自动高峰模式 |
| `strict-mode.trigger-attempts` / `window-seconds` | 120 / 15 | 多久内来多少连接进入严格模式 |
| `strict-mode.recover-after` | 90 | 严格模式保持秒数 |
| `strict-mode.global-rate-limit` / `ip-rate-limit` | 30/10 · 4/10 | 严格模式下的更严阈值 |
| `auth-failure.trigger-attempts` | 4 | 同 IP 累计几次认证失败开始冷却 |
| `auth-failure.cooldown-seconds` | 600 | 冷却时长 |

### 用户名校验

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `username.enable` | `true` | 是否校验 |
| `username.min-length` / `max-length` | 3 / 16 | |
| `username.deny-whitespace` | `true` | 禁止首尾空格 |
| `username.pattern` | `^[A-Za-z0-9_]+$ ` | 允许的用户名正则 |

:::danger 中文 ID 要改这里
默认正则只允许字母数字下划线，**中文 ID 会被拦在门外**。要让中文 ID 进来，把 pattern 改成
`^[\p{IsHan}A-Za-z0-9_]+$`
（与 SFP-main 里家名/传送点名允许中文的规则一致）。改完 `/sfplogin reload`。
:::

## 文案与语言

`messages.conf` 决定用哪套文案，正文在 `messages/zh_cn.conf`、`en_us.conf`、`ru_ru.conf`；离线模块另有 `messages/auth-offline/<locale>.conf`。

想加语言就复制一份改名（如 `ja_jp.conf`），再在 `messages.conf` 里让客户端语言对上。缺键会回退到 `fallbackLocale`。
