'use strict';

// Malaysia Tenancy Agreement Stamp Duty & 2+1+0.5 Deposit Engine Adapter.
// Delegates 100% of statutory arithmetic to the compiled calculator-kit runtime
// (`calc-kit.js` + `calc-descriptor.js`), keeping exact integer sen precision and
// preserving backward-compatible exports for UI and existing Node tests.

function loadCalculatorRuntime() {
  if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
    return {
      kit: require('./calc-kit.js'),
      descriptor: require('./calc-descriptor.js')
    };
  }
  const root = typeof globalThis !== 'undefined' ? globalThis : self;
  if (!root.CalculatorKit || !root.CalculatorDescriptor) {
    throw new Error('calculator-kit runtime or descriptor failed to load');
  }
  return {
    kit: root.CalculatorKit,
    descriptor: root.CalculatorDescriptor
  };
}

const { kit: CALC_KIT, descriptor: CALC_DESCRIPTOR } = loadCalculatorRuntime();
const CALC_ENGINE = CALC_KIT.createCalculatorEngine(CALC_DESCRIPTOR);

const LAW_META = Object.freeze({
  region: CALC_DESCRIPTOR.LAW_META.region,
  taxYear: CALC_DESCRIPTOR.LAW_META.taxYear,
  effectiveFrom: CALC_DESCRIPTOR.LAW_META.effectiveFrom,
  reviewDue: CALC_DESCRIPTOR.LAW_META.reviewDue,
  authority: CALC_DESCRIPTOR.LAW_META.authority,
  officialUrl: CALC_DESCRIPTOR.LAW_META.officialUrl,
  timeZone: CALC_DESCRIPTOR.LAW_META.timeZone
});

const CURRENT_PARAMS = CALC_DESCRIPTOR.params.my2025_2026;
const MAX_RENT_SEN = Number(CURRENT_PARAMS.maxRentSen || 100_000_000); // RM 1,000,000.00 / month
const MAX_EXTRA_SEN = 100_000_000;
const BLOCK_SEN = Number(CURRENT_PARAMS.blockSen); // RM 250.00 block
const LEGACY_EXEMPT_SEN = Number(CURRENT_PARAMS.legacyExemptSen); // RM 2,400.00 legacy annual exemption
const MIN_INSTRUMENT_DUTY_SEN = Number(CURRENT_PARAMS.minInstrumentDutySen); // RM 10.00 minimum duty (Sec. 36CB)
const DUPLICATE_COPY_DUTY_SEN = Number(CURRENT_PARAMS.duplicateCopyDutySen); // RM 10.00 per duplicate copy

const TERM_OPTIONS = Object.freeze({
  le1: Object.freeze({
    key: 'le1',
    currentRateSen: Number(CURRENT_PARAMS.termRates.le1.currentRateSen),
    legacyRateSen: Number(CURRENT_PARAMS.termRates.le1.legacyRateSen)
  }),
  '1to3': Object.freeze({
    key: '1to3',
    currentRateSen: Number(CURRENT_PARAMS.termRates['1to3'].currentRateSen),
    legacyRateSen: Number(CURRENT_PARAMS.termRates['1to3'].legacyRateSen)
  }),
  '3to5': Object.freeze({
    key: '3to5',
    currentRateSen: Number(CURRENT_PARAMS.termRates['3to5'].currentRateSen),
    legacyRateSen: Number(CURRENT_PARAMS.termRates['3to5'].legacyRateSen)
  }),
  gt5: Object.freeze({
    key: 'gt5',
    currentRateSen: Number(CURRENT_PARAMS.termRates.gt5.currentRateSen),
    legacyRateSen: Number(CURRENT_PARAMS.termRates.gt5.legacyRateSen)
  })
});

const DEPOSIT_DEFAULTS = Object.freeze({
  securityMonths: 2,
  advanceMonths: 1,
  utilityMonths: 0.5
});

const DEFAULT_EVAL_DATE = CALC_DESCRIPTOR.LAW_META.effectiveTo || CALC_DESCRIPTOR.LAW_META.effectiveFrom;

function parseIsoUtcMs(isoDate) {
  const parsed = CALC_KIT.parseStrictIsoDate(isoDate);
  if (parsed.status !== 'ok') return NaN;
  return parsed.value.dayIndex * 86_400_000;
}

