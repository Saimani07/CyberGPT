# GPTClone — Production-Grade ChatGPT Clone

A full-stack, production-ready ChatGPT clone built with Next.js 14, TypeScript, Tailwind CSS, Prisma, and OpenAI. Features real-time streaming, persistent chat history, full authentication, and a pixel-perfect dark UI.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| State | Zustand |
| Backend | Next.js API Routes (Edge + Node) |
| Database | PostgreSQL via Prisma ORM |
| Auth | NextAuth v4 (JWT + Credentials + Google OAuth) |
| AI | OpenAI API (SSE streaming) |
| Deployment | Vercel + Neon/Supabase |

---

## Features

- **Real-time streaming** — Token-by-token SSE streaming with abort/stop
- **Persistent chat history** — Full PostgreSQL storage with Prisma
- **Auth** — Email/password signup + optional Google OAuth
- **Multi-model support** — Switch between GPT-4o, GPT-4o mini, GPT-3.5 Turbo
- **Markdown rendering** — Full GFM markdown with syntax-highlighted code blocks
- **Chat management** — Create, rename, pin, delete, search chats
- **Token tracking** — Per-message and per-user token usage stored
- **Rate limiting** — Per-user request limiting on streaming and API routes
- **Optimistic UI** — Messages appear instantly before server confirmation
- **Responsive** — Mobile-first with collapsible sidebar
- **Dark mode** — ChatGPT-accurate dark theme by default
- **Keyboard shortcuts** — Enter to send, Shift+Enter for newline, Esc to abort

---

## Project Structure

```
gptclone/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx          # Login page
│   │   └── register/page.tsx       # Registration page
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Protected layout (auth guard)
│   │   ├── page.tsx                # Home / welcome screen
│   │   └── chat/[chatId]/page.tsx  # Individual chat view
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts  # NextAuth handler
│   │   │   └── register/route.ts       # User registration
│   │   └── chats/
│   │       ├── route.ts                # List + create chats
│   │       └── [chatId]/
│   │           ├── route.ts            # Get, update, delete chat
│   │           ├── messages/route.ts   # Message CRUD
│   │           └── stream/route.ts     # OpenAI SSE stream (Edge)
│   ├── globals.css
│   ├── layout.tsx
│   └── not-found.tsx
├── components/
│   ├── chat/
│   │   ├── chat-header.tsx         # Model selector + toggle
│   │   ├── chat-input.tsx          # Textarea input with send/stop
│   │   ├── chat-view.tsx           # Main chat container
│   │   ├── message-item.tsx        # Single message with markdown
│   │   ├── message-list.tsx        # Scrollable message list
│   │   ├── typing-indicator.tsx    # Animated typing dots
│   │   └── welcome-screen.tsx      # Empty state with suggestions
│   ├── sidebar/
│   │   ├── dashboard-shell.tsx     # Layout wrapper with sidebar
│   │   └── sidebar.tsx             # Chat list, search, user menu
│   └── shared/
│       └── providers.tsx           # SessionProvider + Toaster
├── lib/
│   ├── ai/openai.ts                # OpenAI client + stream utils
│   ├── auth/
│   │   ├── auth-options.ts         # NextAuth configuration
│   │   └── get-session.ts          # Server-side session helpers
│   ├── db/prisma.ts                # Prisma singleton client
│   ├── hooks/use-chat-stream.ts    # Core streaming hook
│   ├── store/chat-store.ts         # Zustand global store
│   └── utils/
│       ├── helpers.ts              # cn(), formatters, groupByDate
│       └── rate-limit.ts           # In-memory rate limiter
├── prisma/
│   ├── schema.prisma               # DB schema (User, Chat, Message)
│   └── seed.ts                     # Demo data seed script
├── types/
│   ├── index.ts                    # All shared TypeScript types
│   └── next-auth.d.ts              # NextAuth type augmentation
├── .env.example                    # Environment variable template
├── next.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── vercel.json
```

---

## Local Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or hosted)
- OpenAI API key

### Step 1 — Clone and install

```bash
git clone <your-repo-url> gptclone
cd gptclone
npm install
```

### Step 2 — Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Required
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."          # same as DATABASE_URL if not using pgBouncer
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="http://localhost:3000"
OPENAI_API_KEY="sk-proj-..."
```

### Step 3 — Set up the database

```bash
# Push schema to database
npm run db:push

# Generate Prisma client
npm run db:generate

