# my-tenancy-stamp 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `my-tenancy-stamp` 專案專屬知識（純標準 Markdown、隨專案 Git 保存；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為馬來西亞租屋族、房東與經紀提供 1 秒可用的純本機試算工具，一次算清 LHDN 租約印花稅與 `2 + 1 + 0.5` 入住總現金，並可直出 A4 簽認明細。

### 🏛️ 不可動憲法原則
- 歸屬 **(A) 類硬法規／硬格式地區限定 App**（`data-region="MY"`），`v001 · Beta` 期僅提供 `[ms, en]` 雙語介面並將 `#language` 收進「？」頂端（`R127`），摘 `Beta` 轉正必補齊全 18 語介面。
- `calc.js` 一律以整數 `sen` 運算維持可退還／不可退還合計零尾差守恆，日期期限採 `Date.UTC()`，並導出 `LAW_META` 與結果區／「？」免責三要素（`R130`）。
- `#moreApps` 嚴守僅置於「？」彈窗底部（`R110`）；純個人試算定位，`#share` 收進「？」頂端（`R053`）。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前須完成硬防線全綠與獨立唯讀評審團 2.1 ≥ 90 分閉環。

## 💡 第二層：給人看的技術真相與決策依據

- **2025 財政法新制 vs 舊制 RM 2,400 免稅額**：馬來西亞 Finance Act 2024 自 2025-01-01 起廢除了年租前 RM 2,400 免稅額、引入 RM 10 最低印花稅（Sec. 36CB），並將每 RM 250 級距調整為 `≤1年 RM1 / 1-3年 RM3 / 3-5年 RM5 / >5年 RM7`（2026 年起納入 SDSAS 第一階段自評）。考量網路仍大量流傳舊版「扣 RM 2,400、RM1/2/4」說法，預設採 2025–2026 現行法規，並將舊制收合於進階選項開關供歷史合約對照。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜預設範例值｜開箱預載 RM 2,000 / 1 年 / 1 份副本 / 2+1+0.5（非敏感匿名基準），1 秒即可見總現金 `RM 7,106.00` 與印花稅 `RM 106.00`，另附 `#loadSampleBtn` 與 `#resetBtn`（Toast Undo）。
- `2026-12-27`｜雙端佈局｜桌機 `1280×800` 採左右雙欄一屏收盡（`shRatio = 1.00`）；手機 `390×844` 拆「Calculator / Breakdown & A4」雙分頁，僅於 Calculator 頁顯示 `.mobile-hero` 吸頂速覽，避免明細頁金額重複。

### 踩坑與解法
- `2026-12-27`｜`R161` 限縮 `@media screen { [hidden] }` 後的 A4 列印陷阱｜`.ledger-dl > div { display: flex }` 在 `@media print` 會蓋過原生 `[hidden]` 導致未啟用條目印出，且未限定 `screen` 的 `@media (min-width: 900px)` 會將 `.workspace` 鎖成 50% 左欄。解法：雙欄規則改 `@media screen and (min-width: 900px)`、`@media print` 補 `.workspace { display: block; }` 與 `[hidden] { display: none !important; }`（主表單靠 `.is-active` 顯示不用 `[hidden]`）。已提報共通提案 `R202`。 `[promote:global]`
- `2026-12-27`｜`<summary>` 設 `display: flex` 導致折疊箭頭消失｜覆寫 `list-item` 後失去原生三角形提示。解法：保留 `display: flex; justify-content: space-between;` 並顯式加入統一線條感旋轉 `.chev` SVG。
- `2027-01-01`｜A 軌 `calculator-kit` 同位取代（`v002`）｜將 `calc.js` 轉為相容轉接層，100% 法規運算委派 `calc-kit.js` + `calc-descriptor.js`（`descriptor.json` 含 `my-pre-2025` 與 `my-2025-2026` 半開區間規則集、`LAW_META.reviewDue` 維持 `'2027-01-01'` 不自動順延）；保留既有 `MY-TENANCY-STAMP-P2-001` 修正，新增 Finance Act 2024 Sec. 47A 逾期罰款估算輸出（僅逾期且租金 > 0 顯示）及 `my-tenancy-stamp.state.v2` 非破壞遷移＋`v1` 無損鏡像。
- `2027-01-01`｜`calculator-kit` `logic.if`／`lookup.exact` 型別陷阱｜`$p.*` 與 `lookup.exact` 回傳原始 JSON 字串而非 `BigInt`，若未經過 `math.*` 節點直接由 `logic.if` 輸出，在 `batch-probes.mjs` 嚴格比對時會出現 `'1000' !== 1000`。解法：在 `descriptor.json` 透過 `math.add(ref, { int: "0" })` 正規化為 `BigInt` 後再輸出。 `[promote:global]`
- `2027-01-01`｜`toSen(1.005)` 浮點誤差｜舊版 `Math.round(1.005 * 100)` 得 `100`，改委派 `CalculatorKit.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP')` 精確得 `101 sen`。

### 🚫 故意不做／已否決方案
- `2026-12-27`｜不在本版內建房客／屋主個資欄位（身分證 NRIC、地址、銀行帳號），守住純工具 80/20 極簡與零個資隱私底線；A4 列印改提供實體簽名線供線下填寫。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未整理項目）
