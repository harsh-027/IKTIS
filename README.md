# IKTIS

IKTIS is a landlord-focused rent-management web application for tracking properties, rooms, tenants, monthly rent, manual payments, outstanding balances, and rental activity.

> IKTIS is the new project name replacing **Rentit**. Use IKTIS in new UI copy, documentation, repository descriptions, and branding.

## Planned technology

- **Frontend:** React with JavaScript, Vite, and Tailwind CSS
- **Backend:** Node.js with JavaScript and Express
- **Database:** MySQL
- **Database access:** Prisma ORM
- **Validation:** Zod
- **Authentication:** Secure server-managed authentication using HTTP-only cookies
- **Version control:** Git and GitHub


## Core workflow

1. A landlord creates an account and signs in securely (HTTP-only cookie session).
2. The landlord creates properties and rooms (tracking operational availability).
3. The landlord registers tenants and records room/tenancy assignments (occupancy is dynamically derived).
4. The landlord manually generates monthly rent charges (with idempotent bulk generation for a chosen month).
5. The landlord manually records full or partial payments in INR (₹), allocated FIFO or to specific charges.
6. The dashboard shows collected rent, outstanding balances, occupancy, and recent activity.

The first release does **not** include an online payment gateway, tenant marketplace, native mobile app, or complex accounting features.

## Documentation

- [`docs/01-PRD.md`](docs/01-PRD.md) — product vision and scope
- [`docs/02-REQUIREMENTS.md`](docs/02-REQUIREMENTS.md) — functional and non-functional requirements
- [`docs/03-UI-DESIGN.md`](docs/03-UI-DESIGN.md) — visual and interaction design rules
- [`docs/04-DATABASE-DESIGN.md`](docs/04-DATABASE-DESIGN.md) — proposed entities and relationships
- [`docs/05-ARCHITECTURE.md`](docs/05-ARCHITECTURE.md) — application structure and request flow

## Design references

Two user-provided references guide the interface:

- `DESIGN-apple.md`: Apple-inspired visual tokens, typography, spacing, surfaces, and layout.
- `SORRY-STEVE-apple-design-skill.pdf`: interaction and motion principles, accessibility, and testing guidance.

These are design references, not an indication that IKTIS is affiliated with or endorsed by Apple. Adapt the principles for a practical landlord dashboard rather than copying Apple's marketing pages literally.

## Development status

This repository starts with planning documents. The implementation, database schema, APIs, and deployment configuration must be created and tested in later milestones.

## Temporarily disabled features

- **Password recovery:** The password-recovery implementation remains in the codebase, but its Sign In page link is temporarily hidden until a verified email-sending domain is available. The existing recovery files and backend endpoints are retained for later re-enablement.

Password recovery is disabled by default. To re-enable it after configuring Resend, set `PASSWORD_RECOVERY_ENABLED=true` together with `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.

### Google Sign-In status

Google authentication is currently at the **backend implemented, frontend integration staged but disabled** milestone.

- The backend `/api/auth/google` endpoint verifies Google ID tokens with `google-auth-library` and creates the existing HTTP-only IKTIS session.
- Google account identity storage and the Prisma migration for the unique Google `sub` identifier are implemented.
- The official Google Identity Services button is wired into the login and registration pages, but it is disabled by default with `VITE_GOOGLE_AUTH_ENABLED=false`.
- Google Sign-In must remain disabled until a Google Cloud Web Client ID is configured and end-to-end testing is completed.

To continue this feature later, configure the same Web Client ID in `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_WEB_CLIENT_ID`, set `VITE_GOOGLE_AUTH_ENABLED=true`, apply the Prisma migration, restart the frontend/backend, and test valid tokens, invalid tokens, account conflicts, session creation, and existing password authentication.

## Local setup (to be completed during implementation)

The final setup commands will be documented after the root scripts, frontend, backend, Prisma schema, and environment variables are implemented. Never commit real `.env` files or secrets.