# (Optional) Seed demo data
npm run db:seed
```

### Step 4 — Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

If you ran the seed, log in with:
- **Email:** `demo@example.com`
- **Password:** `password123`

---

## Database Setup Options

### Option A — Neon (Recommended, free tier)

1. Create account at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the **Connection string** (pooled) → `DATABASE_URL`
4. Copy the **Direct connection** string → `DIRECT_URL`

### Option B — Supabase

1. Create project at [supabase.com](https://supabase.com)
2. Go to Settings → Database
3. Copy **URI** (Transaction mode, port 6543) → `DATABASE_URL`
4. Copy **URI** (Session mode, port 5432) → `DIRECT_URL`

### Option C — Local PostgreSQL

```bash
# macOS
brew install postgresql@16
brew services start postgresql@16
createdb gptclone

# DATABASE_URL = postgresql://localhost:5432/gptclone
# DIRECT_URL = postgresql://localhost:5432/gptclone
```

---

## Deploying to Vercel

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/gptclone
git push -u origin main
```

### Step 2 — Import to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Set **Framework Preset** to `Next.js`

### Step 3 — Add Environment Variables

In Vercel dashboard → Settings → Environment Variables, add:

| Key | Value |
|---|---|
| `DATABASE_URL` | Your Neon/Supabase pooled URL |
| `DIRECT_URL` | Your Neon/Supabase direct URL |
| `NEXTAUTH_SECRET` | Random 32-byte base64 string |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` |
| `OPENAI_API_KEY` | Your OpenAI API key |

### Step 4 — Override build command

In Vercel → Settings → Build & Development:
- **Build Command:** `npx prisma generate && next build`

### Step 5 — Deploy

Click **Deploy**. Vercel will build, run `prisma generate`, and deploy.

After first deploy, run migrations via Neon/Supabase dashboard or:

```bash
# One-time from local, pointing at production DB
DATABASE_URL="<your-prod-url>" npx prisma db push
```

---

## Google OAuth Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable **Google+ API**
4. Create OAuth 2.0 credentials:
   - **Authorized redirect URIs:** `https://your-app.vercel.app/api/auth/callback/google`
5. Add to environment:
   ```
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```

---

## Prisma Commands Reference

```bash
# Push schema changes to DB (dev)
npm run db:push

# Create and apply a migration (prod-safe)
npm run db:migrate

# Regenerate Prisma client after schema changes
npm run db:generate

# Open Prisma Studio (GUI for DB)
npm run db:studio

# Seed demo data
npm run db:seed
```

---

## Architecture Notes

### Streaming Flow

```
Client sends message
  → POST /api/chats/:id/stream (Edge runtime)
  → Verifies auth + rate limit
  → Fetches chat + messages from DB
  → Opens OpenAI streaming connection
  → Tees the stream (client copy + capture copy)
  → Pipes SSE events to client response
  → Background: reads capture stream, saves assistant message to DB
  → Client receives tokens, updates Zustand store in real-time
  → On "done" event: finalizes message, updates sidebar
```

### Why Edge Runtime for Streaming?

The `/stream` route uses `export const runtime = "edge"` for:
- Minimal cold start latency
- No serverless function timeout limits for long streams
- Globally distributed closer to users

Other routes use Node.js runtime for Prisma compatibility.

### Rate Limiting

The current implementation uses in-memory rate limiting (suitable for single-instance). For production at scale, replace with [Upstash Redis](https://upstash.com):

```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(20, "1 m"),
});
```

---

## Extending the App

### Add message editing

1. Add `PATCH /api/chats/:chatId/messages/:messageId` route
2. Add edit button + inline input in `MessageItem`
3. On save: update DB, truncate subsequent messages, re-stream

### Add chat folders/projects

1. Add `Folder` model to Prisma schema
2. Add `folderId` FK to `Chat`
3. Group sidebar items by folder

### Add file/image uploads

1. Set up Vercel Blob or S3
2. Add file upload to `ChatInput`
3. Pass image URLs in OpenAI message content

### Add usage dashboard

1. Query `user.totalTokensUsed` + per-chat token sums
2. Create `/settings` page with usage charts

---

## Security Checklist

- ✅ OpenAI API key is server-only (never in client bundle)
- ✅ All API routes verify session ownership before DB queries
- ✅ User can only access their own chats (userId check)
- ✅ Input sanitized + length-limited before OpenAI
- ✅ Rate limiting on streaming and auth endpoints
- ✅ bcrypt with 12 rounds for password hashing
- ✅ SQL injection impossible (Prisma parameterized queries)
- ✅ CSRF protection via NextAuth
- ✅ Cascade deletes prevent orphaned messages

---

## License

MIT — use freely for personal and commercial projects.
