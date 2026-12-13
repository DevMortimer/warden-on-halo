# Project rules
- Keep recorded fixtures and receipt values unchanged during presentation reviews, so copy edits cannot alter experimental evidence.
- Endpoint requests are opt-in client-side calls with a request preview, streaming where supported, cancellation, and editable replies; retain earlier text on failure to prevent destructive retries.
- Shared choice controls use the design-system Button and semantic CSS tokens, so keyboard and visual states stay consistent.
- Type sizes use rem-based Tailwind steps with a 12px floor, so text follows the reader's browser font size.
- Direction-dependent spacing and alignment use logical utilities (ms/me/ps/pe, text-start, border-s); physical sides only for chart geometry and overrides of ui/ primitives.
- Controls keep the global :focus-visible outline from styles.css; never replace it per component, so every focus stop looks the same.
- Scrollable code or table boxes carry tabIndex 0, role region and a name, so the keyboard can scroll them.
