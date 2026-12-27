# my-tenancy-stamp 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序閱讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 改動交付內容後執行 `node tools/prepare-preview.mjs` 建置 `offline.html` 並跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs . --strict`、`node ../webapp-kit/tools/stability-smoke.mjs .`。

## 本專案特有需求與分類依據

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="MY"`（Malaysia）。
- **核心法規**：馬來西亞《1949 年印花稅法》（Stamp Act 1949）附表一第 49(a) 項及《2024 年財政法》（Finance Act 2024，2025-01-01 起生效取消 RM 2,400 年租免稅額並依 Section 36CB 設 RM 10 最低印花稅，自 2026-01-01 納入 LHDN SDSAS 第一階段自評制），搭配當地標準 `2 + 1 + 0.5` 押金明細與 30 天內印花期限計算。
- **語系政策（`R127`）**：`v001 · Beta` 期依 `(A)` 類豁免採雙語 `[ms, en]`（首選不支援回退 `en`），`#language` 收進「？」彈窗頂端；摘除 `Beta` 轉正前須補齊全 18 語 UI。
- **純邏輯與精度規範**：`calc.js` 導出標準 `LAW_META`（`region: 'MY'`, `taxYear: '2025-2026'`, `reviewDue: '2027-01-01'`）；全金額採整數 `sen`（1 RM = 100 sen）計算確保零尾差；日期期限採 `Date.UTC()` 計算免受時區／日光節約誤差影響。
- **雙導流規則（`R110` / `R053`）**：`#moreApps` 置於「？」彈窗底部；本 App 屬純個人／家庭試算器，`#share` 收進「？」頂端。
