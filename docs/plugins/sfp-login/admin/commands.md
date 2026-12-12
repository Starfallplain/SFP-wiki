---
slug: /sfp-login/admin/commands
title: 命令与权限
sidebar_label: 命令与权限
---

:::warning 仓库已归档
SFP-login 的源码仓库已停止维护并归档为只读，本文档仅作历史存档，不再随插件更新；安装与使用请自行评估风险。
:::

## 管理命令

| 命令 | 作用 | 权限 |
| --- | --- | --- |
| `/sfplogin reload` | 重载配置与内部状态 | `hyperzonelogin.admin` |
| `/sfplogin re` | 让玩家重新走一次认证 | 无（仅玩家本人可用） |
| `/sfplogin uuid` | 打印玩家与档案（profile）信息 | `hyperzonelogin.admin` |
| `/sfplogin password <玩家> <新密码>` | 强制重置玩家密码（按名跨渠道定位） | `hyperzonelogin.admin` |
| `/sfplogin unregister <玩家>` | 取消密码注册：删密码记录、保留档案，下次登录需重新注册 | `hyperzonelogin.admin` |
| `/sfplogin deleteprofile <玩家>` | 删除玩家档案与密码记录（**仅控制台**） | `hyperzonelogin.admin` |

`/sfplogin` 是 Brigadier 子命令树，没权限时子命令直接不可见，不是「提示无权限」。

## 权限节点

| 节点 | 默认 | 用途 |
| --- | --- | --- |
| `hyperzonelogin.admin` | OP | `/sfplogin reload`、`/sfplogin uuid`、`/sfplogin password`、`/sfplogin unregister`、`/sfplogin deleteprofile` |

其余功能（登录、注册、改密码、邮箱、TOTP）**不需要权限节点**，登录前人人可用——这是登录插件的特性，权限插件此时还没法起作用。

## 玩家命令速查

| 命令 | 用法 |
| --- | --- |
| `/register <密码>` | 注册 |
| `/login <密码>` | 登录 |
| `/login <密码> <验证码>` | 带 TOTP 登录 |
| `/login as <ID> <密码>` | 以指定 ID 登录 |
| `/changepassword <旧> <新>` | 改密码 |
| `/logout` | 退出登录 |
| `/unregister <密码>` | 注销 |
| `/email add <邮箱>` | 绑邮箱 |
| `/email change <新邮箱>` | 换绑 |
| `/email show` | 查看绑定 |
| `/email code` | 发验证码 |
| `/email recovery <验证码>` | 验证并进入改密窗口 |
| `/email setpassword <新密码>` | 设新密码 |
| `/totp add` | 开始绑定二步验证 |
| `/totp confirm <码>` | 确认绑定 |
| `/totp remove <码>` | 解绑 |
| `/sfplogin re` | 重新认证 |

:::note
`/unregister <密码>` 是玩家自助注销（需输入密码）；管理员按玩家名取消注册用 `/sfplogin unregister <玩家名>`，删除档案用 `/sfplogin deleteprofile <玩家名>`（仅控制台）。
:::

逐条说明见[玩家指南](/plugins/sfp-login/player)。

## 常用后台操作

| 场景 | 做法 |
| --- | --- |
| 改配置后生效 | `/sfplogin reload`；改数据库、模块 jar、模式切换要重启代理 |
| 查玩家档案 | `/sfplogin uuid <玩家>` |
| 取消玩家注册（保留档案） | `/sfplogin unregister <玩家>` |
| 删除玩家档案 | `/sfplogin deleteprofile <玩家>`（仅控制台） |
| 玩家被锁 | 等 `login.block-seconds`，或临时调小该值后 reload |
| 玩家手机丢了要解 TOTP | 让他用 `/totp remove`（需要动态码）；不行就改库或让 `totp.enabled: false` 后 reload |
| 迁移旧数据 | 装 `hzl-data-merge`，跑迁移，完成后关掉 `modules.dataMerge` |
