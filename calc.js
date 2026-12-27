'use strict';

// Malaysia Tenancy Agreement Stamp Duty & 2+1+0.5 Deposit Calculation Engine.
// Based on Stamp Act 1949 (First Schedule, Item 49(a)), Finance Act 2024 (effective 2025-01-01),
// and Stamp Duty Self-Assessment System (SDSAS Phase 1, effective 2026-01-01).
// All monetary amounts are computed in integer sen (1 RM = 100 sen) to guarantee zero rounding drift.

const LAW_META = Object.freeze({
  region: 'MY',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'LHDN Malaysia (Stamp Act 1949, First Schedule Item 49(a) & Finance Act 2024)',
  officialUrl: 'https://www.hasil.gov.my/'
});

const MAX_RENT_SEN = 100_000_000; // RM 1,000,000.00 / month
const MAX_EXTRA_SEN = 100_000_000;
const BLOCK_SEN = 25_000; // RM 250.00 block
const LEGACY_EXEMPT_SEN = 240_000; // RM 2,400.00 legacy annual exemption (pre-2025)
const MIN_INSTRUMENT_DUTY_SEN = 1_000; // RM 10.00 minimum duty (Section 36CB, Finance Act 2024)
const DUPLICATE_COPY_DUTY_SEN = 1_000; // RM 10.00 per duplicate copy

const TERM_OPTIONS = Object.freeze({
  le1: Object.freeze({ key: 'le1', currentRateSen: 100, legacyRateSen: 100 }),
  '1to3': Object.freeze({ key: '1to3', currentRateSen: 300, legacyRateSen: 200 }),
  '3to5': Object.freeze({ key: '3to5', currentRateSen: 500, legacyRateSen: 400 }),
  gt5: Object.freeze({ key: 'gt5', currentRateSen: 700, legacyRateSen: 400 })
});

const DEPOSIT_DEFAULTS = Object.freeze({
  securityMonths: 2,
  advanceMonths: 1,
  utilityMonths: 0.5
});

function parseIsoUtcMs(isoDate) {
  if (typeof isoDate !== 'string') return NaN;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return NaN;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return NaN;
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() + 1 !== mo || check.getUTCDate() !== d) return NaN;
  return ms;
}

