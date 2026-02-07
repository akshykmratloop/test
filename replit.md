# MVNO Platform

## Overview
A comprehensive Mobile Virtual Network Operator (MVNO) management platform built with a fullstack JavaScript architecture. The platform handles customer onboarding with KYC verification, real-time usage tracking, partner management, payment reconciliation, and multi-level reporting.

## Architecture
- **Frontend**: React + Vite + TypeScript with Tailwind CSS and shadcn/ui components
- **Backend**: Express.js with session-based authentication (scrypt password hashing)
- **Database**: PostgreSQL via Drizzle ORM
- **Session Store**: connect-pg-simple (PostgreSQL-backed sessions)
- **Charts**: Recharts for data visualization
- **Routing**: wouter (frontend), Express (backend)

## Project Structure
```
client/src/
  pages/          - All route pages (dashboard, customers, kyc, plans, usage, partners, commissions, payments, reconciliation, reminders, reports, countries, onboarding, settings, login)
  components/     - app-sidebar, theme-toggle, ObjectUploader, ui/
  hooks/          - use-toast, use-upload, use-mobile
  lib/            - auth, theme, queryClient
server/
  index.ts        - Express server entry
  routes.ts       - All API endpoints + auth middleware
  storage.ts      - DatabaseStorage class implementing IStorage interface
  seed.ts         - Database seeding with realistic UK/AU test data
  db.ts           - Drizzle + pg Pool setup
  replit_integrations/  - Object storage integration
shared/
  schema.ts       - Drizzle schema with all tables + Zod schemas + types
```

## Key Features
- Multi-step customer onboarding with KYC document verification
- Real-time usage tracking (data, voice, SMS, international calls)
- Partner management with tiered commission structures
- Payment reconciliation and automated reminder workflows
- Multi-level reporting (user, partner, enterprise) with date filters
- Country-wise deployment with Country Launcher hub and per-country dashboards
- Multi-country configuration with CeraTax/Xero tax engine integration
- Google and Microsoft OAuth social login options
- Light/dark theme toggle
- Role-based access control (admin, partner, customer)
- User Management page (admin only) with role assignment and active/inactive toggling

## Country-wise Deployment
- Country Launcher page (`/countries`) shows card-based UI with active/inactive markets
- Each country card displays KPIs: customer count, revenue, partner count, plan count
- Country Dashboard (`/country/:code`) shows country-scoped stats, charts, config panel, quick links
- Storage methods accept optional `countryCode` parameter for filtering
- API endpoints: `/api/countries/summary`, `/api/dashboard/stats/:countryCode`
- Countries can be launched/deactivated independently with settings (currency, tax engine, tax rate)

## Authentication
- Session-based auth with scrypt password hashing
- Default admin: username `admin`, password `admin123`
- Default customers: `james_smith`, `emma_wilson`, `sarah_jones`, `liam_brown`, `olivia_taylor` (password: `customer123`)
- Default partners: `techconnect`, `mobilehub` (password: `partner123`)

## Database
- PostgreSQL with Drizzle ORM
- Tables: users, partners, kyc_records, plans, subscriptions, usage_records, payments, payment_reminders, countries
- Schema push: `npm run db:push`
- Auto-seeds on first startup

## Data Residency Architecture
- Countries table includes dataRegion, dataCenter, complianceFramework fields
- Each country stores data in its own geographic region (e.g., eu-west-2 for UK, ap-southeast-2 for AU)
- Dashboard shows federated architecture banner when viewing all countries (aggregation layer)
- Dashboard shows data residency banner when viewing specific country
- Country dashboard shows full Data Residency & Compliance section
- Country Launcher page shows Data Residency Architecture overview with federated data model explanation

