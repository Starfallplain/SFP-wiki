#!/usr/bin/env python3
"""定时抓取公开任务板，生成首页读取的 taskboard.json（不需要任何密钥）。

用法：
    python3 refresh_taskboard.py [输出文件路径]

示例（宝塔服务器，每 10 分钟抓一次）：
    */10 * * * * /usr/bin/python3 /root/scripts/refresh_taskboard.py \
      /www/wwwroot/docs.starfallplain.cn/taskboard.json \
      >> /root/scripts/taskboard.log 2>&1

建议给 taskboard.json 单独加一条 nginx 规则：
    location = /taskboard.json { add_header Cache-Control "no-cache"; }
"""
import json
import os
import re
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
from urllib.request import Request, urlopen

SOURCE = "https://planboard.starfallplain.cn/"
DEFAULT_OUTPUT = "/www/wwwroot/docs.starfallplain.cn/taskboard.json"


def extract_json(html, element_id):
    match = re.search(
        r'<script type="application/json" id="' + re.escape(element_id) + r'">([\s\S]*?)</script>',
        html,
    )
    if not match:
        raise RuntimeError("任务板页面缺少 " + element_id)
    return json.loads(match.group(1))


def column_value(node, column_id):
    for entry in node.get("memexProjectColumnValues") or []:
        if str(entry.get("memexProjectColumnId")) == str(column_id):
            return entry.get("value")
    return None


def select_name(value, options):
    if not isinstance(value, dict):
        return None
    if isinstance(value.get("name"), str):
        return value["name"]
    return options.get(value.get("id"))


ISSUE_TYPE_RE = re.compile(r'"issueType":\{"id":"[^"]+","name":"((?:[^"\\]|\\.)+)"')


def fetch_issue_type(url):
    """从公开 issue 页面读 Issue Type（项目页本身不返回这个值）。"""
    try:
        request = Request(url, headers={"User-Agent": "sfp-wiki-taskboard/1.0"})
        with urlopen(request, timeout=15) as response:
            page = response.read().decode("utf-8", "replace")
        match = ISSUE_TYPE_RE.search(page)
        return unescape(match.group(1)) if match else None
    except Exception:
        return None


def attach_issue_types(groups):
    urls = sorted(
        {
            item["url"]
            for group in groups
            for item in group["items"]
            if item.get("url")
        }
    )
    if not urls:
        return
    with ThreadPoolExecutor(max_workers=6) as pool:
        types = dict(zip(urls, pool.map(fetch_issue_type, urls)))
    for group in groups:
        for item in group["items"]:
            item["type"] = types.get(item.get("url"))


def build_payload(html):
    columns = extract_json(html, "memex-columns-data")
    payload = extract_json(html, "memex-paginated-items-data")

    status_column = next((c for c in columns if c.get("id") == "Status"), {})
    priority_column = next((c for c in columns if c.get("name") == "优先级"), None)
    status_settings = status_column.get("settings") or {}
    priority_settings = (priority_column or {}).get("settings") or {}
    status_options = {o["id"]: o["name"] for o in status_settings.get("options", [])}
    status_colors = {
        o["name"]: o.get("color") for o in status_settings.get("options", [])
    }
    priority_options = {o["id"]: o["name"] for o in priority_settings.get("options", [])}
    status_names = set(status_options.values())
    group_names = {
        g["groupId"]: g["groupValue"]
        for g in (payload.get("groups") or {}).get("nodes", [])
    }

    by_group = {}
    for group in payload.get("groupedItems", []):
        name = group_names.get(group["groupId"], "其他")
        items = []
        for node in group.get("nodes", []):
            title_entry = column_value(node, "Title") or {}
            title = (title_entry.get("title") or {}).get("raw") or "（无标题）"
            repository = column_value(node, "Repository") or {}
            number = title_entry.get("number")
            url = None
            if repository.get("nameWithOwner") and number:
                url = "https://github.com/{}/issues/{}".format(
                    repository["nameWithOwner"], number
                )
            assignees = column_value(node, "Assignees") or []
            priority = None
            if priority_column:
                priority = select_name(
                    column_value(node, priority_column["id"]), priority_options
                )
            items.append(
                {
                    "title": title,
                    "url": url,
                    "assignees": [
                        person["login"]
                        for person in assignees
                        if isinstance(person, dict) and person.get("login")
                    ],
                    "priority": priority,
                }
            )
        by_group.setdefault(name, []).extend(items)

    ordered_names = [o["name"] for o in status_settings.get("options", [])]
    ordered_names += [name for name in by_group if name not in status_names]
    groups = [
        {
            "name": name,
            "color": status_colors.get(name),
            "items": by_group.get(name, []),
        }
        for name in ordered_names
        if by_group.get(name)
    ]
    attach_issue_types(groups)
    return {
        "ok": True,
        "fetchedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "groups": groups,
        "error": None,
    }


def write_json(path, data):
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)
    handle, temporary = tempfile.mkstemp(prefix=".taskboard-", dir=directory)
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as output:
            json.dump(data, output, ensure_ascii=False)
        # mkstemp 默认 0600，nginx 的 www 用户会读不到，必须显式放开。
        os.chmod(temporary, 0o644)
        os.replace(temporary, path)
        os.chmod(path, 0o644)
    except Exception:
        if os.path.exists(temporary):
            os.unlink(temporary)
        raise


def main():
    output = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_OUTPUT
    request = Request(SOURCE, headers={"User-Agent": "sfp-wiki-taskboard/1.0"})
    with urlopen(request, timeout=20) as response:
        html = response.read().decode("utf-8", "replace")
    data = build_payload(html)
    # 只有抓取并解析成功才写文件；失败时保留上一次成功生成的缓存。
    write_json(output, data)
    print(
        "updated {}: {} groups, {} items".format(
            output,
            len(data["groups"]),
            sum(len(group["items"]) for group in data["groups"]),
        )
    )


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("refresh failed: {}".format(error), file=sys.stderr)
        sys.exit(1)
