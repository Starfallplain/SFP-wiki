---
slug: /sfp-login/admin/install
title: 安装与部署
sidebar_label: 安装
---

:::warning 仓库已归档
SFP-login 的源码仓库已停止维护并归档为只读，本文档仅作历史存档，不再随插件更新；安装与使用请自行评估风险。
:::

SFP-login 装在 **Velocity 代理**上，不装在后端 Paper 服务器。

## 前置条件

| 项目 | 要求 |
| --- | --- |
| Velocity | 4.1（源码依赖 `velocity-api 4.1.0-SNAPSHOT`） |
| Java | 25（Gradle `jvmToolchain(25)`） |
| 后端 | 任意 Paper / Purpur 服务器群 |
| 数据库 | SQLite 够单机用；**多代理或群组服必须 MySQL / MariaDB 共享一份** |
| 可选 | LimboAPI（等待服）、Floodgate（基岩版） |

## 装哪些 jar

主插件和模块是**各自独立的 Velocity 插件**，全部丢进代理的 `plugins/`：

| 文件 | 必需 | 说明 |
| --- | --- | --- |
| `SFP-login-*.jar` | ✅ | 主插件，插件 id `sfplogin` |
| `HZL-auth-offline-*.jar` | 用离线账号就装 | 本地注册登录 |
| `HZL-auth-yggd-*.jar` | 用正版就装 | Yggdrasil 验证 |
| `HZL-auth-floodgate-*.jar` | 有基岩版就装 | 需要 Floodgate |
| `HZL-safe-*.jar` | 建议装 | 连接限流与用户名校验 |
| `HZL-profile-skin-*.jar` | 按需 | 皮肤处理 |
| `HZL-data-merge-*.jar` | 迁移时临时装 | 导入旧数据 |

模块的 `velocity-plugin.json` 里对主插件是**硬依赖**（`"id":"sfplogin","optional":false`），少放主插件模块不会加载。

## 运行库缓存

主插件是普通 jar（不打 fat jar），首次启动会联网下载依赖到：

```
plugins/sfplogin/libs/
```

包括 Configurate、Exposed、JDBC 驱动、HikariCP、Kotlin stdlib / reflect / coroutines 等。模块复用同一个目录，不会重复下载。

:::warning 内网 / 无外网服务器
先把能上网的机器上生成的 `plugins/sfplogin/libs/` 整个目录拷过去，再启动。否则日志里会出现下载失败，模块加载不出来。
:::

## 数据库

默认 SQLite，零配置：

```yaml
# core.conf
database:
  type: SQLITE
  sqlite:
    path: data/hyperzone_login.db
  table-prefix: hz_
```

群组服改成 MySQL / MariaDB，多代理指向同一库：

```yaml
database:
  type: MYSQL
  mysql:
    host: 127.0.0.1
    port: 3306
    database-name: hyperzone_login
    username: root
    password: 改成你的密码
  table-prefix: hz_
```

## 选工作模式

| 模式 | 配置文件 | 未认证玩家去哪 | 适用 |
| --- | --- | --- | --- |
| `backend` | `backend-server.conf` | 被固定送进配置的等待服（`fallbackAuthServer`） | 有独立 Limbo / 大厅，最常见 |
| `outpre` | `vserver-outpre.conf` | 送去外部认证服（`authHost:authPort`），认证完再回来 | 认证服不在 Velocity 里注册，单独一台 |

`backend` 模式要求等待服在 Velocity 里正常注册；`outpre` 模式的认证服**不需要**出现在 Velocity 的 `velocity.toml` 里，玩家认证完成后按 `forced-hosts` 与 `try` 顺序回落到目标服。

## 首次启动检查

1. 看代理日志有没有主插件加载成功与运行库下载记录；
2. 确认 `plugins/sfplogin/` 下生成了 `core.conf`、`backend-server.conf` 或 `vserver-outpre.conf`、`messages.conf`；
3. 确认装了认证模块后，对应配置文件也生成了（如 `auth-offline.conf`）；
4. 用测试号连一次，走完注册 → 登录 → 进正式服。

## 从源码构建

需要 JDK 25：

```bash
./gradlew build            # Windows 用 gradlew.bat build
```

产物在 `build/libs/` 与各模块目录下，主插件、`hzl-*` 模块各一个 jar。想本地起一个测试代理：

```bash
./gradlew :vc-runtest:runVelocity
```

:::note 版本号
仓库里 `versionPatch=1`、`releaseChannel=SNAPSHOT`，本地构建出来的版本会带 SNAPSHOT 后缀，属正常。
:::
