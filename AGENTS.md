# Project Engineering Standards (niaasystems)
- **Frontend:** Vanilla semantic HTML5, modular CSS, clean ES6+ JavaScript inside `public/`.
- **Security (Turnstile):** Every public form or mutation endpoint MUST verify the Cloudflare Turnstile token server-side (`siteverify`) before touching D1.
- **Database (Cloudflare D1):** Use parameterized SQLite queries only (`stmt.bind(...)`). Write idempotent migrations.
- **Git & CI Guardrails:** Never push directly to `main`. Always work on `feat/`, `fix/`, or `chore/` branches, never read or commit `.env` or `.dev.vars`, and ensure `gitleaks` passes before opening a PR.
