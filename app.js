'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'my-tenancy-stamp.language';
const stateStorageKey = 'my-tenancy-stamp.state';
const stateV2StorageKey = 'my-tenancy-stamp.state.v2';
const STATE_SCHEMA_VERSION = 2;
let stateRevision = 0;
let canWriteV2 = true;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const undoToastBtn = el('undoToastBtn');
let toastTimer = 0;
let undoSnapshot = null;

const DEFAULT_STATE = Object.freeze({
  monthlyRentSen: 200_000,
  termKey: 'le1',
  regime: 'current',
  duplicateCopies: 1,
  securityMonths: 2,
  advanceMonths: 1,
  utilityMonths: 0.5,
  extraFeesSen: 0,
  signDate: ''
});

function showToast(message, options = {}) {
  if (!toast || !toastMsg) return;
  const durationMs = options.durationMs ?? 2000;
  clearTimeout(toastTimer);
  toastMsg.textContent = String(message ?? '');
  if (options.canUndo && undoToastBtn) {
    undoToastBtn.hidden = false;
    toast.classList.add('has-undo');
  } else if (undoToastBtn) {
    undoToastBtn.hidden = true;
    toast.classList.remove('has-undo');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-undo');
    if (undoToastBtn) undoToastBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t(key) {
  const dict = messages[currentLang()] || messages.en;
  return dict[key] ?? messages.en[key] ?? '';
}

function isValidV2Record(obj) {
  return Boolean(
    obj && typeof obj === 'object' &&
    obj.schemaVersion === STATE_SCHEMA_VERSION &&
    obj.config && typeof obj.config === 'object'
  );
}

function loadState() {
  try {
    const rawV2 = localStorage.getItem(stateV2StorageKey);
    if (rawV2 !== null) {
      let parsedV2 = null;
      try {
        parsedV2 = JSON.parse(rawV2);
      } catch {
        canWriteV2 = false;
      }
      if (parsedV2 && typeof parsedV2.schemaVersion === 'number' && parsedV2.schemaVersion > STATE_SCHEMA_VERSION) {
        canWriteV2 = false;
      } else if (isValidV2Record(parsedV2)) {
        stateRevision = Number.isInteger(parsedV2.revision) && parsedV2.revision >= 0 ? parsedV2.revision : 0;
        return normalizeConfig(parsedV2.config);
      } else {
        canWriteV2 = false;
      }
    }
  } catch {}
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw !== null) {
      const migrated = normalizeConfig(JSON.parse(raw));
      if (canWriteV2) {
        try {
          const payload = JSON.stringify({ schemaVersion: STATE_SCHEMA_VERSION, revision: 1, config: migrated });
          if (localStorage.getItem(stateV2StorageKey) === null) {
            localStorage.setItem(stateV2StorageKey, payload);
            if (localStorage.getItem(stateV2StorageKey) === payload) {
              stateRevision = 1;
            }
          }
        } catch {}
      }
      return migrated;
    }
  } catch {}
  return normalizeConfig(DEFAULT_STATE);
}

function saveState(nextState) {
  try {
    // Lossless v1 mirror keeps rollback to v001 safe.
    localStorage.setItem(stateStorageKey, JSON.stringify(nextState));
  } catch {}
  if (!canWriteV2) return;
  try {
    stateRevision += 1;
    localStorage.setItem(
      stateV2StorageKey,
      JSON.stringify({ schemaVersion: STATE_SCHEMA_VERSION, revision: stateRevision, config: nextState })
    );
  } catch {}
}

let state = loadState();

function isAppBusy() {
  return false;
}

function syncInputsFromState() {
  el('monthlyRent').value = (state.monthlyRentSen / 100).toFixed(state.monthlyRentSen % 100 === 0 ? 0 : 2);
  el('secMonths').value = String(state.securityMonths);
  el('advMonths').value = String(state.advanceMonths);
  el('utilMonths').value = String(state.utilityMonths);
  el('duplicateCopies').value = String(state.duplicateCopies);
  el('extraFees').value = state.extraFeesSen > 0
    ? (state.extraFeesSen / 100).toFixed(state.extraFeesSen % 100 === 0 ? 0 : 2)
    : '0';
  el('signDate').value = state.signDate;
  el('legacyRule').checked = state.regime === 'legacy';

  for (const btn of document.querySelectorAll('.seg-btn[data-term]')) {
    btn.setAttribute('aria-pressed', btn.dataset.term === state.termKey ? 'true' : 'false');
  }
  for (const btn of document.querySelectorAll('.preset-btn[data-rent]')) {
    const isMatch = Number(btn.dataset.rent) * 100 === state.monthlyRentSen;
    btn.classList.toggle('is-active', isMatch);
  }
}

function updateTermLabels() {
  const isLegacy = state.regime === 'legacy';
  el('termSubLe1').textContent = t('termLe1Sub');
  el('termSub1to3').textContent = t(isLegacy ? 'term1to3LegacySub' : 'term1to3Sub');
  el('termSub3to5').textContent = t(isLegacy ? 'term3to5LegacySub' : 'term3to5Sub');
  el('termSubGt5').textContent = t(isLegacy ? 'termGt5LegacySub' : 'termGt5Sub');
}

