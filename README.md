# MY Tenancy Stamp & Deposit

An offline-first calculator for **Malaysia Tenancy Agreement Stamp Duty** (Stamp Act 1949, First Schedule Item 49(a) & Finance Act 2024 / LHDN SDSAS 2026) and standard **2 + 1 + 0.5** residential move-in deposits.

## Features

- **2025–2026 LHDN Stamp Duty Schedule**: Calculates duty per RM 250 (or part thereof) of annual rent (`≤ 1 yr`: RM 1, `1–3 yr`: RM 3, `3–5 yr`: RM 5, `> 5 yr`: RM 7), enforcing the RM 10 minimum instrument duty (Section 36CB) and configurable duplicate copies (RM 10 each).
- **Pre-2025 Legacy Comparison Toggle**: Collapsible option to switch to the pre-2025 schedule (RM 2,400 annual exemption + RM 1 / RM 2 / RM 4 per RM 250) for older agreements.
- **2 + 1 + 0.5 Deposit Breakdown**: Computes 2 months security deposit (refundable), 1 month advance rental (first month), 0.5 month utility deposit (refundable), and optional access card / admin fees in exact integer *sen*.
- **30-Day LHDN Stamping Deadline**: Optional signing date calculates the exact 30-day stamping deadline using UTC calendar math.
- **A4 Print Sheet & Bilingual Offline Mode**: Prints a clean single-page A4 breakdown with landlord/tenant signature lines from any tab, works 100% offline, and supports Bahasa Melayu (`ms`) and English (`en`).

> **Disclaimer**: For local estimation reference only. Not formal legal, conveyancing, or tax advice. Verify final figures on LHDN Malaysia's STAMPS portal (`hasil.gov.my`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/my-tenancy-stamp/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes work completely offline. With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
