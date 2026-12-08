# Supabase Setup & First-Admin Bootstrap Guide

This operational guide covers setting up a Supabase project for **ConceptsIn5 AWS Learning Hub**, applying the schema and RLS migrations, configuring Auth redirects, and safely bootstrapping your first administrator account.

> **Security Policy:** Never commit `.env.local`, never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`, and never create hardcoded default admin passwords in source code or seeds.

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` for local development (or set these in your hosting environment for staging/production):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- When `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is omitted, the application runs in **graceful local preview mode** without crashing.
- `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only (`getServerEnv()` throws if invoked in browser code).

---

## 2. Apply Ordered Migrations (`001` through `010`)

Execute the SQL migrations in exact numeric order via the Supabase CLI or Supabase SQL Editor:

1. `supabase/migrations/001_foundation.sql`
2. `supabase/migrations/002_identity.sql`
3. `supabase/migrations/003_learning_structure.sql`
4. `supabase/migrations/004_content.sql`
5. `supabase/migrations/005_question_bank.sql`
6. `supabase/migrations/006_assessments.sql`
7. `supabase/migrations/007_learner_data.sql`
8. `supabase/migrations/008_assets_editorial.sql`
9. `supabase/migrations/009_rls_policies.sql`
10. `supabase/migrations/010_guided_labs.sql`

After applying all migrations, verify Row Level Security isolation using:

- `supabase/tests/rls_verification.sql`

Confirm that:
- `on_auth_user_created` trigger exists on `auth.users` (creates `profiles` and grants `'learner'` role automatically on signup).
- RLS is enabled on every public table (`concepts`, `concept_versions`, `profiles`, `user_roles`, `concept_progress`, `bookmarks`, `practice_sessions`, etc.).

---

## 3. Configure Supabase Authentication

In **Supabase Dashboard → Authentication → URL Configuration**:

1. Set **Site URL** to match `NEXT_PUBLIC_SITE_URL` (e.g., `http://localhost:3000` for local dev or your canonical HTTPS domain in staging/production).
2. Add **Redirect URLs** allowed for PKCE email verification and password recovery callbacks:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/callback?next=/auth/reset-password`
   - Plus your deployed staging/production equivalents (`https://<domain>/auth/callback` and `https://<domain>/auth/callback?next=/auth/reset-password`).
3. **Email Confirmation Setting:**
   - If **Confirm email** is enabled (recommended for staging/production), users receive a verification link pointing to `/auth/callback`, which exchanges the auth `code` for a server session cookie.
   - If **Confirm email** is disabled for local dev convenience, sign-up immediately signs in and redirects to `/dashboard`.

---

## 4. Secure First-Admin Bootstrap Procedure

Every user who signs up receives only the `learner` role via `public.handle_new_user()`.  
Do **not** create default shared admin accounts or seed fixed admin passwords.

To promote the initial platform owner/maintainer safely:

1. **Create the user through standard Auth signup:**
   - Sign up via `/auth/sign-up` (or invite/create the specific owner email via **Supabase Dashboard → Authentication → Users**).
   - Verify their email address if email confirmation is enabled.

2. **Grant the `admin` role in SQL Editor (privileged owner session only):**

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where lower(email) = lower('owner@example.com')
on conflict (user_id, role) do nothing;
```

*(Optionally also assign `'publisher'` or `'editor'` if you want separate explicit entries, though `'admin'` satisfies all editorial checks via `is_editor_or_above()`, `is_publisher_or_above()`, and `is_admin()`.)*

3. **Verify the assignment:**

```sql
select u.email, r.role, r.created_at
from public.user_roles r
join auth.users u on u.id = r.user_id
where lower(u.email) = lower('owner@example.com');
```

4. **Sign out and sign back in** at `/auth/sign-in`, then visit `/admin` to verify access.

---

## 5. Assigning Additional Editorial Roles (`editor` / `publisher`)

Once the first administrator is active:
- Assign `editor` only to content authors who draft/edit concepts and submit versions for review (editors cannot publish directly).
- Assign `publisher` to reviewers authorized to approve, request changes, reject, or publish reviewed versions.
- Keep `user_roles` changes auditable and avoid granting `admin` when `editor` or `publisher` is sufficient.
