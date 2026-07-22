# 🎨 Craft & Contour

> **Handcrafted Creations. Beautiful Transformations.**

Craft & Contour is a modern, AI-ready e-commerce platform designed for selling premium handmade products and managing professional makeup services.

This project is built as a scalable, production-ready platform consisting of:

* Responsive Website
* Cross-platform Mobile Application (Android & iOS)
* FastAPI Backend
* Admin Dashboard
* AI-ready Architecture
* Business Automation
* Cloud-native Deployment

---

# Project Vision

Craft & Contour aims to become a premium artisan lifestyle brand that combines handcrafted creativity with professional beauty services.

Our long-term vision is to build a platform where customers can:

* Browse handmade products
* Purchase online
* Book makeup services
* Track orders
* Receive personalized recommendations
* Enjoy an exceptional shopping experience

---

# Core Business Modules

## E-Commerce

* Product Catalog
* Categories
* Product Search
* Filters
* Wishlist
* Shopping Cart
* Checkout
* Payments
* Order Tracking

## Makeup Services

* Appointment Booking
* Service Packages
* Calendar Management
* Booking History
* Customer Notes

## Customer Portal

* Registration
* Login
* Profile Management
* Address Book
* Order History
* Wishlist
* Reviews

## Admin Portal

* Dashboard
* Product Management
* Inventory Management
* Orders
* Customers
* Appointments
* Coupons
* Reports
* Analytics
* Notifications

---

# Technology Stack

## Frontend

* Next.js
* React
* Tailwind CSS

## Mobile

* Flutter

Supports:

* Android
* iOS

## Backend

* Python
* FastAPI

## Database

* PostgreSQL

## Authentication

* JWT
* Google Login
* Apple Login (Future)

## Storage

* Cloud Object Storage

## Deployment

* Docker
* GitHub
* CI/CD (Future)

---

# Project Structure

```text
craft-contour/

├── admin/
├── backend/
├── database/
├── docs/
├── frontend/
├── mobile/
├── scripts/
├── .github/
├── Claude.md
└── docs/README.md
```

---

# Documentation

All project documentation lives inside the **docs/** directory.

Start here:

* **[SRS.md](SRS.md)** — authoritative source for scope, functional/non-functional requirements, business rules, user stories, and architecture.
* **[AI_DEVELOPMENT_HANDBOOK.md](AI_DEVELOPMENT_HANDBOOK.md)** — golden rules, git workflow, coding standards, security checklist, definition of done.

Reference docs (linked from the SRS, kept separate because they change independently):

* **[API.md](API.md)** — endpoint contract
* **[Database.md](Database.md)** — table-level schema
* **[BrandGuide.md](BrandGuide.md)** — visual/tone system
* **[Roadmap.md](Roadmap.md)** — phased delivery plan
* **[Deployment.md](Deployment.md)** — environments and pipeline

Short index pages (superseded by the SRS, kept as stable entry points): [Vision.md](Vision.md) · [Requirements.md](Requirements.md) · [Architecture.md](Architecture.md) · [UserStories.md](UserStories.md)

Always update documentation whenever implementing new functionality.

---

# Development Principles

This project follows these principles:

* Modular Architecture
* Clean Code
* Production Ready
* Mobile First
* API First
* Security First
* AI Ready
* Performance Optimized

---

# Coding Philosophy

* Build one feature at a time.
* Never over-engineer.
* Write reusable code.
* Keep modules independent.
* Avoid unnecessary dependencies.
* Prefer readability over cleverness.
* Write maintainable software.

---

# Development Workflow

Each feature follows this lifecycle:

1. Define requirements
2. Design architecture
3. Design database
4. Design API
5. Implement backend
6. Implement frontend
7. Implement mobile
8. Test
9. Update documentation
10. Commit changes

---

# Branch Strategy

Main Branch

* `main`

Development Branch

* `development`

Feature Branches

* `feature/authentication`
* `feature/products`
* `feature/orders`
* `feature/payment`
* `feature/mobile`
* `feature/admin`
* `feature/appointments` (Phase 9)

---

# Coding Standards

Follow the standards defined in [AI_DEVELOPMENT_HANDBOOK.md §6](AI_DEVELOPMENT_HANDBOOK.md#6-coding-standards).

---

# UI Design

Design Style:

**Modern Artisan Luxury with Soft Botanical Elements**

Primary Colors

* Ivory
* Warm Beige
* Dusty Rose
* Sage Green
* Matte Gold
* Charcoal

Design Principles

* Elegant
* Premium
* Minimal
* Warm
* Accessible
* Responsive

---

# AI Features (Future)

The architecture is designed to support future AI capabilities.

Planned modules include:

* AI Shopping Assistant
* AI Product Recommendations
* AI Search
* AI Image Search
* AI Image Generator
* AI Makeup Consultation
* AI Customer Support
* AI Analytics
* AI Marketing Assistant

---

# Business Automation (Future)

Automated workflows include:

* Order confirmation
* Invoice generation
* Payment confirmation
* Inventory updates
* Email notifications
* WhatsApp notifications
* Shipping label generation
* Order tracking

---

# Security

The application follows security best practices.

* JWT Authentication
* Password Hashing
* Input Validation
* Role-Based Authorization
* Secure Environment Variables
* HTTPS in Production

---

# Performance Goals

* Fast page loads
* Optimized database queries
* Responsive UI
* Lazy image loading
* Efficient API responses
* Scalable architecture

---

# Project Status

Phases 1–8 complete (foundation, auth, database, admin dashboard, products, orders/cart, payments, notifications). See [Roadmap.md](Roadmap.md) for full phase status.

Current Phase: 9 — Appointments (makeup services)

Upcoming Milestones:

* Appointments
* Reviews
* Analytics & Reports
* Mobile Apps
* AI-Ready Hooks

---

# Contributing

Development should follow:

1. Read the relevant documentation in the `docs/` folder.
2. Implement only the requested feature.
3. Keep changes focused and minimal.
4. Update documentation for any behavior changes.
5. Test before committing.

---

# Claude Code Guidelines

Before implementing any feature:

* Read only the required documentation.
* Modify only the necessary files.
* Avoid rewriting unrelated code.
* Keep responses concise.
* Produce production-ready code.
* Ask for clarification when requirements are ambiguous.

---

# License

This project is proprietary and intended for the exclusive use of the Craft & Contour team unless otherwise specified.

---

# Long-Term Vision

Craft & Contour is designed as more than an online store. It is intended to evolve into a complete digital platform for handmade products, personalized beauty services, customer engagement, AI-powered shopping experiences, and business automation while maintaining a premium, elegant, and customer-first brand experience.
