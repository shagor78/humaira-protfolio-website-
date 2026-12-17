# Personal Portfolio & Admin Studio

A full-stack, PostgreSQL-backed personal portfolio website and secure admin publishing studio built with React, TypeScript, Tailwind CSS v4, Express, Drizzle ORM, and Firebase Authentication.

## Features

- **Public Portfolio**: Image-free editorial design tailored for a School Teacher & Freelance Graphic Designer, featuring animated role typing, About & Career Objective, expandable Experience and Education timelines, categorized Skills with proficiency bars, searchable & multi-tag filterable Projects with full case study pages, Markdown Essays & Reflections, validated Contact Form, and downloadable/printable PDF Resume.
- **Secure Admin Studio (`/admin`)**:
  - Protected by Firebase Google Sign-In (`firebase-admin` token verification) and `scrypt`-hashed email/password login with first-run claim setup and sliding-window rate limiting.
  - Real PostgreSQL analytics dashboard (14-day view trends, top projects, top articles, unread messages).
  - Complete CRUD for Profile & PDF Resume uploads, Projects, Essays (with live split Markdown editor & preview), Skills & Categories, Experiences & Education ordering, and Contact Message Inbox.
- **Responsive & Accessible**: Light and Dark themes (OS preference + persistent toggle), keyboard accessible controls, and zero horizontal overflow across mobile, tablet, laptop, and desktop.

## Database Schema (`src/db/schema.ts`)

PostgreSQL tables managed via Drizzle ORM:

1. `admin_users`
2. `profile_settings`
3. `social_links`
4. `experiences`
5. `education`
6. `skill_categories`
7. `skills`
8. `projects`
9. `project_images`
10. `blog_categories`
11. `blog_posts`
12. `contact_messages`
13. `page_views`
14. `project_views`
15. `blog_views`

## Environment Variables

AI Studio automatically injects `APP_URL` and the Cloud SQL `SQL_*` connection parameters at runtime. No manual `.env` secrets are required to run or deploy the app—session signing automatically generates a secure in-memory key if `SESSION_SECRET` is unset, `GITHUB_TOKEN` is optional for higher GitHub API rate limits, and `/admin` uses either Google Sign-In or the built-in first-run password setup. Never commit real secrets to the repository.

## Installation & Development

```bash
npm install
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
npm run dev
```

## Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

## Admin Setup

1. Navigate to `/admin`.
2. On first run, complete the **First-Run Setup** form to create your administrator password (or sign in with Google if your email matches `ADMIN_EMAIL`).
3. Update your profile details, upload your portrait and custom PDF resume, and manage all portfolio content from the dashboard.
