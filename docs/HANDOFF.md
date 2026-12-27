# my-tenancy-stamp 接手紀錄

## 基本識別與發布狀態

- **產品名稱**：MY Tenancy Stamp & Deposit（中文：馬來西亞租約印花稅與押金）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="MY"`（Malaysia）
- **目前版本**：`v001 · Beta`（僅含 `[ms, en]` 雙語介面，轉正摘 `Beta` 前須補齊全 18 語介面）
- **GitHub 狀態**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（已完成乾淨本機 `main` 提交與 Local `catalog.mjs` 登記）
- **已提報共通提案**：`R202`（`proposed`，id `3034` — R161 列印 `[hidden]` 與雙欄重設建議）

## 評審團 2.1 與自動化驗收紀錄（2026-12-27）

- **評審團 2.1 最終分數**：**94 / 100**（第二輪複驗：0 P0、0 P1；R105/R161 🟢、R110 🟢、R099/R127 🟢、R053 🟢、R130 🟢、R132/R170 🟢）
- **`node --test tools/verify.mjs`**：20/20 通過（含 `LAW_META`、`Stamp Act 1949` 2025–2026 現行制／2025 前舊制、RM 10 最低稅額、`sen` 守恆、`Date.UTC()` 30 天期限、`[ms, en]` 回退、18 語 `directory-names.json`、`offline.html` 白名單、SW 一致性）
- **`stability-lint.mjs . --strict`**：0 error(s), 0 warn(s)
- **`stability-smoke.mjs my-tenancy-stamp`**：8/8 關全綠
- **無頭 Edge 實機量測**：
  - 桌機 `1280×800`：`shRatio = 1.00`，`overflowX = false`，`<header>` = 46px，`.right-col` 無內捲軸且免責聲明完整露於首屏
  - 手機 `390×844`：`<header>` = 46px（≤ 56px），`Calculator` 分頁 `shRatio = 1.04`、`Breakdown & A4` 分頁 `shRatio = 1.13`，`overflowX = false`
  - `@media print`（A4）：`.workspace` 單欄滿寬展開，隱藏項目 `[hidden]` 不穿幫，雙欄簽名與三要素免責單頁收齊

## 法規常數與校準重點

- `LAW_META`（`calc.js`）：`region: 'MY'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'LHDN Malaysia (Stamp Act 1949, First Schedule Item 49(a) & Finance Act 2024)'`。
- 若系統日期超過 `reviewDue`，畫面顯示低調黃條 `#reviewDueBanner` 提醒核對最新官方公告並維持開放試算。
- 2025-01-01 起 Finance Act 2024 已廢除 RM 2,400 免稅額並設 RM 10 最低印花稅（費率依租期為 RM1 / RM3 / RM5 / RM7 per RM250）；另於進階收合區保留「2025 前舊制（RM 2,400 免稅額 · RM1/2/4）」切換供歷史租約對照。

## 18 語系一句話自然簡介草稿（R040，供公開目錄上架用）

- `en`: Calculate Malaysia LHDN tenancy stamp duty (RM1/RM3/RM5/RM7 per RM250) and 2+1+0.5 move-in deposits offline.
- `zh-TW`: 離線試算馬來西亞 LHDN 租約印花稅（2025–2026 費率與舊制對照）與 2+1+0.5 入住押金明細。
- `zh-CN`: 离线试算马来西亚 LHDN 租约印花税（2025–2026 税率与旧制对照）与 2+1+0.5 入住押金明细。
- `ja`: マレーシアの賃貸契約印紙税（LHDN新・旧税率対応）と2+1+0.5入居敷金をオフラインで試算。
- `ko`: 말레이시아 LHDN 임대차 인지세(RM250 구간별 세율)와 2+1+0.5 입주 보증금을 오프라인으로 계산합니다.
- `es`: Calcula sin conexión el impuesto de timbre de alquiler en Malasia (LHDN) y el depósito 2+1+0.5.
- `pt`: Calcule offline o imposto do selo de aluguel na Malásia (LHDN) e o detalhamento da caução 2+1+0.5.
- `fr`: Calculez hors ligne le droit de timbre de bail en Malaisie (LHDN) et le dépôt d’entrée 2+1+0.5.
- `de`: Berechnet offline die malaysische Miet-Stempelsteuer (LHDN) und die 2+1+0.5-Kautionsaufschlüsselung.
- `it`: Calcola offline l’imposta di bollo per affitti in Malesia (LHDN) e il deposito iniziale 2+1+0.5.
- `ru`: Офлайн-калькулятор гербового сбора за аренду в Малайзии (LHDN) и залога 2+1+0.5 при заселении.
- `tr`: Malezya kira damga vergisini (LHDN) ve 2+1+0.5 taşınma depozitosu dökümünü çevrimdışı hesaplayın.
- `ar`: احسب رسوم طوابع عقد الإيجار في ماليزيا (LHDN) وتفصيل التأمين 2+1+0.5 دون اتصال بالإنترنت.
- `hi`: मलेशिया LHDN किराया स्टाम्प शुल्क और 2+1+0.5 मूव-इन डिपॉज़िट विवरण ऑफ़लाइन गणना करें।
- `bn`: মালয়েশিয়া LHDN ভাড়া স্ট্যাম্প শুল্ক ও ২+১+০.৫ মুভ-ইন ডিপোজিট অফলাইনে হিসাব করুন।
- `id`: Hitung bea materai sewa Malaysia (LHDN) dan rincian deposit masuk 2+1+0.5 secara luring.
- `vi`: Tính ngoại tuyến thuế tem hợp đồng thuê nhà Malaysia (LHDN) và chi tiết tiền cọc 2+1+0.5.
- `th`: คำนวณอากรแสตมป์สัญญาเช่ามาเลเซีย (LHDN) และรายละเอียดเงินมัดจำ 2+1+0.5 แบบออฟไลน์

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T13:08:22.624Z
- **GitHub 儲存庫**：https://github.com/peterkuo/my-tenancy-stamp（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/my-tenancy-stamp/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs my-tenancy-stamp --sync --queue` 投遞至 `webApps` 待合批收錄。
