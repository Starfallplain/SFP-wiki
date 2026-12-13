/**
 * 构建时读取公开任务板（planboard.starfallplain.cn → GitHub Projects），
 * 把列名和事项快照注入全局数据。读取失败时返回空列表，首页显示静态引导卡片。
 * 任务板域名禁止被 iframe 嵌入，GitHub Projects 的 GraphQL 又需要令牌，
 * 所以这里读取公开页面自带的 JSON，不需要任何凭据。
 */
const SOURCE_URL = 'https://planboard.starfallplain.cn/';

function extractJson(html, id) {
  const match = html.match(
    new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)<\\/script>`),
  );
  if (!match) {
    throw new Error(`任务板页面缺少 ${id}`);
  }
  return JSON.parse(match[1]);
}

function columnValue(node, columnId) {
  const entry = (node.memexProjectColumnValues || []).find(
    (value) => String(value.memexProjectColumnId) === String(columnId),
  );
  return entry ? entry.value : null;
}

function selectName(value, options) {
  if (!value || typeof value !== 'object') {
    return null;
  }
  if (typeof value.name === 'string') {
    return value.name;
  }
  return options.get(value.id) || null;
}

const ISSUE_TYPE_RE = /"issueType":\{"id":"[^"]+","name":"((?:[^"\\]|\\.)+)"/;

async function fetchIssueType(url) {
  try {
    const response = await fetch(url, {
      headers: {'User-Agent': 'sfp-wiki-build/1.0'},
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      return null;
    }
    const page = await response.text();
    const match = ISSUE_TYPE_RE.exec(page);
    return match ? JSON.parse(`"${match[1]}"`) : null;
  } catch {
    return null;
  }
}

async function attachIssueTypes(groups) {
  const urls = [
    ...new Set(groups.flatMap((group) => group.items.map((item) => item.url)).filter(Boolean)),
  ];
  const types = new Map();
  for (let index = 0; index < urls.length; index += 6) {
    const chunk = urls.slice(index, index + 6);
    const results = await Promise.all(
      chunk.map(async (url) => [url, await fetchIssueType(url)]),
    );
    results.forEach(([url, type]) => types.set(url, type));
  }
  groups.forEach((group) => {
    group.items.forEach((item) => {
      item.type = item.url ? types.get(item.url) || null : null;
    });
  });
}

module.exports = function projectBoard() {
  return {
    name: 'sfp-project-board',
    async loadContent() {
      const fetchedAt = new Date().toISOString();
      try {
        const response = await fetch(SOURCE_URL, {
          headers: {'User-Agent': 'sfp-wiki-build/1.0'},
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const html = await response.text();
        const columns = extractJson(html, 'memex-columns-data');
        const payload = extractJson(html, 'memex-paginated-items-data');

        const statusColumn = columns.find((column) => column.id === 'Status');
        const priorityColumn = columns.find((column) => column.name === '优先级');
        const statusOptions = new Map(
          (statusColumn?.settings?.options || []).map((option) => [option.id, option.name]),
        );
        const statusColors = new Map(
          (statusColumn?.settings?.options || []).map((option) => [
            option.name,
            option.color || null,
          ]),
        );
        const priorityOptions = new Map(
          (priorityColumn?.settings?.options || []).map((option) => [option.id, option.name]),
        );
        const groupNames = new Map(
          (payload.groups?.nodes || []).map((group) => [group.groupId, group.groupValue]),
        );
        const statusNames = new Set(statusOptions.values());

        const byGroup = new Map();
        for (const group of payload.groupedItems || []) {
          const name = groupNames.get(group.groupId) || '其他';
          const items = (group.nodes || []).map((node) => {
            const titleEntry = columnValue(node, 'Title') || {};
            const titleValue = titleEntry.title;
            const assignees = columnValue(node, 'Assignees');
            const repository = columnValue(node, 'Repository');
            const number = titleEntry.number;
            let url;
            if (repository?.nameWithOwner && number) {
              url = `https://github.com/${repository.nameWithOwner}/issues/${number}`;
            }

            return {
              title: titleValue?.raw || '（无标题）',
              url,
              assignees: Array.isArray(assignees)
                ? assignees.map((person) => person.login).filter(Boolean)
                : [],
              priority: priorityColumn
                ? selectName(columnValue(node, priorityColumn.id), priorityOptions)
                : null,
            };
          });
          byGroup.set(name, [...(byGroup.get(name) || []), ...items]);
        }

        // 按任务板状态列的顺序展示；空列不显示。
        const orderedNames = [
          ...(statusColumn?.settings?.options || []).map((option) => option.name),
          ...[...byGroup.keys()].filter((name) => !statusNames.has(name)),
        ];
        const groups = orderedNames
          .map((name) => ({
            name,
            color: statusColors.get(name) || null,
            items: byGroup.get(name) || [],
          }))
          .filter((group) => group.items.length > 0);

        await attachIssueTypes(groups);
        return {ok: true, fetchedAt, groups, error: null};
      } catch (error) {
        return {ok: false, fetchedAt, groups: [], error: error.message};
      }
    },
    contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
};
