# LAW-SPEC: Malaysia Tenancy Agreement Stamp Duty (`my-tenancy-stamp`)

## 1. Metadata & Effective Window
- **App Slug**: `my-tenancy-stamp`
- **Jurisdiction**: Malaysia (MY — Inland Revenue Board / LHDN)
- **Statute / Scheme**: Stamp Act 1949 First Schedule Item 49(a) as amended by Finance Act 2024 (RM2,400 Exemption Abolished, RM10 Minimum Floor, RM1/RM3/RM5/RM7 per RM250 Annual Rent, STSDS 2026)
- **Active Law Window**: `2025-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: MYR (RM); ceiling to RM250 blocks (`ceil(annualRent / 250)`), minimum RM10 duty.
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Inland Revenue Board of Malaysia (LHDN / HASiL) | Stamp Act 1949 First Schedule Item 49(a) & Finance Act 2024 Amendments (Tenancy Stamp Duty) | https://www.hasil.gov.my/en/stamp-duty/ |
| S2 | Inland Revenue Board of Malaysia (LHDN / HASiL) | STAMPS / Stamp Duty Self-Assessment System (STSDS Phase 1 effective 2026-01-01) | https://stamps.hasil.gov.my/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `monthlyRentMyr` | number | `> 0` | `2000` | Monthly rental amount in MYR (`annualRent = monthlyRentMyr * 12`). |
| `leaseYears` | number | `> 0` | `1` | Lease duration in years (`<=1`, `>1..3`, `>3..5`, `>5`). |
| `duplicateCopies` | integer | `>= 0` | `1` | Number of additional stamped counterpart copies (`RM10` flat per copy). |

### 3.2 Core Statutory Constants (Finance Act 2024 / 2026)
1. **Abolition of RM2,400 Exemption & RM10 Floor (effective `2025-01-01`, S1)**:
   - The legacy RM2,400 annual rent exemption is **abolished**; duty applies to the full average annual rent (`annualRent`), subject to a **minimum duty of `RM10.00`** per original instrument.
2. **Ad Valorem Rate per RM250 (or part thereof) of Annual Rent (S1)**:
   - `<= 1 year`: **`RM1.00`**; `> 1 to 3 years`: **`RM3.00`**; `> 3 to 5 years`: **`RM5.00`**; `> 5 years`: **`RM7.00`**.
3. **Duplicate Copies & Late Penalty (S1)**:
   - Duplicate copies: **`RM10.00`** each.
   - Late stamping (> 30 days): `<= 3 months` late = `max(RM50, 10% of duty)`; `> 3 months` late = `max(RM100, 20% of duty)`.

### 3.3 Exact Calculation Algorithm
```text
annualRent = monthlyRentMyr * 12
blocks = ceil(annualRent / 250)
ratePer250 = (leaseYears <= 1) ? 1 : (leaseYears <= 3 ? 3 : (leaseYears <= 5 ? 5 : 7))
originalDuty = max(10, blocks * ratePer250)
totalDuty = originalDuty + duplicateCopies * 10
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (RM2,000/mo, 1 year, 1 duplicate -> 96 blocks × RM1 = RM96 + RM10 = RM106)**: `monthlyRentMyr=2000, leaseYears=1, duplicateCopies=1, originalDuty=96, totalDuty=106` (S1).
2. **Case 2 (RM2,000/mo, 2 years, 1 duplicate -> 96 blocks × RM3 = RM288 + RM10 = RM298)**: `monthlyRentMyr=2000, leaseYears=2, duplicateCopies=1, originalDuty=288, totalDuty=298` (S1).
3. **Case 3 (Low Rent RM150/mo = RM1,800/yr, 1 year -> 8 blocks × RM1 = RM8 -> RM10 minimum floor)**: `monthlyRentMyr=150, leaseYears=1, duplicateCopies=0, originalDuty=10, totalDuty=10` (S1).
4. **Case 4 (RM3,000/mo, 4 years, 0 duplicates -> 144 blocks × RM5 = RM720)**: `monthlyRentMyr=3000, leaseYears=4, duplicateCopies=0, originalDuty=720, totalDuty=720` (S1).
5. **Case 5 (RM5,000/mo, 6 years, 0 duplicates -> 240 blocks × RM7 = RM1,680)**: `monthlyRentMyr=5000, leaseYears=6, duplicateCopies=0, originalDuty=1680, totalDuty=1680` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified 2026 Malaysia Tenancy Stamp Duty (Item 49(a), Finance Act 2024 abolition of RM2,400 exemption and RM10 minimum duty) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B8 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched Finance Act 2024 current regime (no RM2,400 exemption, RM10 floor, RM1/3/5/7 per RM250, RM10 duplicates) and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
