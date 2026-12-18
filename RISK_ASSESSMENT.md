# Qualitative Risk Assessment Plan: Employee Management System

**Method:** 5×5 Likelihood–Impact matrix. Score = Likelihood (1–5) × Impact (1–5).
**Thresholds:** Low 1–4 · Medium 5–9 · High 10–15 · Critical 16–25.
Scores are the **inherent risk found in the starter template** (before our controls). Section 5 shows what remains afterwards.

## 1. Context & Asset Identification

| ID | Asset | Description | Sensitivity |
|----|-------|-------------|-------------|
| A1 | `ems-employees.phone` | Employee phone numbers (SPI) | High |
| A2 | `ems-employees.email` | Employee email addresses (SPI) | High |
| A3 | `ems-employees` other columns | Names (f/m/l/ext) | Medium |
| A4 | `ems-users` table | App accounts and the `is_admin` flag | High |
| A5 | Login / authentication flow | Supabase Auth, session token | High |
| A6 | Supabase REST API | `/rest/v1/*` reached with the anon key | High |
| A7 | Phone encryption key | `VITE_PHONE_ENC_KEY` | High |

No custom columns were added to `ems-employees`.

## 2. Threat & Vulnerability Analysis and 3. 5×5 Scoring

| # | Asset & Threat Scenario | L | I | Score | Rating & Action | Justification / Rationale |
|---|---|---|---|---|---|---|
| R1 | **A6/A1/A2**: Anyone with the public anon key reads all employees. The template's RLS policies are `using (true)` for `anon`. | 5 | 5 | 25 | **Critical**: fix immediately | The anon key ships in every browser bundle, so no skill is needed. Exposure of SPI is a privacy breach. *Control:* removed the public policies and revoked `anon`; only signed-in users can read. |
| R2 | **A3/A6**: Anonymous users insert, edit or delete employee records through the REST API (public write policies). | 5 | 5 | 25 | **Critical**: fix immediately | Same open access as R1 but with integrity and availability loss; data can be wiped. *Control:* write policies require `is_admin()`. |
| R3 | **A4**: A non-admin reaches the Users page or edits `ems-users`, for example to make themselves admin. | 4 | 4 | 16 | **Critical**: fix immediately | Privilege escalation gives full control. Hiding a menu item is not protection. *Control:* `AdminRoute` in the UI and admin-only RLS on `ems-users`. |
| R4 | **A5**: Anyone creates an account through open sign-up and becomes "authenticated". | 4 | 4 | 16 | **Critical**: fix immediately | Anonymous attackers could pass the "signed in" check. *Control:* disable "Allow new users to sign up" in Supabase Auth settings; users are created by an admin only. |
| R5 | **A1**: Phone numbers stored in plaintext; exposed by DB leak, backup leak or a mistaken policy. | 3 | 4 | 12 | **High**: fix within 30 days | Phone is SPI; this is the template's own example. *Control:* AES-256-GCM encryption before every insert and update; decrypted only for admins. |
| R6 | **A7**: Encryption key sits in the front-end bundle (`VITE_*`), so a determined user can extract it. | 4 | 3 | 12 | **High**: fix within 30 days | Encryption in the browser protects data at rest in the DB only, not against someone who obtains the key. *Mitigation:* key kept out of Git and set in Render env; *recommended next step:* move to Supabase Vault/pgcrypto or an Edge Function. |
| R7 | **A5**: Brute-force or credential-stuffing on the login form. | 3 | 4 | 12 | **High**: fix within 30 days | Login is internet-facing and employee passwords are often reused. *Control:* generic error message, 5-attempt/30-second client lockout, plus Supabase server-side auth rate limits. *Next:* MFA. |
| R8 | **A5**: Session token stolen by XSS (it is kept in `sessionStorage`). | 2 | 5 | 10 | **High**: fix within 30 days | React escapes output, so likelihood is low, but a stolen admin token gives full access. *Control:* sessionStorage (cleared on tab close), short token expiry with refresh, validated input. |
| R9 | **A1/A2**: A non-admin with a valid token calls the REST API directly and reads email/phone, because RLS cannot hide individual columns. | 3 | 4 | 12 | **High**: fix within 30 days | The UI hides the columns and the app never requests them for non-admins, but the API still allows `select=*`. Phone values would be ciphertext, which limits damage. *Next:* put email/phone behind an admin-only view. |
| R10 | **A3/A2/A1**: Unvalidated form input: malformed email, junk or script text, oversized values. | 3 | 3 | 9 | **Medium**: fix within 90 days | The REST API uses parameterised queries, so injection risk is small; the main harm is bad data and stored script text. *Control:* strict name, email and phone validation, length limits, trimming. |
| R11 | **A6**: No API rate limiting, so scraping or request floods could cause denial of service. | 3 | 3 | 9 | **Medium**: fix within 90 days | Supabase applies platform limits, but none are tuned for this app. *Next:* CDN or WAF limits and Supabase quotas. |
| R12 | **A1–A4**: No audit log of who viewed, changed or deleted records. | 3 | 3 | 9 | **Medium**: fix within 90 days | Without logs, misuse cannot be detected or investigated. *Next:* trigger-based audit table. |
| R13 | **A6**: `.env` or keys committed to GitHub. | 2 | 3 | 6 | **Medium**: fix within 90 days | The anon key is public by design and safe only with strong RLS (now in place). The encryption key is the one that must never be committed. `.env` is in `.gitignore`. |

## 4. Justification & Defense

**Why this plan.** The template is deliberately open: anyone with the anon key can do anything, and the login button only navigates to `/dashboard`. The biggest risks are therefore the ones where an *unauthenticated* person can reach SPI or change data (R1–R4). These are rated 5 for Likelihood because the key is public and the exploit is one HTTP request, and 4–5 for Impact because the data is personal and could be deleted. They are fixed first, at the database layer, because UI checks can be bypassed.

**Likelihood ratings.** 5 = trivially exploitable with public information. 4 = needs a small step (create an account, extract a key). 3 = needs targeted effort or specific conditions. 2 = needs an extra vulnerability (such as XSS) to exist first.

**Impact ratings.** 5 = full compromise or loss of all SPI. 4 = significant privacy breach or privilege escalation. 3 = limited data-quality or availability harm.

**Why these controls.** Authentication plus RLS stops anonymous access. Role checks done by the database (`is_admin()`) cannot be changed from the browser. Phone encryption protects SPI at rest. Validation protects data quality and reduces injection or XSS payloads. Each control targets a specific risk above.

## 5. Residual Risk After Controls

| # | Before | After (L×I) | Remaining gap |
|---|---|---|---|
| R1, R2 | 25 Critical | 2×5 = 10 High → 1×5 = 5 Medium once R9 is fixed | Needs a valid account |
| R3 | 16 Critical | 1×4 = 4 Low | |
| R4 | 16 Critical | 1×4 = 4 Low (if sign-up disabled) | Depends on the dashboard setting |
| R5 | 12 High | 2×3 = 6 Medium | Key is client-side (R6) |
| R6 | 12 High | 4×3 = 12 High | Needs server-side key handling |
| R7 | 12 High | 2×4 = 8 Medium | Add MFA |
| R9 | 12 High | 3×4 = 12 High | Needs an admin-only view |
