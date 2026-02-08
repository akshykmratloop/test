# MVNO Platform

## Overview
The MVNO Platform is a comprehensive Mobile Virtual Network Operator management system built with a full-stack JavaScript architecture. Its primary purpose is to streamline customer onboarding with KYC, manage real-time service usage, administer partner networks, reconcile payments, and generate multi-level reports. The platform aims to provide a robust solution for MVNOs to efficiently operate and scale their services globally, offering features like country-wise deployment and advanced analytics.

## User Preferences
The user prefers clear and concise communication. They expect the AI to prioritize tasks that directly contribute to the core functionalities of the MVNO platform. When making changes, the AI should always ensure data integrity and system stability, especially concerning financial and customer data. Detailed explanations are preferred for any significant architectural decisions or complex code implementations.

## System Architecture
The platform utilizes a modern full-stack JavaScript architecture. The frontend is built with **React, Vite, and TypeScript**, styled using **Tailwind CSS and shadcn/ui components** for a consistent and responsive user experience. **Recharts** is used for data visualization. The backend is powered by **Express.js** with **session-based authentication** using scrypt for password hashing. **PostgreSQL**, managed by **Drizzle ORM**, serves as the primary database, with `connect-pg-simple` handling session storage.

Key architectural decisions and features include:
- **Modular Project Structure**: Organized into `client/`, `server/`, and `shared/` directories for clear separation of concerns.
- **Multi-step Customer Onboarding**: Includes KYC document verification.
- **Real-time Usage Tracking**: Monitors data, voice, SMS, and international calls.
- **Partner Management**: Supports tiered commission structures and partner-specific branding (logo upload, color themes), API access, sub-user management, and an affiliate program with referral tracking.
- **Payment Reconciliation**: Features automated reminder workflows.
- **Multi-level Reporting**: Provides user, partner, and enterprise-level reports with date filtering.
- **Country-wise Deployment and Data Residency**: The system supports independent country launches, each with configurable settings (currency, tax engine, tax rate) and enforces data residency by storing country-specific data in its respective geographic region. A Country Launcher hub provides an overview of active markets and country-scoped dashboards with KPIs and configuration panels.
- **Authentication and Authorization**: Session-based authentication with role-based access control (admin, partner, customer). Includes Google and Microsoft OAuth.
- **Dynamic Plan Management**: Fully editable plans with CRUD operations, various plan types (Base, Top Up, Roaming), and advanced configuration options.
- **Order Management**: Tracks order status, sources, and pipeline stages, with analytical views on the dashboard.
- **Comprehensive Customer Detail Page**: A 3-column layout with tabbed views for customer summary, account details, number details, account history, payment details, and agent comments.
- **Dashboard Analytics**: Features KPI cards (Active Subscriptions, Conversion Rate, Open/Blocked Orders), recent activity timelines, top-selling plans, and SIM inventory tracking.
- **Configurable Settings**: A redesigned settings page with categorized configuration options for various aspects like Payments, Billing, Integrations, Branding, and CMS.
- **Content Management System (CMS)**: Visual block-based builder for website and app content. Website pages use a block editor (Hero, Features, Stats, Text, FAQ, Contact, Plans, CTA) with inline preview and "Preview in New Tab" as standalone HTML. App pages use a visual editor with phone frame mockup preview. Supports draft/test/production deployment pipeline, version control, raw JSON toggle for advanced users.

## External Dependencies
- **PostgreSQL**: Relational database for all persistent data.
- **Drizzle ORM**: TypeScript ORM for interacting with PostgreSQL.
- **connect-pg-simple**: PostgreSQL-backed session store.
- **CeraTax/Xero**: Tax engine integration for multi-country tax configuration.
- **Google OAuth**: Social login integration.
- **Microsoft OAuth**: Social login integration.
- **Flag-icons CSS**: For displaying country flags.
- **PayFast, Stripe, PayPal, Sandbox**: Payment gateway integrations.
- **Commbox**: Channel communication integration.
- **Google Address Validation**: Address validation service.
- **Zapier**: Workflow automation integration.
- **Google Analytics**: Web analytics service.