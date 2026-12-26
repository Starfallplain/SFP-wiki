import React from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useGlobalData from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import UpdateLogCard from '../components/UpdateLog';

type Section = {
  title: string;
  desc: string;
  to: string;
  cta: string;
  icon: string;
  accent: string;
  links: {label: string; to: string}[];
};

type BoardItem = {
  title: string;
  url?: string;
  assignees: string[];
  priority?: string | null;
  type?: string | null;
};

type BoardGroup = {name: string; color?: string | null; items: BoardItem[]};

type BoardData = {ok: boolean; fetchedAt: string; groups: BoardGroup[]};

const BOARD_CACHE_KEY = 'sfp-taskboard-cache';
const BOARD_PREVIEW_COUNT = 5;

function formatBoardTime(iso?: string) {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Date(date.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16)
    .replace('T', ' ');
}

const BOARD_THEMES: Record<string, {bar: string; dot: string; count: string}> = {
  ORANGE: {
    bar: 'bg-orange-400',
    dot: 'bg-orange-500',
    count: 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  },
  GREEN: {
    bar: 'bg-green-400',
    dot: 'bg-green-500',
    count: 'bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300',
  },
  YELLOW: {
    bar: 'bg-amber-400',
    dot: 'bg-amber-500',
    count: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  PINK: {
    bar: 'bg-pink-400',
    dot: 'bg-pink-500',
    count: 'bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300',
  },
  PURPLE: {
    bar: 'bg-purple-400',
    dot: 'bg-purple-500',
    count: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300',
  },
  BLUE: {
    bar: 'bg-blue-400',
    dot: 'bg-blue-500',
    count: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  },
  RED: {
    bar: 'bg-red-400',
    dot: 'bg-red-500',
    count: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  },
  GRAY: {
    bar: 'bg-slate-400',
    dot: 'bg-slate-500',
    count: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
};

function boardTheme(color?: string | null) {
  return (color && BOARD_THEMES[color]) || BOARD_THEMES.GRAY;
}

function IssueTypeBadge({type}: {type?: string | null}) {
  if (!type) {
    return null;
  }
  const isBug = /bug/i.test(type);
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
        isBug
          ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
      }`}>
      {type}
    </span>
  );
}

function withBoardMeta(
  data: BoardData | undefined,
  types: Map<string, string>,
  colors: Map<string, string>,
) {
  if (!data) {
    return data;
  }
  return {
    ...data,
    groups: data.groups.map((group) => ({
      ...group,
      color: group.color ?? colors.get(group.name) ?? null,
      items: group.items.map((item) => ({
        ...item,
        type: item.type ?? (item.url ? types.get(item.url) : null) ?? null,
      })),
    })),
  };
}

function BoardGroupCard({group}: {group: BoardGroup}) {
  const [expanded, setExpanded] = React.useState(false);
  const listId = React.useId();
  const theme = boardTheme(group.color);
  const hiddenCount = Math.max(0, group.items.length - BOARD_PREVIEW_COUNT);
  const visibleItems =
    hiddenCount > 0 && !expanded
      ? group.items.slice(0, BOARD_PREVIEW_COUNT)
      : group.items;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50">
      <div className={`h-1 ${theme.bar}`} />
      <div className="p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
          <span className={`h-2 w-2 shrink-0 rounded-full ${theme.dot}`} />
          {group.name}
          <span className={`rounded-full px-2 py-0.5 text-xs ${theme.count}`}>
            {group.items.length}
          </span>
        </h3>
        <ul
          id={listId}
          className="mt-3 grid gap-x-6 gap-y-3"
          style={{gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))'}}>
          {visibleItems.map((item) => (
            <li key={item.title} className="text-sm leading-snug">
              <div className="flex flex-wrap items-center gap-2">
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-700! hover:no-underline! dark:text-blue-400!">
                    {item.title}
                  </a>
                ) : (
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {item.title}
                  </span>
                )}
                <IssueTypeBadge type={item.type} />
              </div>
              {(item.assignees.length > 0 || item.priority) && (
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.assignees.length > 0 && <span>负责人：{item.assignees.join('、')}</span>}
                  {item.priority && <span>优先级：{item.priority}</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls={listId}
            className="mt-4 inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400">
            {expanded ? '收起' : `展开剩余 ${hiddenCount} 项`}
            <svg
              aria-hidden
              focusable="false"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function ProjectBoard() {
  const pluginData = useGlobalData()['sfp-project-board'] as
    | Record<string, BoardData>
    | undefined;
  const fallback = pluginData?.default;
  const fallbackTypes = React.useMemo(() => {
    const types = new Map<string, string>();
    (fallback?.groups ?? []).forEach((group) => {
      group.items.forEach((item) => {
        if (item.url && item.type) {
          types.set(item.url, item.type);
        }
      });
    });
    return types;
  }, [fallback]);
  const fallbackColors = React.useMemo(() => {
    const colors = new Map<string, string>();
    (fallback?.groups ?? []).forEach((group) => {
      if (group.color) {
        colors.set(group.name, group.color);
      }
    });
    return colors;
  }, [fallback]);
  const [data, setData] = React.useState<BoardData | undefined>(fallback);

  React.useEffect(() => {
    let active = true;
    const readCache = () => {
      try {
        const cached = window.localStorage.getItem(BOARD_CACHE_KEY);
        if (!cached) {
          return;
        }
        const parsed = JSON.parse(cached) as BoardData;
        if (active && parsed && Array.isArray(parsed.groups)) {
          setData(withBoardMeta(parsed, fallbackTypes, fallbackColors));
        }
      } catch {
        // 缓存损坏就忽略，继续用构建时的快照
      }
    };
    const load = async () => {
      try {
        const response = await fetch('/taskboard.json', {cache: 'no-store'});
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const fresh = (await response.json()) as BoardData;
        if (!fresh || !Array.isArray(fresh.groups)) {
          throw new Error('bad taskboard data');
        }
        const merged = withBoardMeta(fresh, fallbackTypes, fallbackColors) as BoardData;
        if (active) {
          setData(merged);
          try {
            window.localStorage.setItem(BOARD_CACHE_KEY, JSON.stringify(merged));
          } catch {
            // 浏览器禁用本地存储时，只影响缓存，不影响显示
          }
        }
      } catch {
        // 读取失败时用上次成功的缓存；更早之前还有构建时快照兜底
        readCache();
      }
    };
    readCache();
    void load();
    const timer = window.setInterval(load, 5 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const groups = data?.groups ?? [];
  const hasItems = groups.some((group) => group.items.length > 0);

  return (
    <section className="mx-auto max-w-6xl px-6 pb-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              腐竹正在做什么
            </h2>
            {data?.fetchedAt && (
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                数据更新于 {formatBoardTime(data.fetchedAt)}（北京时间）
              </p>
            )}
          </div>
          <a
            href="https://planboard.starfallplain.cn/"
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700! transition hover:border-blue-400 hover:bg-blue-100 hover:no-underline! dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300!"
            target="_blank"
            rel="noopener noreferrer">
            查看完整任务板
            <span aria-hidden>↗</span>
          </a>
        </div>

        {hasItems ? (
          <div
            className="mt-6 grid gap-4"
            style={{gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))'}}>
            {groups.map((group) => (
              <BoardGroupCard key={group.name} group={group} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            任务板暂时没有可显示的事项，点「查看完整任务板」看最新进度。
          </div>
        )}
      </div>
    </section>
  );
}

const sections: Section[] = [
  {
    title: '游玩文档',
    desc: '进服前必读：玩家守则、登录方式、进服地址，以及本服的世界种子、玩家决策与举报制度。',
    to: '/guide',
    cta: '开始阅读',
    icon: 'M4 5h16v14H4zM4 9h16M9 9v10',
    accent: 'from-blue-500 to-cyan-500',
    links: [
      {label: '玩家游玩守则', to: '/guide/rules'},
      {label: '登录方式', to: '/guide/play/login'},
      {label: '进服地址', to: '/guide/play/join'},
      {label: '本服特色', to: '/guide/features'},
    ],
  },
  {
    title: '插件文档',
    desc: '服里两个自研插件的完整说明：SFP-main 的菜单、传送、假人系统，SFP-login 的登录认证与部署。',
    to: '/plugins',
    cta: '查看插件文档',
    icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    accent: 'from-indigo-500 to-purple-500',
    links: [
      {label: 'SFP-main 玩家手册', to: '/plugins/sfp-main/player'},
      {label: 'SFP-main 腐竹手册', to: '/plugins/sfp-main/admin'},
      {label: 'SFP-login 玩家指南', to: '/plugins/sfp-login/player'},
      {label: 'SFP-login 腐竹手册', to: '/plugins/sfp-login/admin/install'},
    ],
  },
  {
    title: '实用文档',
    desc: '0 基础也能给仓库贡献内容：从网页改一处错别字，到本地预览、提交 PR；外加 NeoForge 中文镜像。',
    to: '/practical',
    cta: '进入实用文档',
    icon: 'M4 6h7v13H4zM13 6h7v13h-7zM4 3h16',
    accent: 'from-emerald-500 to-teal-500',
    links: [
      {label: 'GitHub 贡献指南', to: '/practical/github'},
      {label: 'NeoForge 中文文档', to: '/practical/mirror'},
      {label: '注册表（Registries）', to: '/practical/mirror/registries'},
    ],
  },
];

/** 首页「服务器掠影」：横向无限滚动的实拍图 */
const gallery = [
  {src: '/img/gallery/anniversary-front.webp', alt: '星落平原一周年合影（正面）', caption: '一周年合影 · 正面'},
  {src: '/img/gallery/anniversary-side.webp', alt: '星落平原一周年合影（侧面）', caption: '一周年合影 · 侧面'},
  {src: '/img/gallery/group.webp', alt: '玩家在主城台阶前的合影', caption: '玩家合影'},
];

export default function Home(): React.ReactElement {
  const {siteConfig} = useDocusaurusContext();
  const baseUrl = useBaseUrl('/');
  const [paused, setPaused] = React.useState(false);

  return (
    <Layout title="首页" description={siteConfig.tagline}>
      <div className="bg-white dark:bg-slate-950">
        <section className="relative overflow-hidden bg-linear-to-b from-slate-50 via-white to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[52rem] -translate-x-1/2 rounded-full bg-blue-400/20 blur-3xl dark:bg-blue-500/10"
          />
          <div className="relative mx-auto max-w-5xl px-6 py-20 text-center sm:py-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/70 px-4 py-1.5 text-xs font-medium text-blue-700 shadow-sm dark:border-blue-900 dark:bg-slate-900/70 dark:text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              Wiki 已上线
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl dark:text-white">
              {siteConfig.title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              友好、公平、有活力的 MC 生存冒险社区。下面是三个独立的文档板块，按你需要的那一个进去看。
            </p>
            <form
              role="search"
              action={useBaseUrl('/search/')}
              method="get"
              className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-sm transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900">
              <svg
                aria-hidden
                focusable="false"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="ml-3 h-5 w-5 shrink-0 text-slate-400">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                name="q"
                aria-label="搜索文档"
                placeholder="搜索：假人、传送、登录……"
                className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 text-base text-slate-900 outline-none placeholder:text-slate-500 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">
                搜索
              </button>
            </form>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pt-6 pb-10">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7 sm:p-8 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  必读 · 进服前
                </span>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  两分钟进服
                </h2>
                <p className="mt-3 text-slate-600 dark:text-slate-300">
                  服务器地址不放在首页，先把下面三件事做完。尤其是第一条 ——
                  <Link to="/guide/rules" className="font-semibold text-red-600! hover:no-underline! dark:text-red-400!">
                    读完守则再进服
                  </Link>
                  ，大多数处罚都是没读守则踩出来的。
                </p>
                <ol className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-400">
                  <li className="flex gap-3">
                    <span className="mt-0.5 text-red-600 dark:text-red-400">①</span>
                    <span>
                      读完
                      <Link to="/guide/rules" className="font-medium text-blue-600! hover:no-underline! dark:text-blue-400!">
                        玩家游玩守则
                      </Link>
                      ：辱骂刷屏、开挂偷家、资源垄断都在里面
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-0.5 text-red-600 dark:text-red-400">②</span>
                    <span>
                      选一种
                      <Link to="/guide/play/login" className="font-medium text-blue-600! hover:no-underline! dark:text-blue-400!">
                        登录方式
                      </Link>
                      （离线 / 正版 / LittleSkin），第一次进服设置二次密码
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-0.5 text-red-600 dark:text-red-400">③</span>
                    <span>
                      到
                      <Link to="/guide/play/join" className="font-medium text-blue-600! hover:no-underline! dark:text-blue-400!">
                        进服地址
                      </Link>
                      页拿地址，主线路卡顿就换备用线路
                    </span>
                  </li>
                </ol>
                <div className="mt-8">
                  <Link
                    to="/guide/rules"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white! shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:no-underline!">
                    先读玩家游玩守则
                    <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            </div>
            <UpdateLogCard />
          </div>
        </section>

        <ProjectBoard />

        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="grid gap-6 lg:grid-cols-3">
            {sections.map((s) => (
              <div
                key={s.title}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div
                  className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br ${s.accent} text-white shadow-md`}>
                  <svg
                    aria-hidden
                    focusable="false"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6">
                    <path d={s.icon} />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{s.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>
                <ul className="mt-5 mb-6 space-y-2 text-sm">
                  {s.links.map((l) => (
                    <li key={l.to}>
                      <Link
                        to={l.to}
                        className="text-slate-700! hover:text-blue-600! hover:no-underline! dark:text-slate-300! dark:hover:text-blue-400!">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  to={s.to}
                  className="mt-auto inline-flex items-center gap-2 self-start rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white! shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:no-underline!">
                  {s.cta}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <img
              src={baseUrl + 'img/anniversary-banner.png'}
              alt="星落平原服务器一周年"
              className="mx-auto h-24 w-auto sm:h-32"
            />
            <p className="mt-4 text-slate-600 dark:text-slate-300">
              一周年合影、一起盖过的建筑 —— 都是服务器里真实的画面。
            </p>
          </div>
          <div className="sfp-marquee mt-10 overflow-hidden">
            <div className={`sfp-marquee-track${paused ? ' is-paused' : ''}`}>
              {[...gallery, ...gallery].map((g, i) => (
                <figure key={g.src + i} className="mr-6 w-[368px] shrink-0">
                  <img
                    src={baseUrl + g.src.slice(1)}
                    alt={g.alt}
                    loading="lazy"
                    className="h-[207px] w-full rounded-xl object-cover shadow-lg shadow-slate-900/10 ring-1 ring-black/5"
                  />
                  <figcaption className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                    {g.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              aria-pressed={paused}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400">
              <svg
                aria-hidden
                focusable="false"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4">
                {paused ? (
                  <path d="M8 5v14l11-7z" />
                ) : (
                  <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
                )}
              </svg>
              {paused ? '继续滚动' : '暂停滚动'}
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
}