function render() {
  const res = calculateTenancy(state);
  const { stamp, deposit, deadline } = res;

  el('reviewDueBanner').hidden = !res.reviewOverdue;

  el('annualRentPreview').textContent = t('annualRentPreview')
    .replaceAll('{annual}', formatRM(stamp.annualRentSen))
    .replaceAll('{blocks}', String(stamp.blocks));

  updateTermLabels();

  const totalStr = formatRM(res.totalMoveInCashSen);
  const stampStr = formatRM(stamp.totalStampDutySen);

  el('mobileTotalOut').textContent = totalStr;
  el('mobileStampOut').textContent = stampStr;
  el('heroTotal').textContent = totalStr;
  el('heroStamp').textContent = stampStr;

  el('refundablePill').textContent = t('refundablePill').replaceAll('{amount}', formatRM(res.refundableTotalSen));
  el('nonRefundablePill').textContent = t('nonRefundablePill').replaceAll('{amount}', formatRM(res.nonRefundableTotalSen));

  if (deadline.valid) {
    el('deadlineCard').hidden = false;
    el('deadlineCard').classList.toggle('is-overdue', deadline.isOverdue);
    const penaltyNote = el('deadlinePenaltyNote');
    if (deadline.isOverdue) {
      el('deadlineText').textContent = t('deadlineOverdue')
        .replaceAll('{date}', deadline.deadlineIso)
        .replaceAll('{days}', String(Math.abs(deadline.daysRemaining)));
      if (stamp.annualRentSen > 0) {
        penaltyNote.textContent = t('deadlinePenaltyNote')
          .replaceAll('{le3m}', formatRM(stamp.latePenaltyLe3mSen))
          .replaceAll('{gt3m}', formatRM(stamp.latePenaltyGt3mSen));
        penaltyNote.hidden = false;
      } else {
        penaltyNote.hidden = true;
      }
    } else if (deadline.daysRemaining === 0) {
      el('deadlineText').textContent = t('deadlineDueToday').replaceAll('{date}', deadline.deadlineIso);
      penaltyNote.hidden = true;
    } else {
      el('deadlineText').textContent = t('deadlineOnTrack')
        .replaceAll('{date}', deadline.deadlineIso)
        .replaceAll('{days}', String(deadline.daysRemaining));
      penaltyNote.hidden = true;
    }
  } else {
    el('deadlineCard').hidden = true;
    el('deadlinePenaltyNote').hidden = true;
  }

  el('valAnnualRent').textContent = formatRM(stamp.annualRentSen);
  el('rowExemptWrap').hidden = stamp.regime !== 'legacy';
  el('valExempt').textContent = `−${formatRM(stamp.exemptSen)}`;
  el('valDutiable').textContent = formatRM(stamp.dutiableSen);
  el('valBlocks').textContent = String(stamp.blocks);
  el('valTierRate').textContent = formatRM(stamp.ratePerBlockSen);

  el('rowMinDutyWrap').hidden = !stamp.minDutyApplied;
  el('valMinDuty').textContent = formatRM(MIN_INSTRUMENT_DUTY_SEN);

  el('valBaseDuty').textContent = formatRM(stamp.baseDutySen);
  el('rowDupWrap').hidden = stamp.duplicateCopies === 0 || stamp.duplicateDutySen === 0;
  el('lblDupCopies').textContent = t('rowDupCopies').replaceAll('{count}', String(stamp.duplicateCopies));
  el('valDupDuty').textContent = formatRM(stamp.duplicateDutySen);
  el('valStampSubtotal').textContent = stampStr;

  el('lblSecDeposit').textContent = t('rowSecDeposit').replaceAll('{months}', String(deposit.securityMonths));
  el('valSecDeposit').textContent = formatRM(deposit.securityDepositSen);
  el('lblAdvRental').textContent = t('rowAdvRental').replaceAll('{months}', String(deposit.advanceMonths));
  el('valAdvRental').textContent = formatRM(deposit.advanceRentalSen);
  el('lblUtilDeposit').textContent = t('rowUtilDeposit').replaceAll('{months}', String(deposit.utilityMonths));
  el('valUtilDeposit').textContent = formatRM(deposit.utilityDepositSen);

  el('rowExtraWrap').hidden = res.extraFeesSen === 0;
  el('valExtraFees').textContent = formatRM(res.extraFeesSen);
  el('valMoveInTotal').textContent = totalStr;
}

function translate() {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', dict[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const k = node.dataset.text;
    if (Object.hasOwn(dict, k)) node.textContent = dict[k];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'my-tenancy-stamp', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyTextWithFallback(summary, t('shareCopied'), t('shareFailed'));
  };
}