function formatUtcIso(ms) {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isReviewOverdue(now = new Date()) {
  const dueMs = parseIsoUtcMs(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return todayMs > dueMs;
}

function toSen(rmValue, fallbackSen = 0, maxSen = MAX_RENT_SEN) {
  const n = Number(rmValue);
  if (!Number.isFinite(n)) return fallbackSen;
  return Math.min(maxSen, Math.max(0, Math.round(n * 100)));
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampMonths(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.min(max, Math.max(min, n));
  return Math.round(clamped * 2) / 2;
}

function normalizeConfig(input = {}) {
  const monthlyRentSen = input.monthlyRentSen !== undefined
    ? clampInt(input.monthlyRentSen, 0, MAX_RENT_SEN, 200_000)
    : toSen(input.monthlyRentRm, 200_000, MAX_RENT_SEN);

  const termKey = Object.hasOwn(TERM_OPTIONS, input.termKey) ? input.termKey : 'le1';
  const regime = input.regime === 'legacy' ? 'legacy' : 'current';
  const duplicateCopies = clampInt(input.duplicateCopies, 0, 5, 1);

  const securityMonths = clampMonths(input.securityMonths, 0, 6, DEPOSIT_DEFAULTS.securityMonths);
  const advanceMonths = clampMonths(input.advanceMonths, 0, 3, DEPOSIT_DEFAULTS.advanceMonths);
  const utilityMonths = clampMonths(input.utilityMonths, 0, 3, DEPOSIT_DEFAULTS.utilityMonths);

  const extraFeesSen = input.extraFeesSen !== undefined
    ? clampInt(input.extraFeesSen, 0, MAX_EXTRA_SEN, 0)
    : toSen(input.extraFeesRm, 0, MAX_EXTRA_SEN);

  const signDate = typeof input.signDate === 'string' && Number.isFinite(parseIsoUtcMs(input.signDate))
    ? input.signDate.trim()
    : '';

  return {
    monthlyRentSen,
    termKey,
    regime,
    duplicateCopies,
    securityMonths,
    advanceMonths,
    utilityMonths,
    extraFeesSen,
    signDate
  };
}

function calculateStampDuty(monthlyRentSenInput, termKeyInput = 'le1', duplicateCopiesInput = 1, regimeInput = 'current') {
  const monthlyRentSen = clampInt(monthlyRentSenInput, 0, MAX_RENT_SEN, 0);
  const term = Object.hasOwn(TERM_OPTIONS, termKeyInput) ? TERM_OPTIONS[termKeyInput] : TERM_OPTIONS.le1;
  const regime = regimeInput === 'legacy' ? 'legacy' : 'current';
  const duplicateCopies = clampInt(duplicateCopiesInput, 0, 5, 0);

  const annualRentSen = monthlyRentSen * 12;
  const exemptSen = regime === 'legacy' ? Math.min(annualRentSen, LEGACY_EXEMPT_SEN) : 0;
  const dutiableSen = Math.max(0, annualRentSen - exemptSen);
  const blocks = dutiableSen > 0 ? Math.ceil(dutiableSen / BLOCK_SEN) : 0;
  const ratePerBlockSen = regime === 'legacy' ? term.legacyRateSen : term.currentRateSen;
  const rawBaseDutySen = blocks * ratePerBlockSen;

  let baseDutySen = rawBaseDutySen;
  let minDutyApplied = false;
  if (regime === 'current' && annualRentSen > 0 && rawBaseDutySen < MIN_INSTRUMENT_DUTY_SEN) {
    baseDutySen = MIN_INSTRUMENT_DUTY_SEN;
    minDutyApplied = true;
  }

  const duplicateDutySen = annualRentSen > 0 ? duplicateCopies * DUPLICATE_COPY_DUTY_SEN : 0;
  const totalStampDutySen = baseDutySen + duplicateDutySen;

  return {
    regime,
    termKey: term.key,
    monthlyRentSen,
    annualRentSen,
    exemptSen,
    dutiableSen,
    blocks,
    ratePerBlockSen,
    rawBaseDutySen,
    minDutyApplied,
    baseDutySen,
    duplicateCopies,
    duplicateDutySen,
    totalStampDutySen
  };
}

function mulMonthSen(monthlyRentSen, months) {
  const tenths = Math.round(months * 10);
  return Math.round((monthlyRentSen * tenths) / 10);
}

function calculateDeposits(monthlyRentSenInput, securityMonths = 2, advanceMonths = 1, utilityMonths = 0.5) {
  const monthlyRentSen = clampInt(monthlyRentSenInput, 0, MAX_RENT_SEN, 0);
  const secM = clampMonths(securityMonths, 0, 6, 2);
  const advM = clampMonths(advanceMonths, 0, 3, 1);
  const utilM = clampMonths(utilityMonths, 0, 3, 0.5);

  const securityDepositSen = mulMonthSen(monthlyRentSen, secM);
  const advanceRentalSen = mulMonthSen(monthlyRentSen, advM);
  const utilityDepositSen = mulMonthSen(monthlyRentSen, utilM);
  const totalDepositAndRentSen = securityDepositSen + advanceRentalSen + utilityDepositSen;
  const refundableDepositSen = securityDepositSen + utilityDepositSen;

  return {
    securityMonths: secM,
    advanceMonths: advM,
    utilityMonths: utilM,
    securityDepositSen,
    advanceRentalSen,
    utilityDepositSen,
    totalDepositAndRentSen,
    refundableDepositSen
  };
}

function computeStampingDeadlineUtc(signDateStr, todayDate = new Date()) {
  const signMs = parseIsoUtcMs(signDateStr);
  if (!Number.isFinite(signMs)) {
    return { valid: false, signDateIso: '', deadlineIso: '', daysRemaining: null, isOverdue: false };
  }
  const dayMs = 86_400_000;
  const deadlineMs = signMs + 30 * dayMs;
  const todayMs = Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), todayDate.getUTCDate());
  const daysRemaining = Math.round((deadlineMs - todayMs) / dayMs);
  return {
    valid: true,
    signDateIso: formatUtcIso(signMs),
    deadlineIso: formatUtcIso(deadlineMs),
    daysRemaining,
    isOverdue: daysRemaining < 0
  };
}

function calculateTenancy(input = {}, now = new Date()) {
  const config = normalizeConfig(input);
  const stamp = calculateStampDuty(config.monthlyRentSen, config.termKey, config.duplicateCopies, config.regime);
  const deposit = calculateDeposits(
    config.monthlyRentSen,
    config.securityMonths,
    config.advanceMonths,
    config.utilityMonths
  );
  const extraFeesSen = config.extraFeesSen;
  const refundableTotalSen = deposit.refundableDepositSen;
  const nonRefundableTotalSen = deposit.advanceRentalSen + stamp.totalStampDutySen + extraFeesSen;
  const totalMoveInCashSen = refundableTotalSen + nonRefundableTotalSen;
  const deadline = computeStampingDeadlineUtc(config.signDate, now);

  return {
    config,
    stamp,
    deposit,
    extraFeesSen,
    refundableTotalSen,
    nonRefundableTotalSen,
    totalMoveInCashSen,
    deadline,
    reviewOverdue: isReviewOverdue(now)
  };
}

function formatRM(sen) {
  const clean = Math.round(Number(sen) || 0);
  const sign = clean < 0 ? '-' : '';
  const abs = Math.abs(clean);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}RM ${wholeStr}.${String(cents).padStart(2, '0')}`;
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    MAX_RENT_SEN,
    BLOCK_SEN,
    LEGACY_EXEMPT_SEN,
    MIN_INSTRUMENT_DUTY_SEN,
    DUPLICATE_COPY_DUTY_SEN,
    TERM_OPTIONS,
    DEPOSIT_DEFAULTS,
    parseIsoUtcMs,
    formatUtcIso,
    isReviewOverdue,
    toSen,
    normalizeConfig,
    calculateStampDuty,
    calculateDeposits,
    computeStampingDeadlineUtc,
    calculateTenancy,
    formatRM
  };
}
