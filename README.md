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
5. In Supabase Authentication → Users, create the shop administrator. Disable public sign-ups in Authentication settings.
6. Copy the new user's UUID. In SQL Editor run:
   `insert into public.admin_users (user_id) values ('YOUR-AUTH-USER-UUID');`
7. Copy `.env.example` to `.env.local` and set the Supabase Project URL, publishable/anon key, and WhatsApp number (country code + number, digits only).
8. Run `npm install && npm run dev`.

## Admin
Open `/admin` and sign in using the administrator created in Supabase. There is deliberately no customer signup or public admin registration. Only user IDs explicitly inserted into `admin_users` can manage products and categories.

## WhatsApp checkout
Set `VITE_WHATSAPP_NUMBER` to the shop's WhatsApp number, including country code and without +, spaces or dashes. Checkout opens WhatsApp with the cart summary; the customer reviews and sends the message.

## Product images
The SQL creates a public `product-images` bucket for displaying product images. Upload, update and delete operations are restricted to authorized admins by Storage policies.

## Deploy
Deploy the Vite app to Vercel, Netlify or Cloudflare Pages. Add the same environment variables in the hosting dashboard. Configure SPA fallback/rewrite to `index.html` so `/admin` works on refresh.

## Security notes
- Never put a Supabase service-role or secret key in frontend environment variables.
- Keep RLS enabled. The SQL policies authorize admin operations by checking `admin_users`, not editable user metadata.
- Disable public sign-ups; create admin users from the Supabase dashboard and explicitly allowlist their UUIDs.
- WhatsApp checkout is a handoff to WhatsApp, not automatic payment processing or a confirmed order record.