## Recent Changes
- 2026-02-07: Initial full implementation of all features
- 2026-02-07: Added Country Launcher hub with card-based UI and country-scoped dashboards
- 2026-02-07: Added Google/Microsoft OAuth social login buttons
- 2026-02-07: Added country flag icons (flag-icons CSS) to dashboard country filter dropdown
- 2026-02-07: Added date filter to dashboard with Lifetime/This Month presets and custom date range picker
- 2026-02-07: Backend /api/dashboard/stats now supports startDate and endDate query params for date filtering
- 2026-02-07: Added data residency architecture with per-country data center, region, and compliance framework fields
- 2026-02-07: Federated data architecture banners on main dashboard and country dashboards
- 2026-02-07: Added Global Travel SIM as a new market (code: GL) with multi-region data residency and GSMA/ITU compliance
- 2026-02-07: Added 3 travel-specific plans (Travel Lite, Travel Plus, Travel Unlimited) for the Global Travel SIM
- 2026-02-07: UI shows Plane icon and "Multi-Region" badge for Global Travel SIM across all pages
- 2026-02-07: Added password visibility toggle (Eye/EyeOff) on login and registration forms
- 2026-02-07: Added SIM Inventory section to dashboard analytics with eSIM and pSIM stock tracking (available, allocated, damaged counts with progress bars)
- 2026-02-07: Added sim_inventory table for per-country eSIM/pSIM stock management
- 2026-02-07: Added User Management page (/user-management) with role management, active/inactive toggle, search, and role filter cards
- 2026-02-07: Made Plans page fully dynamic/editable with CRUD operations, plan type tabs (Base Plan, Top Up, Roaming), create/edit dialog with advanced fields (validity, auto-renew, setup fee, throttle speed, hotspot, carrier network, roaming zones, FUP policy, features), and admin-only management
- 2026-02-07: Added Partner API system with REST API endpoints, API key management (hashed storage, prefix-based identification), and external partner integration
- 2026-02-07: Added partner_api_keys, partner_sub_users, payment_links tables; extended partners with apiEnabled/webhookUrl, users with parentPartnerId, payments with paidByPartnerId/paymentLinkId
- 2026-02-07: Partners page now supports edit dialog, API access toggle, API key generation/revocation, sub-user management (admin/billing/viewer roles), payment link creation, and pay-on-behalf
- 2026-02-07: Added Partner API documentation page (/partner-api) with endpoint reference, authentication guide, and webhook documentation
- 2026-02-07: Added admin impersonation (Switch to Partner Mode) with session-based partner view and dismissible banner
- 2026-02-07: External Partner REST API endpoints: GET /api/v1/partner/me, /api/v1/partner/customers, /api/v1/partner/plans (x-api-key auth)
- 2026-02-07: Added partner branding features: logo upload (via object storage) and color theme picker with preset swatches and hex input
- 2026-02-07: Partners table shows logo/avatar with brand color, detail dialog has Branding tab as default with logo upload, color picker, preview panel
- 2026-02-07: Added Affiliate Program page (/affiliates) with partner affiliate links, referral tracking, and performance metrics
- 2026-02-07: Each partner has a unique affiliate code and shareable link (e.g., /refer/TECHCON1)
- 2026-02-07: Added affiliate_referrals table tracking clicks, signups, subscriptions, and conversions with revenue attribution
- 2026-02-07: Affiliate page shows summary metrics (active affiliates, clicks, conversions, revenue), partner link table with copy/regenerate actions, and referral detail dialog
- 2026-02-07: Improved Partner Mode (admin impersonation): sidebar now shows partner menu only, header shows partner name, data is fully scoped to the impersonated partner across all endpoints (dashboard, customers, commissions, payments, reports), country filter and data residency banners hidden in partner mode, auto-navigates to partner dashboard on enter/exit
- 2026-02-07: Added Partner Profile page (/partner-profile or "/" for partners): left panel (name, logo, email, phone), center QR code with affiliate referral link, address section, tabbed details (Tax, Bank, Contract) with editable fields and versioned document upload
- 2026-02-07: Partners table extended with address fields, tax details (taxId, taxRegNo), bank details (bankName, accountName, accountNumber, sortCode, swift, iban), contract dates (contractStart, contractEnd)
- 2026-02-07: Added partner_documents table for versioned document uploads with category (tax, bank, contract, other), preserving old documents with date marks
- 2026-02-07: Added public referral page (/refer/:code) with partner-branded KYC registration form, QR code links to this page
- 2026-02-07: Partner profile PATCH endpoint uses strict field allowlist to prevent privilege escalation
- 2026-02-07: Sidebar partner menu renamed "Dashboard" to "My Profile" with Building2 icon
- 2026-02-07: Added domain and brandColor fields to countries table for country-specific affiliate links
- 2026-02-07: Country settings dialog (admin) now includes domain and QR/brand color configuration
- 2026-02-07: Country dashboard config section shows domain and brand color; country launcher cards show domain
- 2026-02-07: Partner profile affiliate section now shows per-country QR codes grid, each using country's domain for link and country's brandColor for QR styling
- 2026-02-07: Seeded country domains: mvno.co.uk (GB), mvno.com.au (AU), mvno.us (US), mvno.in (IN), travel.mvno.com (GL)
- 2026-02-07: Added qrInitials and qrInitialsColor fields to countries table for admin-configurable QR code centre text
- 2026-02-07: Partner profile QR codes now display country initials (e.g. UK, AU, USA, IN, Travel) at the centre with white background
- 2026-02-07: Country settings dialog and add-country dialog include QR Initials text and color inputs
- 2026-02-07: Country dashboard config section shows QR Initials with preview
- 2026-02-07: Seeded QR initials: UK (GB), AU (AU), USA (US), IN (IN), Travel (GL) all with white (#ffffff) text color
- 2026-02-07: Added orderStatus (pending/processing/completed/failed/cancelled) and portType (new/port_in/port_out) fields to subscriptions table
- 2026-02-07: Dashboard now shows Order Analytics card with: orders by plan type (Base/Top Up/Roaming), by plan mode (Weekly/Monthly/Quarterly/etc.), porting stats (Port-In/Port-Out/New Lines), and order status breakdown
- 2026-02-07: Order analytics respects dashboard date filters and country/partner scoping
- 2026-02-07: Added order_sources and order_pipeline_stages tables for admin-definable order sources and sales pipeline stages
- 2026-02-07: Added orderSourceId and pipelineStageId nullable FK fields to subscriptions table
- 2026-02-07: Seeded default order sources (Web, In-Store, Online, Affiliate) and pipeline stages (Lead, Booked, Conversion, Payment) with colors
- 2026-02-07: Dashboard Order Summary section with pie chart (source distribution), bar chart (orders by date), and pipeline funnel visualization
- 2026-02-07: Order Summary respects all dashboard filters (date range, country, partner scoping)
- 2026-02-07: Settings page admin section for managing order sources (add/edit/delete/toggle) and pipeline stages (add/edit/delete/toggle with color picker)
- 2026-02-07: Pipeline stages are separate from orderStatus enum to distinguish business sales funnel from system order state
- 2026-02-07: Added comprehensive Customer Detail page (/customers/:id) with 3-column layout inspired by professional MVNO dashboards
- 2026-02-07: Customer detail includes 6 tabbed views: Customer Summary, Account Details, Number Details, Account History, Payment Details, Agent Comments
- 2026-02-07: Customer Summary tab shows customer details, billing info, KYC status, and overview stats
- 2026-02-07: Number Details tab shows subscription info with SIM details, bundle usage progress bars (data/voice/SMS), services list
- 2026-02-07: Account History tab shows timeline of events from subscriptions, payments, and usage records
- 2026-02-07: Payment Details tab shows summary cards (total paid/pending/transactions) and payment history table
- 2026-02-07: Agent Comments tab with comment input placeholder for support ticket logging
- 2026-02-07: GET /api/customers/:id endpoint with role-based access control (customer/partner/admin scoping)
- 2026-02-07: Dashboard: Added Active Subscriptions, Conversion Rate, Open Orders (with sparkline), Blocked Orders (with sparkline) KPI cards
- 2026-02-07: Dashboard: Added "My Recent Activity" timeline feed with real payment, KYC, and customer registration events
- 2026-02-07: Dashboard: Added "Top 5 Selling Plans" table with plan name, type, revenue, orders, and performance %
- 2026-02-07: Settings page redesigned with card-based category grid (12 categories: Payment, Billing, Tax, E-SIM, Language & Region, Login & Authentication, Branding, Users and Groups, Integrations, Lines of Business, Customer Journeys, Customer Care)
- 2026-02-07: Settings page has search bar for filtering categories, clickable cards navigate to sub-pages or inline detail sections
- 2026-02-07: Added Integrations page (/integrations) with categorized integration cards (Payment Processor, Channel Communication, Address Validation, Workflow Automation, Analytics)
- 2026-02-07: Integrations include PayFast, Stripe, PayPal, Sandbox, Commbox, Google Address Validation, Zapier, Google Analytics with Activate/Manage toggle
