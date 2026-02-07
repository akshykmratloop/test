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
- Multi-country configuration with CeraTax/Xero tax engine integration
- Light/dark theme toggle
- Role-based access control (admin, partner, customer)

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

## Recent Changes
- 2026-02-07: Initial full implementation of all features