async function copyTextWithFallback(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

function updateState(patch, syncInputs = false) {
  state = normalizeConfig({ ...state, ...patch });
  saveState(state);
  if (syncInputs) syncInputsFromState();
  else {
    for (const btn of document.querySelectorAll('.seg-btn[data-term]')) {
      btn.setAttribute('aria-pressed', btn.dataset.term === state.termKey ? 'true' : 'false');
    }
    for (const btn of document.querySelectorAll('.preset-btn[data-rent]')) {
      btn.classList.toggle('is-active', Number(btn.dataset.rent) * 100 === state.monthlyRentSen);
    }
  }
  render();
}

el('monthlyRent').oninput = e => {
  updateState({ monthlyRentSen: toSen(e.target.value, 0, MAX_RENT_SEN) }, false);
};

el('rentDown').onclick = () => {
  updateState({ monthlyRentSen: Math.max(0, state.monthlyRentSen - 10_000) }, true);
};

el('rentUp').onclick = () => {
  updateState({ monthlyRentSen: Math.min(MAX_RENT_SEN, state.monthlyRentSen + 10_000) }, true);
};

for (const btn of document.querySelectorAll('.preset-btn[data-rent]')) {
  btn.onclick = () => {
    updateState({ monthlyRentSen: Number(btn.dataset.rent) * 100 }, true);
  };
}

for (const btn of document.querySelectorAll('.seg-btn[data-term]')) {
  btn.onclick = () => {
    updateState({ termKey: btn.dataset.term }, true);
  };
}

el('secMonths').onchange = e => updateState({ securityMonths: Number(e.target.value) }, false);
el('advMonths').onchange = e => updateState({ advanceMonths: Number(e.target.value) }, false);
el('utilMonths').onchange = e => updateState({ utilityMonths: Number(e.target.value) }, false);

el('duplicateCopies').oninput = e => updateState({ duplicateCopies: Number(e.target.value) }, false);
el('dupDown').onclick = () => updateState({ duplicateCopies: Math.max(0, state.duplicateCopies - 1) }, true);
el('dupUp').onclick = () => updateState({ duplicateCopies: Math.min(5, state.duplicateCopies + 1) }, true);

el('extraFees').oninput = e => updateState({ extraFeesSen: toSen(e.target.value, 0, MAX_RENT_SEN) }, false);
el('signDate').onchange = e => updateState({ signDate: e.target.value }, false);
el('legacyRule').onchange = e => updateState({ regime: e.target.checked ? 'legacy' : 'current' }, false);

// Mobile tab switching
function setActiveTab(tab) {
  const isCalc = tab === 'calc';
  el('tabCalc').setAttribute('aria-selected', isCalc ? 'true' : 'false');
  el('tabSheet').setAttribute('aria-selected', isCalc ? 'false' : 'true');
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelSheet').classList.toggle('is-active', !isCalc);
  const mobileHero = document.querySelector('.mobile-hero');
  if (mobileHero) mobileHero.hidden = !isCalc;
}

el('tabCalc').onclick = () => setActiveTab('calc');
el('tabSheet').onclick = () => setActiveTab('sheet');

// Actions
el('copySummary').onclick = async () => {
  const res = calculateTenancy(state);
  const termNameMap = {
    le1: t('termLe1'),
    '1to3': t('term1to3'),
    '3to5': t('term3to5'),
    gt5: t('termGt5')
  };
  const lines = [
    t('summaryHeader'),
    `${t('summaryRent')}: ${formatRM(res.config.monthlyRentSen)}`,
    `${t('summaryTerm')}: ${termNameMap[res.config.termKey]}`,
    `${t('summaryAnnual')}: ${formatRM(res.stamp.annualRentSen)} (${res.stamp.blocks} × RM 250)`,
    `${t('summaryStamp')}: ${formatRM(res.stamp.totalStampDutySen)}`,
    `${t('summaryDeposit')}: ${formatRM(res.deposit.totalDepositAndRentSen)}`,
    `${t('summaryTotal')}: ${formatRM(res.totalMoveInCashSen)}`,
    `(${t('summaryRefund')}: ${formatRM(res.refundableTotalSen)} · ${t('summaryNonRefund')}: ${formatRM(res.nonRefundableTotalSen)})`,
    t('summaryDisclaimer')
  ];
  await copyTextWithFallback(lines.join('\n'), t('summaryCopied'), t('shareFailed'));
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

el('loadSampleBtn').onclick = () => {
  undoSnapshot = { ...state };
  updateState({ ...DEFAULT_STATE }, true);
  showToast(t('sampleLoaded'), { canUndo: true, durationMs: 4000 });
};

el('resetBtn').onclick = () => {
  undoSnapshot = { ...state };
  updateState({ ...DEFAULT_STATE, monthlyRentSen: 0, duplicateCopies: 0, extraFeesSen: 0, signDate: '' }, true);
  showToast(t('resetDone'), { canUndo: true, durationMs: 4000 });
};

if (undoToastBtn) {
  undoToastBtn.onclick = () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot;
    undoSnapshot = null;
    updateState(restored, true);
    showToast(t('undo'), { durationMs: 1400 });
  };
}

syncInputsFromState();
translate();
