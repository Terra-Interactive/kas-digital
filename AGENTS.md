## Development

Start the dev server in background mode:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.

Before finishing a change, run `npm run check` and `npm run build:artifact`; both should finish without errors.

## Conventions

- Interface text is Bahasa Indonesia, in sentence case.
- Everything read from storage is text: pass it through `esc()` (src/scripts/format.ts) before it joins an HTML string. Only `https://` links become `<a href>`.
- Payer and payee names (`pihak`) stay in `tx`, which anggota cannot read. The summary is built from `verif` only; never copy `pihak` into it. Approving does copy the receipt (`bukti`, `buktiType`, `link`) into `verif` on purpose: anggota open it under Lihat nota on the RAB page.
- No `alert`, `confirm` or `prompt`: use `toast`, `confirmBox` and `askReason` from src/scripts/ui.ts.
- Built files go to `dist/assets/` (a Claude artifact reserves names starting with `_`).

## Documentation

Full documentation: https://docs.astro.build
