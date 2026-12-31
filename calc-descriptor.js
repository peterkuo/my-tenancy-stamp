'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "my-tenancy-stamp",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "MY",
    "jurisdiction": "MY-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "LHDN Malaysia (Stamp Act 1949, First Schedule Item 49(a) & Finance Act 2024)",
    "officialUrl": "https://www.hasil.gov.my/en/stamp-duty/",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Kuala_Lumpur",
    "sources": [
      "Stamp Act 1949 First Schedule Item 49(a) & Finance Act 2024 (effective 2025-01-01: RM 2,400 exemption abolished, RM 10 minimum duty under Sec. 36CB, RM 1/3/5/7 per RM 250 block, Sec. 47A late penalty)",
      "LHDN STAMPS / Stamp Duty Self-Assessment System (SDSAS Phase 1 effective 2026-01-01)"
    ],
    "exclusions": [
      "Excludes commercial special exemptions, stamp duty remission orders, and formal legal/tax adjudication",
      "Collects no personal identity data (no NRIC, address, or bank account fields)"
    ],
    "assumptions": [
      "Standard Malaysian residential 2 + 1 + 0.5 upfront deposit schedule in exact integer sen (1 MYR = 100 sen)",
      "Duplicate copy duty is RM 10 flat per counterpart when annual rent > 0"
    ]
  },
  "ruleSets": [
    {
      "id": "my-pre-2025",
      "from": "1990-01-01",
      "toExclusive": "2025-01-01",
      "paramsRef": "myPre2025"
    },
    {
      "id": "my-2025-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "my2025_2026"
    }
  ],
  "format": {
    "currency": "MYR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "monthlyRent",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "2000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "termKey",
      "type": "enum",
      "options": [
        "le1",
        "1to3",
        "3to5",
        "gt5"
      ],
      "default": "le1",
      "privacy": "public",
      "required": true
    },
    {
      "id": "regime",
      "type": "enum",
      "options": [
        "current",
        "legacy"
      ],
      "default": "current",
      "privacy": "public",
      "required": true
    },
    {
      "id": "duplicateCopies",
      "type": "integer",
      "min": "0",
      "max": "5",
      "default": "1",
      "privacy": "public",
      "required": true
    },
    {
      "id": "securityMonths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "60",
      "default": "2",
      "privacy": "public",
      "required": true
    },
    {
      "id": "advanceMonths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "30",
      "default": "1",
      "privacy": "public",
      "required": true
    },
    {
      "id": "utilityMonths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "30",
      "default": "0.5",
      "privacy": "public",
      "required": true
    },
    {
      "id": "extraFees",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "0.00",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "standard-2000-1y",
      "kind": "synthetic",
      "values": {
        "monthlyRent": "2000.00",
        "termKey": "le1",
        "regime": "current",
        "duplicateCopies": "1",
        "securityMonths": "2",
        "advanceMonths": "1",
        "utilityMonths": "0.5",
        "extraFees": "0.00"
      }
    },
    {
      "id": "standard-2500-2y",
      "kind": "synthetic",
      "values": {
        "monthlyRent": "2500.00",
        "termKey": "1to3",
        "regime": "current",
        "duplicateCopies": "1",
        "securityMonths": "2",
        "advanceMonths": "1",
        "utilityMonths": "0.5",
        "extraFees": "0.00"
      }
    }
  ],
  "params": {
    "myPre2025": {
      "forceLegacy": true,
      "blockSen": "25000",
      "legacyExemptSen": "240000",
      "minInstrumentDutySen": "1000",
      "duplicateCopyDutySen": "1000",
      "lateLe3mMinSen": "5000",
      "lateGt3mMinSen": "10000",
      "termRates": {
        "le1": {
          "currentRateSen": "100",
          "legacyRateSen": "100"
        },
        "1to3": {
          "currentRateSen": "300",
          "legacyRateSen": "200"
        },
        "3to5": {
          "currentRateSen": "500",
          "legacyRateSen": "400"
        },
        "gt5": {
          "currentRateSen": "700",
          "legacyRateSen": "400"
        }
      }
    },
    "my2025_2026": {
      "forceLegacy": false,
      "blockSen": "25000",
      "legacyExemptSen": "240000",
      "minInstrumentDutySen": "1000",
      "duplicateCopyDutySen": "1000",
      "lateLe3mMinSen": "5000",
      "lateGt3mMinSen": "10000",
      "termRates": {
        "le1": {
          "currentRateSen": "100",
          "legacyRateSen": "100"
        },
        "1to3": {
          "currentRateSen": "300",
          "legacyRateSen": "200"
        },
        "3to5": {
          "currentRateSen": "500",
          "legacyRateSen": "400"
        },
        "gt5": {
          "currentRateSen": "700",
          "legacyRateSen": "400"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedRentSen",
      "op": "round.clamp",
      "args": [
        "$in.monthlyRent"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": {
        "int": "100000000"
      },
      "errorField": "monthlyRent"
    },
    {
      "id": "checkedExtraFeesSen",
      "op": "round.clamp",
      "args": [
        "$in.extraFees"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": {
        "int": "100000000"
      },
      "errorField": "extraFees"
    },
    {
      "id": "isLegacyChoice",
      "op": "logic.eq",
      "args": [
        "$in.regime",
        {
          "literal": "legacy"
        }
      ]
    },
    {
      "id": "isLegacy",
      "op": "logic.or",
      "args": [
        "$p.forceLegacy",
        "$n.isLegacyChoice"
      ]
    },
    {
      "id": "isCurrent",
      "op": "logic.not",
      "args": [
        "$n.isLegacy"
      ]
    },
    {
      "id": "annualRentSen",
      "op": "math.mul",
      "args": [
        "$n.checkedRentSen",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "hasPositiveRent",
      "op": "logic.gt",
      "args": [
        "$n.annualRentSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "cappedLegacyExempt",
      "op": "math.min",
      "args": [
        "$n.annualRentSen",
        "$p.legacyExemptSen"
      ]
    },
    {
      "id": "exemptSen",
      "op": "logic.if",
      "args": [
        "$n.isLegacy",
        "$n.cappedLegacyExempt",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "dutiableRawSen",
      "op": "math.sub",
      "args": [
        "$n.annualRentSen",
        "$n.exemptSen"
      ]
    },
    {
      "id": "dutiableSen",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.dutiableRawSen"
      ]
    },
    {
      "id": "blocks",
      "op": "math.divRound",
      "args": [
        "$n.dutiableSen",
        "$p.blockSen"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "currentRatePerBlockSen",
      "op": "lookup.exact",
      "args": [
        "$p.termRates",
        "$in.termKey"
      ],
      "field": "currentRateSen"
    },
    {
      "id": "legacyRatePerBlockSen",
      "op": "lookup.exact",
      "args": [
        "$p.termRates",
        "$in.termKey"
      ],
      "field": "legacyRateSen"
    },
    {
      "id": "ratePerBlockRawSen",
      "op": "logic.if",
      "args": [
        "$n.isLegacy",
        "$n.legacyRatePerBlockSen",
        "$n.currentRatePerBlockSen"
      ]
    },
    {
      "id": "ratePerBlockSen",
      "op": "math.add",
      "args": [
        "$n.ratePerBlockRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawBaseDutySen",
      "op": "math.mul",
      "args": [
        "$n.blocks",
        "$n.ratePerBlockSen"
      ]
    },
    {
      "id": "minInstrumentDutyBigSen",
      "op": "math.add",
      "args": [
        "$p.minInstrumentDutySen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "belowMinDuty",
      "op": "logic.lt",
      "args": [
        "$n.rawBaseDutySen",
        "$n.minInstrumentDutyBigSen"
      ]
    },
    {
      "id": "minDutyApplied",
      "op": "logic.and",
      "args": [
        "$n.isCurrent",
        "$n.hasPositiveRent",
        "$n.belowMinDuty"
      ]
    },
    {
      "id": "baseDutySen",
      "op": "logic.if",
      "args": [
        "$n.minDutyApplied",
        "$n.minInstrumentDutyBigSen",
        "$n.rawBaseDutySen"
      ]
    },
    {
      "id": "rawDuplicateDutySen",
      "op": "math.mul",
      "args": [
        "$in.duplicateCopies",
        "$p.duplicateCopyDutySen"
      ]
    },
    {
      "id": "duplicateDutySen",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveRent",
        "$n.rawDuplicateDutySen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalStampDutySen",
      "op": "math.add",
      "args": [
        "$n.baseDutySen",
        "$n.duplicateDutySen"
      ]
    },
    {
      "id": "lateLe3mPctSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.baseDutySen",
        {
          "int": "10"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "lateLe3mRawSen",
      "op": "math.max",
      "args": [
        "$p.lateLe3mMinSen",
        "$n.lateLe3mPctSen"
      ]
    },
    {
      "id": "latePenaltyLe3mSen",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveRent",
        "$n.lateLe3mRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "lateGt3mPctSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.baseDutySen",
        {
          "int": "20"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "lateGt3mRawSen",
      "op": "math.max",
      "args": [
        "$p.lateGt3mMinSen",
        "$n.lateGt3mPctSen"
      ]
    },
    {
      "id": "latePenaltyGt3mSen",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveRent",
        "$n.lateGt3mRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "securityDepositSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedRentSen",
        "$in.securityMonths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "advanceRentalSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedRentSen",
        "$in.advanceMonths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "utilityDepositSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedRentSen",
        "$in.utilityMonths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "secPlusAdvSen",
      "op": "math.add",
      "args": [
        "$n.securityDepositSen",
        "$n.advanceRentalSen"
      ]
    },
    {
      "id": "totalDepositAndRentSen",
      "op": "math.add",
      "args": [
        "$n.secPlusAdvSen",
        "$n.utilityDepositSen"
      ]
    },
    {
      "id": "refundableTotalSen",
      "op": "math.add",
      "args": [
        "$n.securityDepositSen",
        "$n.utilityDepositSen"
      ]
    },
    {
      "id": "advPlusStampSen",
      "op": "math.add",
      "args": [
        "$n.advanceRentalSen",
        "$n.totalStampDutySen"
      ]
    },
    {
      "id": "nonRefundableTotalSen",
      "op": "math.add",
      "args": [
        "$n.advPlusStampSen",
        "$n.checkedExtraFeesSen"
      ]
    },
    {
      "id": "totalMoveInCashSen",
      "op": "math.add",
      "args": [
        "$n.refundableTotalSen",
        "$n.nonRefundableTotalSen"
      ]
    }
  ],
  "outputs": [
    {
      "id": "isLegacy",
      "ref": "$n.isLegacy",
      "type": "boolean"
    },
    {
      "id": "annualRentSen",
      "ref": "$n.annualRentSen",
      "type": "money"
    },
    {
      "id": "exemptSen",
      "ref": "$n.exemptSen",
      "type": "money"
    },
    {
      "id": "dutiableSen",
      "ref": "$n.dutiableSen",
      "type": "money"
    },
    {
      "id": "blocks",
      "ref": "$n.blocks",
      "type": "integer"
    },
    {
      "id": "ratePerBlockSen",
      "ref": "$n.ratePerBlockSen",
      "type": "money"
    },
    {
      "id": "rawBaseDutySen",
      "ref": "$n.rawBaseDutySen",
      "type": "money"
    },
    {
      "id": "minDutyApplied",
      "ref": "$n.minDutyApplied",
      "type": "boolean"
    },
    {
      "id": "baseDutySen",
      "ref": "$n.baseDutySen",
      "type": "money"
    },
    {
      "id": "duplicateDutySen",
      "ref": "$n.duplicateDutySen",
      "type": "money"
    },
    {
      "id": "totalStampDutySen",
      "ref": "$n.totalStampDutySen",
      "type": "money"
    },
    {
      "id": "latePenaltyLe3mSen",
      "ref": "$n.latePenaltyLe3mSen",
      "type": "money"
    },
    {
      "id": "latePenaltyGt3mSen",
      "ref": "$n.latePenaltyGt3mSen",
      "type": "money"
    },
    {
      "id": "securityDepositSen",
      "ref": "$n.securityDepositSen",
      "type": "money"
    },
    {
      "id": "advanceRentalSen",
      "ref": "$n.advanceRentalSen",
      "type": "money"
    },
    {
      "id": "utilityDepositSen",
      "ref": "$n.utilityDepositSen",
      "type": "money"
    },
    {
      "id": "totalDepositAndRentSen",
      "ref": "$n.totalDepositAndRentSen",
      "type": "money"
    },
    {
      "id": "refundableTotalSen",
      "ref": "$n.refundableTotalSen",
      "type": "money"
    },
    {
      "id": "nonRefundableTotalSen",
      "ref": "$n.nonRefundableTotalSen",
      "type": "money"
    },
    {
      "id": "extraFeesSen",
      "ref": "$n.checkedExtraFeesSen",
      "type": "money"
    },
    {
      "id": "totalMoveInCashSen",
      "ref": "$n.totalMoveInCashSen",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi",
        "refs": [
          "totalMoveInCashSen",
          "totalStampDutySen"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "sheet"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "MY-LAW-CASE-1",
      "MY-LAW-CASE-2",
      "MY-LAW-CASE-3",
      "MY-LAW-CASE-4",
      "MY-LAW-CASE-5",
      "MY-CEIL-PENNY-200001",
      "MY-ZERO-RENT-WITH-DUPS",
      "MY-LEGACY-200-EXEMPT",
      "MY-LEGACY-2000-1TO3",
      "MY-LEGACY-DATE-RULE-2024",
      "MY-ODD-SEN-DEPOSIT-CONSERVATION",
      "MY-MAX-RENT-CAP"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
