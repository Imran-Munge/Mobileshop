# Mahadev Mobile Accessories

A responsive mobile-accessories storefront with guest shopping, WhatsApp checkout, a protected admin dashboard, Supabase Auth, Postgres and Storage.

## Stack
- React + TypeScript + Vite
- Supabase Database, Auth and Storage
- WhatsApp click-to-chat checkout

## Setup
1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install`.
3. Create a Supabase project at https://supabase.com.
4. Open Supabase SQL Editor and run `supabase/schema.sql`.
5. In Supabase Authentication → Users, create a Supabase Auth user with the email `Mahadevmobileaccessories04@gmail.com`. Disable public sign-ups in Authentication settings.
6. Copy the new user's UUID. In SQL Editor run:
   `insert into public.admin_users (user_id) values ('YOUR-AUTH-USER-UUID');`
7. Copy `.env.example` to `.env.local` and set the Supabase Project URL, publishable/anon key, WhatsApp number and admin email. The configured shop WhatsApp number is `919044448721`; the only accepted admin email is `Mahadevmobileaccessories04@gmail.com`.
8. Run `npm install && npm run dev`.

## Admin
Open `/admin` and sign in using the administrator created in Supabase. There is deliberately no customer signup or public admin registration. The admin login additionally checks the exact configured email `Mahadevmobileaccessories04@gmail.com`. The matching user's UUID must also be inserted into `admin_users` to manage products and categories.

## WhatsApp checkout
Set `VITE_WHATSAPP_NUMBER` to the shop's WhatsApp number, including country code and without +, spaces or dashes. Checkout opens WhatsApp with the cart summary; the customer reviews and sends the message.

## Product images
The SQL creates a public `product-images` bucket for displaying product images. Upload, update and delete operations are restricted to authorized admins by Storage policies.

## Deploy

Deploy the Vite app to Netlify or another static host. Add the environment variables from `.env.example` in the hosting dashboard and trigger a fresh build after changing them.

### Netlify

- Set `VITE_USE_SUPABASE_PROXY=false`. The browser will call Supabase directly using the public anon/publishable key.
- The Supabase proxy is opt-in and must only be enabled when the host has a compatible `/api/sb` endpoint. The `api/sb.ts` file is a Vercel-style handler, not a Netlify Function.
- Keep the SPA fallback in `public/_redirects` so routes such as `/admin` load on refresh. With proxying disabled, Supabase requests do not use the Netlify `/api/sb` route.

## Security notes
- Never put a Supabase service-role or secret key in frontend environment variables.
- Keep RLS enabled. The SQL policies authorize admin operations by checking `admin_users`, not editable user metadata.
- Disable public sign-ups; create admin users from the Supabase dashboard and explicitly allowlist their UUIDs.
- WhatsApp checkout is a handoff to WhatsApp, not automatic payment processing or a confirmed order record.