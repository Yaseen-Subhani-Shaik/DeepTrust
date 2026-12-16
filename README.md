# DeepTrust

DeepTrust (DeepGuard) is a web application for analyzing video content for potential deepfakes. It provides secure email/password authentication, video analysis, analysis history, and an administrator audit log.

## Features

- Email/password authentication through Supabase
- Protected dashboard and role-based administrator access
- Video upload and AI-assisted deepfake analysis
- Per-user analysis history
- Login audit logging
- Responsive React interface built with shadcn/ui and Tailwind CSS

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm
- A [Supabase](https://supabase.com/) project

## Local setup

1. Clone the repository and enter the project folder.

   ```sh
   git clone https://github.com/Yaseen-Subhani-Shaik/DeepTrust.git
   cd DeepTrust
   ```

2. Install dependencies.

   ```sh
   npm install
   ```

3. Create a `.env` file in the project root and add your Supabase project credentials. Find these in **Supabase Dashboard → Project Settings → API**.

   ```env
   VITE_SUPABASE_PROJECT_ID="your-project-id"
   VITE_SUPABASE_URL="https://your-project-id.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-or-publishable-key"
   ```

4. Apply the database migrations in `supabase/migrations` to your Supabase project. With the Supabase CLI installed and linked to the project, run:

   ```sh
   supabase db push
   ```

5. Deploy the `analyze-video` Edge Function and configure its required secrets in Supabase. The function requires a `LOVABLE_API_KEY` for AI analysis.

   ```sh
   supabase functions deploy analyze-video
   supabase secrets set LOVABLE_API_KEY="your-api-key"
   ```

6. Start the development server.

   ```sh
   npm run dev
   ```

   Open [http://localhost:8080](http://localhost:8080).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |

## Technology stack

- React 18 and TypeScript
- Vite
- Tailwind CSS and shadcn/ui
- Supabase Authentication, Postgres, Storage, and Edge Functions
- TanStack Query
- Vitest and Testing Library

## Production build

```sh
npm run build
```

Deploy the generated `dist` directory to any static hosting provider. Before deployment, set the same `VITE_SUPABASE_*` environment variables in the hosting provider's build configuration.

## Deploy on Vercel

1. Sign in to [Vercel](https://vercel.com) with GitHub and select **Add New → Project**.
2. Import the `Yaseen-Subhani-Shaik/DeepTrust` repository. Vercel detects Vite automatically.
3. Confirm the build settings:

   ```text
   Build Command: npm run build
   Output Directory: dist
   ```

4. In **Project Settings → Environment Variables**, add the following values from your Supabase project. Add them to the Production environment (and Preview if you use preview deployments).

   ```text
   VITE_SUPABASE_PROJECT_ID
   VITE_SUPABASE_URL
   VITE_SUPABASE_PUBLISHABLE_KEY
   ```

5. Select **Deploy**. Vercel provides a public `*.vercel.app` URL and deploys future pushes to `main` automatically.

6. In Supabase, open **Authentication → URL Configuration**, set the **Site URL** to your Vercel URL, and add that same URL to **Redirect URLs**. This is required for account-confirmation emails to return users to the live app.

> Do not add `LOVABLE_API_KEY` to Vercel. Keep it only in Supabase Edge Function secrets.

## Security notes

- Do not commit real API keys or private Supabase service-role keys.
- The publishable Supabase key is intended for client-side use; database access is protected by Supabase Row Level Security policies.
- Keep `LOVABLE_API_KEY` only in Supabase Edge Function secrets, never in the frontend `.env` file.
