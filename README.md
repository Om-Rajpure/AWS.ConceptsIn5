# ConceptsIn5 AWS Learning Hub

> **Learn visually. Listen anytime. Practise confidently.**

A responsive, free-first AWS learning platform focused on **AWS Certified Cloud Practitioner (CLF-C02)** and foundational cloud architecture.

## Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + approved ConceptsIn5 design tokens
- **Icons:** Lucide (`lucide-react`)
- **Backend / Database / Auth / Storage:** Supabase (PostgreSQL + RLS, Auth, Storage)
- **Validation:** Zod
- **Testing:** Vitest, React Testing Library, Playwright

## Getting Started

1. Copy `.env.example` to `.env.local` and supply your non-production Supabase credentials when connecting backend features.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Run the development server:
   ```bash
   pnpm dev
   ```
4. Run checks:
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   ```

## Editorial & Content Policy

- Private lecture source files remain local editorial references and are excluded from version control.
- All published lessons, diagrams, and practice questions must be original ConceptsIn5 material verified against official AWS documentation.
