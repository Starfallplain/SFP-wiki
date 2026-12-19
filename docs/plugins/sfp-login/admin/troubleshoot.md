---
slug: /sfp-login/admin/troubleshoot
title: 排错
sidebar_label: 排错
---

:::warning 仓库已归档
SFP-login 的源码仓库已停止维护并归档为只读，本文档仅作历史存档，不再随插件更新；安装与使用请自行评估风险。
:::

## 先看这三处

1. 代理控制台启动日志：主插件与各模块是否加载、运行库是否下载成功；
2. `plugins/sfplogin/` 下的配置文件是否都生成了；
3. `/sfplogin uuid <玩家>` 能否查到档案。

## 症状对照表

| 症状 | 多半是 | 处理 |
| --- | --- | --- |
| 玩家一直卡在等待区 | 未认证；或 `fallbackAuthServer` 指向的服不在线 | 看聊天栏提示；确认等待服已注册并在线 |
| 连上就被踢「连接数过多」 | `safe.conf` 的 `ip-limit.max`（默认 3） | 调大 `ip-limit.max` 或设 0，reload |
| 中文 ID 进不来 | `username.pattern` 默认只允许 ASCII | 改成 `^[\p{IsHan}A-Za-z0-9_]+$`，reload |
| 登录成功但进不了目标服 | `try` 顺序 / 目标服名对不上；outpre 模式地址错 | 查 `velocity.toml` 与 `vserver-outpre.conf` |
| 日志刷「下载失败」 | 无外网，运行库拉不下来 | 预置 `plugins/sfplogin/libs/` |
| 模块没加载 | 缺主插件 jar，或版本不匹配 | 模块对主插件是硬依赖，缺一不可 |
| 改配置没反应 | 没 reload / 该项要重启 | 先 `/sfplogin reload`，不行就重启代理 |
| 报「请确认你修改的是插件数据目录下的 auth-yggd/*.conf，且不要放在 auth-yggd/example 中」 | 正版入口文件放错层 | 把 .conf 移到 `auth-yggd/` 根下，别留在 `example` 子目录 |
| 收不到找回邮件 | `delivery-mode` 还是 `LOG`；或 SMTP 账号密码错 | 先看控制台有没有验证码；再查 SMTP |
| 数据库连不上 | MySQL 地址/账号错，或驱动没下载 | 看启动日志的 JDBC 报错；确认 libs 里有对应驱动 |
| 多代理数据不一致 | 各代理各用各的 SQLite | 全改成同一个 MySQL / MariaDB 库 |

## 分场景排查

### 玩家卡在「正在登录」

```text
玩家连上 → Velocity 接受 → 主插件接管 → 送去等待服 → 等 /login
```

任何一步断了都停在等待区：先确认等待服在线，再确认认证模块 jar 在，最后看 `debug` 段是否报错。

### 运行库缓存

`plugins/sfplogin/libs/` 里应有 Configurate、Exposed、HikariCP、JDBC 驱动、Kotlin 运行库等。目录空或半空 = 首次下载中断，删掉目录重启让它重下，或从别的机器拷一份。

### 数据库

| 现象 | 检查 |
| --- | --- |
| 启动即报 SQLException | `database.type` 与实际驱动是否对应；host/port/库名/账号 |
| 表不存在 | 首次启动会自动建表；建表失败通常是账号没 CREATE 权限 |
| 与别的插件撞表 | 改 `database.table-prefix` |

### 模式切换

`backend` ↔ `outpre` 属于结构变更，**必须重启代理**，reload 不生效。切完确认对应的 conf 有内容，另一个模式的文件里的值不会被读取。

## 日志与调试

`core.conf` 的 `debug` 段可以按模块单独开日志，排完记得关——它会明显增加日志量。

:::tip 求助时带上这些
1. 代理完整启动日志（从加载插件到监听端口）；
2. `core.conf`（密码打码）与出问题那个模块的 conf；
3. `/sfplogin uuid <玩家>` 的输出；
4. 玩家的客户端版本与登录方式（正版 / LittleSkin / 基岩版）。
:::
