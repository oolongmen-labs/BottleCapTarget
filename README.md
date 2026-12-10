# BottleCapTarget

把瓶盖弹到教室屏幕上：一个零依赖的单页小游戏 + 一层极简静态服务。浏览器打开就能玩，支持练习与限时挑战两种模式。

> 本文件为双语：上半为中文，English version below；更新日志只保留中文，放在文件最末尾。

## 运行

```bash
npm start        # node server.js，起静态服务后访问首页
```

零依赖，要求 Node.js >= 14；页面本体在 `public/index.html`，不拆 JS/CSS。

## 文档索引

本仓库只有一份文档：根目录 `README.md`。玩法与挑战模式规则都在这个文件和 `public/index.html` 里，功能复杂到需要拆 `docs/` 时再拆，并在下表登记。

| 文档 | 位置 | 用途 | 什么时候看 |
| --- | --- | --- | --- |
| 本文件 | `README.md` | 仓库总览、运行方式、更新日志 | 第一次进仓库 / 想跑起来 |

**维护约定**：

- 一个主题一个文档，不新开“临时说明.md”；文档与代码同一次提交。
- **更新日志固定在文档末尾**，新条目加在最上面。
- 更新日志只保留**最近 20 条**，多出的整段移到 `docs/CHANGELOG_ARCHIVE.md`（按年份分段）；目前条目不足 20 条，尚未建归档文件。
- 新增文档必须同时补本表，写明用途和“什么时候看”。

---

# BottleCapTarget (English)

Shoot bottle caps at the classroom screen: a zero-dependency single-page game plus a minimal static server. Open it in a browser and play; there is a practice mode and a timed challenge mode.

> Chinese version above, English version here. The changelog is kept in Chinese only, at the end of this file.

## Run

```bash
npm start        # node server.js, then open the landing page
```

Zero dependencies, Node.js >= 14 required; the whole page lives in `public/index.html`, with no separate JS/CSS.

## Documentation index

The repo has exactly one document: the root `README.md`. Gameplay and challenge rules live in this file and in `public/index.html`; when the feature set grows enough to warrant `docs/`, split it and register the new files in the table below.

| Doc | Location | Purpose | When to read |
| --- | --- | --- | --- |
| This file | `README.md` | Repo overview, how to run, changelog | First time in the repo / just want to run it |

**Maintenance rules**:

- One topic per doc; no ad-hoc "notes.md". Docs change in the same commit as the code.
- **The changelog always sits at the end of the document**, newest entry first.
- Keep only the **latest 20 entries**; older ones move to `docs/CHANGELOG_ARCHIVE.md`, grouped by year. Fewer than 20 entries today, so no archive file yet.
- A new doc must be registered in this table with its purpose and when to read it.

## Changelog

The changelog is kept in Chinese only, in the last section of this file.

---

## 更新日志（仅中文）

- 2026-12-11：README 改为中英双语（中文在前、英文在后），更新日志只保留中文并放在文件末尾。
- 2026-12-10：补文档机制：新增文档索引与维护约定；更新日志固定到文档末尾，只保留最近 20 条。
- 挑战模式：限时投掷、每投一次靶心移位、到时结算成绩。
- 页面从单文件 `飞瓶盖练习靶.html` 迁到 `public/index.html`，配极简静态服务。