function formatUtcIso(ms) {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isReviewOverdue(now = new Date()) {
  return CALC_KIT.checkLawReviewDue(LAW_META, now).due;
}

function toSen(rmValue, fallbackSen = 0, maxSen = MAX_RENT_SEN) {
  if (rmValue === '' || rmValue === null || rmValue === undefined) return fallbackSen;
  const n = Number(rmValue);
  if (!Number.isFinite(n)) return fallbackSen;
  if (n <= 0) return 0;
  const rounded = CALC_KIT.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP');
  const maxBig = BigInt(maxSen);
  if (rounded > maxBig) return maxSen;
  return CALC_KIT.toSafeIntegerOrThrow(rounded);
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

function senToMajorString(sen) {
  return CALC_KIT.formatMinorToDecimalString(BigInt(clampInt(sen, 0, MAX_EXTRA_SEN, 0)), 2, '.');
}

function monthsToDecimalString(months) {
  const tenths = Math.round(months * 10);
  if (tenths % 10 === 0) return String(tenths / 10);
  return `${Math.trunc(tenths / 10)}.${Math.abs(tenths % 10)}`;
}

function normalizeConfig(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const monthlyRentSen = safeInput.monthlyRentSen !== undefined
    ? clampInt(safeInput.monthlyRentSen, 0, MAX_RENT_SEN, 200_000)
    : toSen(safeInput.monthlyRentRm, 200_000, MAX_RENT_SEN);

  const termKey = Object.hasOwn(TERM_OPTIONS, safeInput.termKey) ? safeInput.termKey : 'le1';
  const regime = safeInput.regime === 'legacy' ? 'legacy' : 'current';
  const duplicateCopies = clampInt(safeInput.duplicateCopies, 0, 5, 1);

  const securityMonths = clampMonths(safeInput.securityMonths, 0, 6, DEPOSIT_DEFAULTS.securityMonths);
  const advanceMonths = clampMonths(safeInput.advanceMonths, 0, 3, DEPOSIT_DEFAULTS.advanceMonths);
  const utilityMonths = clampMonths(safeInput.utilityMonths, 0, 3, DEPOSIT_DEFAULTS.utilityMonths);

  const extraFeesSen = safeInput.extraFeesSen !== undefined
    ? clampInt(safeInput.extraFeesSen, 0, MAX_EXTRA_SEN, 0)
    : toSen(safeInput.extraFeesRm, 0, MAX_EXTRA_SEN);

  const signDate = typeof safeInput.signDate === 'string' && Number.isFinite(parseIsoUtcMs(safeInput.signDate))
    ? safeInput.signDate.trim()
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

function evaluateViaEngine(config, now = new Date(), evaluationDate = DEFAULT_EVAL_DATE) {
  const res = CALC_ENGINE.evaluate(
    {
      monthlyRent: senToMajorString(config.monthlyRentSen),
      termKey: config.termKey,
      regime: config.regime,
      duplicateCopies: String(config.duplicateCopies),
      securityMonths: monthsToDecimalString(config.securityMonths),
      advanceMonths: monthsToDecimalString(config.advanceMonths),
      utilityMonths: monthsToDecimalString(config.utilityMonths),
      extraFees: senToMajorString(config.extraFeesSen)
    },
    { evaluationDate, now }
  );
  if (!res.actionsAllowed || !res.snapshot) {
    throw new Error(`calculator-kit evaluation blocked (${res.status}): ${res.reason || res.errorField}`);
  }
  return res;
}

function outNum(outputs, key) {
  return CALC_KIT.toSafeIntegerOrThrow(outputs[key]);
}

function calculateStampDuty(monthlyRentSenInput, termKeyInput = 'le1', duplicateCopiesInput = 1, regimeInput = 'current') {
  const config = normalizeConfig({
    monthlyRentSen: clampInt(monthlyRentSenInput, 0, MAX_RENT_SEN, 0),
    termKey: termKeyInput,
    duplicateCopies: clampInt(duplicateCopiesInput, 0, 5, 0),
    regime: regimeInput
  });
  const res = evaluateViaEngine(config);
  const o = res.snapshot.outputs;
  const effectiveRegime = o.isLegacy === true ? 'legacy' : 'current';

  return {
    regime: effectiveRegime,
    termKey: config.termKey,
    monthlyRentSen: config.monthlyRentSen,
    annualRentSen: outNum(o, 'annualRentSen'),
    exemptSen: outNum(o, 'exemptSen'),
    dutiableSen: outNum(o, 'dutiableSen'),
    blocks: outNum(o, 'blocks'),
    ratePerBlockSen: outNum(o, 'ratePerBlockSen'),
    rawBaseDutySen: outNum(o, 'rawBaseDutySen'),
    minDutyApplied: Boolean(o.minDutyApplied),
    baseDutySen: outNum(o, 'baseDutySen'),
    duplicateCopies: config.duplicateCopies,
    duplicateDutySen: outNum(o, 'duplicateDutySen'),
    totalStampDutySen: outNum(o, 'totalStampDutySen'),
    latePenaltyLe3mSen: outNum(o, 'latePenaltyLe3mSen'),
    latePenaltyGt3mSen: outNum(o, 'latePenaltyGt3mSen')
  };
}

function calculateDeposits(monthlyRentSenInput, securityMonths = 2, advanceMonths = 1, utilityMonths = 0.5) {
  const config = normalizeConfig({
    monthlyRentSen: clampInt(monthlyRentSenInput, 0, MAX_RENT_SEN, 0),
    securityMonths,
    advanceMonths,
    utilityMonths
  });
  const res = evaluateViaEngine(config);
  const o = res.snapshot.outputs;

  return {
    securityMonths: config.securityMonths,
    advanceMonths: config.advanceMonths,
    utilityMonths: config.utilityMonths,
    securityDepositSen: outNum(o, 'securityDepositSen'),
    advanceRentalSen: outNum(o, 'advanceRentalSen'),
    utilityDepositSen: outNum(o, 'utilityDepositSen'),
    totalDepositAndRentSen: outNum(o, 'totalDepositAndRentSen'),
    refundableDepositSen: outNum(o, 'refundableTotalSen')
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

function calculateTenancy(input = {}, now = new Date(), options = {}) {
  const config = normalizeConfig(input);
  const evalDate = options && typeof options.evaluationDate === 'string'
    ? options.evaluationDate
    : DEFAULT_EVAL_DATE;
  const res = evaluateViaEngine(config, now, evalDate);
  const o = res.snapshot.outputs;
  const effectiveRegime = o.isLegacy === true ? 'legacy' : 'current';

  const stamp = {
    regime: effectiveRegime,
    termKey: config.termKey,
    monthlyRentSen: config.monthlyRentSen,
    annualRentSen: outNum(o, 'annualRentSen'),
    exemptSen: outNum(o, 'exemptSen'),
    dutiableSen: outNum(o, 'dutiableSen'),
    blocks: outNum(o, 'blocks'),
    ratePerBlockSen: outNum(o, 'ratePerBlockSen'),
    rawBaseDutySen: outNum(o, 'rawBaseDutySen'),
    minDutyApplied: Boolean(o.minDutyApplied),
    baseDutySen: outNum(o, 'baseDutySen'),
    duplicateCopies: config.duplicateCopies,
    duplicateDutySen: outNum(o, 'duplicateDutySen'),
    totalStampDutySen: outNum(o, 'totalStampDutySen'),
    latePenaltyLe3mSen: outNum(o, 'latePenaltyLe3mSen'),
    latePenaltyGt3mSen: outNum(o, 'latePenaltyGt3mSen')
  };

  const deposit = {
    securityMonths: config.securityMonths,
    advanceMonths: config.advanceMonths,
    utilityMonths: config.utilityMonths,
    securityDepositSen: outNum(o, 'securityDepositSen'),
    advanceRentalSen: outNum(o, 'advanceRentalSen'),
    utilityDepositSen: outNum(o, 'utilityDepositSen'),
    totalDepositAndRentSen: outNum(o, 'totalDepositAndRentSen'),
    refundableDepositSen: outNum(o, 'refundableTotalSen')
  };

  const extraFeesSen = outNum(o, 'extraFeesSen');
  const refundableTotalSen = outNum(o, 'refundableTotalSen');
  const nonRefundableTotalSen = outNum(o, 'nonRefundableTotalSen');
  const totalMoveInCashSen = outNum(o, 'totalMoveInCashSen');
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
    reviewOverdue: Boolean(res.reviewNotice?.due),
    ruleSetId: res.ruleSetId,
    engineVersion: CALC_KIT.ENGINE_VERSION
  };
}

function formatRM(sen) {
  const clean = Math.round(Number(sen) || 0);
  const formatted = CALC_KIT.formatMinorCurrencyBigInt(BigInt(clean), {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: 'RM',
    symbolPosition: 'prefix',
    space: ' '
  });
  return formatted.replace(/^−/, '-');
}

if (typeof module !== 'undefined') {
  module.exports = {
    CALC_ENGINE,
    CALC_DESCRIPTOR,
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
