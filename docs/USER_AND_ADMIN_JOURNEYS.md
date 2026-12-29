# Degepe Social Marketplace — User & Admin Journeys

## User Journey

1. **Discover**: Visitor lands on Homepage, inspects Global Daily / Weekly / Monthly / All-Time Top 3 podiums and Top 50 lists, filters by category/platform/country, checks transparent "Sponsored" disclosures.
2. **Account**: User registers with email/password, receives OTP verification notice, confirms email, signs in with secure HTTP-only session.
3. **Submit Listing ("Promote Your Profile")**: Selects platform, enters public URL (validated & normalized), title, description, primary category, subcategory, country, language, logo/avatar, private contact email, and ownership confirmation. Saves as `DRAFT` or submits directly to `PENDING_REVIEW`.
4. **Moderation Wait**: Pending listing is visible only to the owner and moderators; never shown in public search or leaderboards.
5. **Approval Notification**: Admin approves listing (or rejects with explicit reason so user can edit and resubmit).
6. **Choose Competition & Bid**: Owner selects **one specific competition** (`DAILY`, `WEEKLY`, `MONTHLY`, or `ALL_TIME`), sees the exact USD bid requirement to enter or overtake a competitor, generates a checkout quote with FX snapshot.
7. **Checkout & Webhook Confirmation**: User reviews USD base amount, local currency total, conversion rate, fees, taxes, and refund terms, completes payment. Signed webhook atomically credits the bid and updates rankings.
8. **Ongoing Management**: User monitors ranks in `/dashboard`, toggles Watchlist alerts, inspects immutable bid & payment history, downloads invoices, manages consent/privacy requests.

## Admin / Moderator Journey

1. **Secure Sign-In**: Admin signs in with RBAC role (`SUPER_ADMIN`, `MODERATOR`, `FINANCE`, `SUPPORT`) and 2FA-ready verification.
2. **Overview KPIs**: Reviews total users, pending approvals, active competitions, gross/net revenue, refunds, chargebacks, and top countries/platforms.
3. **Moderation Queue**: Inspects pending listings, runs automated domain/URL screening, approves, rejects (with required reason), or suspends (blocking new bids).
4. **Platform & Category Directory**: Adds/edits/reorders/disables platforms and categories directly in DB without code deploys.
5. **Payments & Disputes**: Audits immutable `financial_ledger`, processes refunds/partial refunds, tracks chargebacks and risk events.
6. **Governance & Compliance**: Manages restricted countries, blocked domains, cookie/privacy requests, feature flags, announcements, and reviews `admin_audit_logs`.
