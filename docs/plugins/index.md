---
slug: /
title: 插件文档
sidebar_label: 插件文档总览
---

import ManualSwitch, {icons} from '@site/src/components/ManualSwitch';

服务器自研与自用的插件文档都收在这里。每个插件分成两份：**玩家手册**讲怎么玩，**腐竹手册**讲怎么装、怎么配、怎么排错。

## 选择插件

<ManualSwitch
  items={[
    {
      title: 'SFP-main',
      desc: '星落平原整合插件：主菜单、传送、自动扫地、垃圾桶、连锁挖矿、假人、Tab/计分板、处罚系统。',
      to: '/plugins/sfp-main',
      icon: icons.plugin,
      primary: true,
    },
    {
      title: 'SFP-login',
      desc: '登录认证框架（HyperZoneLogin fork，仓库已归档）：本服已关闭离线认证，仅使用正版 / LittleSkin / Floodgate 基岩版登录。',
      to: '/plugins/sfp-login',
      icon: icons.login,
    },
  ]}
/>

## 两份手册怎么选

:::tip 玩家看这里
只想快速了解**服务器上有哪些玩家能用的插件、命令怎么输** —— 看[游玩文档 · 服务器插件指南](/guide/play/plugins)。
想知道菜单怎么开、家怎么设、被扫地清掉的物品去哪找 —— 看 [SFP-main 玩家手册](/plugins/sfp-main/player)。
进服登录、改密码、忘记密码 —— 看 [SFP-login 玩家指南](/plugins/sfp-login/player)。
:::

:::info 腐竹看这里
装插件、改配置、发权限、备份数据、查报错 —— 看各插件的**腐竹手册**。
SFP-main 的假人系统与处罚系统只在腐竹手册里讲，因为它们默认只有 OP 能用。
:::

## 相关仓库

- SFP-main：[github.com/cloudiyn/SFP-main](https://github.com/cloudiyn/SFP-main)（AGPL-3.0）
- SFP-login：[github.com/Starfallplain/SFP-login](https://github.com/Starfallplain/SFP-login)（上游为 HyperZoneLogin，AGPL-3.0；仓库已归档）
