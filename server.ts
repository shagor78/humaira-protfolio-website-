import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import * as dotenv from 'dotenv';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  adminUsers,
  blogCategories,
  blogPosts,
  contactMessages,
  education,
  experiences,
  pageViews,
  profileSettings,
  projectImages,
  projects,
  skillCategories,
  skills,
  socialLinks,
} from './src/db/schema.ts';
import {
  getAdminAnalyticsData,
  getBlogPostBySlug,
  getProjectBySlug,
  getPublicPortfolioData,
} from './src/db/queries.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  hashIp,
  hashPassword,
  signAdminSessionToken,
  timingSafeCompareStrings,
  verifyPassword,
} from './src/lib/auth-crypto.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { createRateLimiter, requireAdmin, type AdminRequest } from './src/middleware/auth.ts';
import {
  buildResumePdfBytes,
  calculateReadingTime,
  clampProficiency,
  sanitizeUrl,
  slugify,
} from './src/utils/portfolio.ts';

dotenv.config();

const PORT = Number(process.env['PORT'] || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_PDF_MIME = new Set(['application/pdf']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext) ? ext : '';
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype) || ALLOWED_PDF_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: JPG, PNG, WebP, or PDF.'));
    }
  },
});

const authLimiter = createRateLimiter({
  keyPrefix: 'auth',
  maxRequests: 12,
  windowMs: 15 * 60 * 1000,
});

const contactLimiter = createRateLimiter({
  keyPrefix: 'contact',
  maxRequests: 6,
  windowMs: 15 * 60 * 1000,
});

interface GitHubCacheEntry {
  expiresAt: number;
  payload: unknown;
}
const githubCache = new Map<string, GitHubCacheEntry>();

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Safely serve uploaded images & resumes with strict directory confinement
  app.get('/uploads/:filename', (req, res) => {
    const raw = req.params.filename || '';
    if (!/^[a-zA-Z0-9._-]+$/.test(raw)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, raw);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolved);
  });

  // ---------------------------------------------------------------------------
  // Public Portfolio, Blog, Resume & Analytics APIs
  // ---------------------------------------------------------------------------

  app.get('/api/portfolio', async (_req, res) => {
    try {
      const data = await getPublicPortfolioData();
      res.json(data);
    } catch (error) {
      console.error('GET /api/portfolio error:', error);
      res.status(500).json({ error: 'Unable to load portfolio data right now.' });
    }
  });

  app.get('/api/projects/:slug', async (req, res) => {
    try {
      const track = req.query['track'] !== '0';
      const project = await getProjectBySlug(req.params.slug, track);
      if (!project) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json({ project });
    } catch (error) {
      console.error('GET /api/projects/:slug error:', error);
      res.status(500).json({ error: 'Unable to load project details.' });
    }
  });

  app.get('/api/blog/:slug', async (req, res) => {
    try {
      const track = req.query['track'] !== '0';
      const result = await getBlogPostBySlug(req.params.slug, track);
      if (!result) {
        res.status(404).json({ error: 'Article not found' });
        return;
      }
      res.json(result);
    } catch (error) {
      console.error('GET /api/blog/:slug error:', error);
      res.status(500).json({ error: 'Unable to load article.' });
    }
  });

  app.post('/api/analytics/pageview', async (req, res) => {
    const schema = z.object({
      path: z.string().trim().min(1).max(200),
      referrer: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid pageview payload' });
      return;
    }
    try {
      await ensureSeeded();
      await db.insert(pageViews).values({
        path: parsed.data.path,
        referrer: parsed.data.referrer ?? '',
        userAgent: (req.headers['user-agent'] || '').slice(0, 200),
      });
      res.status(201).json({ ok: true });
    } catch (error) {
      console.error('POST /api/analytics/pageview error:', error);
      res.status(500).json({ error: 'Failed to record pageview' });
    }
  });

  app.post('/api/contact', contactLimiter, async (req, res) => {
    const contactSchema = z.object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
      email: z.string().trim().email('Please provide a valid email address').max(160),
      subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(160),
      message: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
      website: z.string().max(120).optional(), // honeypot
    });

    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid contact submission.',
      });
      return;
    }

    // Honeypot triggered -> pretend success without storing spam
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      res.status(201).json({ ok: true, message: 'Message received.' });
      return;
    }

    try {
      await ensureSeeded();
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      await db.insert(contactMessages).values({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        ipHash: hashIp(ip),
      });
      res.status(201).json({ ok: true, message: 'Thank you—your message has been saved.' });
    } catch (error) {
      console.error('POST /api/contact error:', error);
      res.status(500).json({ error: 'Failed to send your message. Please try again.' });
    }
  });

  app.get('/api/resume/download', async (req, res) => {
    try {
      const data = await getPublicPortfolioData();
      const profile = data.profile;
      const safeName = (profile.resumeFilename || 'Resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
      const isInline = req.query['inline'] === '1';
      const disposition = isInline ? 'inline' : 'attachment';

      // If admin uploaded a custom PDF inside /uploads/, serve that exact file
      if (profile.resumePdfUrl.startsWith('/uploads/')) {
        const fileName = path.basename(profile.resumePdfUrl);
        const resolved = path.resolve(UPLOADS_DIR, fileName);
        if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
          res.sendFile(resolved);
          return;
        }
      }

      // Otherwise generate a clean live PDF directly from PostgreSQL resume tables
      const pdfBytes = buildResumePdfBytes({
        fullName: profile.fullName,
        designation: profile.designation,
        email: profile.email,
        phone: profile.phone,
        location: profile.location,
        careerObjective: profile.careerObjective,
        experiences: data.experiences,
        education: data.education,
        skills: [],
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
      res.send(Buffer.from(pdfBytes));
    } catch (error) {
      console.error('GET /api/resume/download error:', error);
      res.status(500).json({ error: 'Unable to generate resume PDF.' });
    }
  });

  app.get('/api/github', async (_req, res) => {
    try {
      await ensureSeeded();
      const [profileRow] = await db.select().from(profileSettings).limit(1);
      const username = (profileRow?.githubUsername || '').trim();
      if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        res.json({
          configured: false,
          username: '',
          profile: null,
          repos: [],
        });
        return;
      }

      const cached = githubCache.get(username.toLowerCase());
      if (cached && Date.now() < cached.expiresAt) {
        res.json(cached.payload);
        return;
      }

      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Portfolio-Showcase-App',
      };
      const ghToken = process.env['GITHUB_TOKEN']?.trim();
      if (ghToken) {
        headers['Authorization'] = `Bearer ${ghToken}`;
      }

      const encodedUser = encodeURIComponent(username);
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodedUser}`, { headers }),
        fetch(`https://api.github.com/users/${encodedUser}/repos?sort=updated&per_page=6`, {
          headers,
        }),
      ]);

      if (!userRes.ok) {
        const msg =
          userRes.status === 403 || userRes.status === 429
            ? 'GitHub API rate limit reached. Try again later.'
            : 'GitHub profile could not be loaded.';
        res.json({
          configured: true,
          username,
          profile: null,
          repos: [],
          error: msg,
        });
        return;
      }

      const ghUser = (await userRes.json()) as Record<string, unknown>;
      const ghRepos = reposRes.ok ? ((await reposRes.json()) as Array<Record<string, unknown>>) : [];

      const payload = {
        configured: true,
        username,
        profile: {
          login: String(ghUser.login ?? username),
          name: String(ghUser.name ?? username),
          bio: String(ghUser.bio ?? ''),
          avatarUrl: String(ghUser.avatar_url ?? ''),
          htmlUrl: String(ghUser.html_url ?? `https://github.com/${encodedUser}`),
          publicRepos: Number(ghUser.public_repos ?? 0),
          followers: Number(ghUser.followers ?? 0),
          following: Number(ghUser.following ?? 0),
          location: String(ghUser.location ?? ''),
        },
        repos: ghRepos.map((r) => ({
          id: Number(r.id ?? 0),
          name: String(r.name ?? ''),
          description: String(r.description ?? ''),
          htmlUrl: String(r.html_url ?? ''),
          homepage: String(r.homepage ?? ''),
          language: String(r.language ?? ''),
          stargazersCount: Number(r.stargazers_count ?? 0),
          forksCount: Number(r.forks_count ?? 0),
          updatedAt: String(r.updated_at ?? ''),
        })),
      };

      githubCache.set(username.toLowerCase(), {
        expiresAt: Date.now() + 10 * 60 * 1000,
        payload,
      });

      res.json(payload);
    } catch (error) {
      console.error('GET /api/github error:', error);
      res.json({
        configured: true,
        username: '',
        profile: null,
        repos: [],
        error: 'Unable to reach GitHub right now.',
      });
    }
  });

  app.get('/robots.txt', (_req, res) => {
    const baseUrl = (process.env['APP_URL'] || '').replace(/\/$/, '');
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml` : '',
    ]
      .filter(Boolean)
      .join('\n');
    res.type('text/plain').send(lines);
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const data = await getPublicPortfolioData();
      const origin =
        (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const urls = [
        `${origin}/`,
        `${origin}/blog`,
        `${origin}/resume`,
        ...data.projects.map((p) => `${origin}/projects/${encodeURIComponent(p.slug)}`),
        ...data.blogPosts.map((b) => `${origin}/blog/${encodeURIComponent(b.slug)}`),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      console.error('GET /sitemap.xml error:', error);
      res.status(500).send('');
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Authentication APIs
  // ---------------------------------------------------------------------------

  app.get('/api/admin/auth/status', async (_req, res) => {
    try {
      await ensureSeeded();
      const admins = await db
        .select({ id: adminUsers.id, passwordHash: adminUsers.passwordHash })
        .from(adminUsers);
      const hasPasswordAdmin = admins.some((a) => Boolean(a.passwordHash));
      const hasEnvPasscode = Boolean(process.env['ADMIN_PASSCODE']?.trim());
      res.json({
        hasClaimedAdmin: hasPasswordAdmin,
        hasEnvPasscode,
        firebaseEnabled: true,
      });
    } catch (error) {
      console.error('GET /api/admin/auth/status error:', error);
      res.status(500).json({ error: 'Unable to check admin auth status.' });
    }
  });

  app.post('/api/admin/auth/claim', authLimiter, async (req, res) => {
    const claimSchema = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(160),
      password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    });
    const parsed = claimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields' });
      return;
    }

    if (process.env['ADMIN_PASSCODE']?.trim()) {
      res.status(409).json({
        error: 'Admin passcode is managed by server environment secrets. Use Sign In.',
      });
      return;
    }

    try {
      const existingAdmins = await db
        .select({ id: adminUsers.id, passwordHash: adminUsers.passwordHash })
        .from(adminUsers);

      if (existingAdmins.some((a) => Boolean(a.passwordHash))) {
        res.status(409).json({ error: 'Admin account is already claimed. Please sign in.' });
        return;
      }

      const normalizedEmail = parsed.data.email.toLowerCase();
      const pwHash = hashPassword(parsed.data.password);

      const [admin] = await db
        .insert(adminUsers)
        .values({
          email: normalizedEmail,
          name: parsed.data.name,
          passwordHash: pwHash,
          role: 'admin',
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: {
            name: parsed.data.name,
            passwordHash: pwHash,
            lastLoginAt: new Date(),
          },
        })
        .returning({
          id: adminUsers.id,
          email: adminUsers.email,
          name: adminUsers.name,
          role: adminUsers.role,
        });

      const token = signAdminSessionToken({
        adminId: admin.id,
        email: admin.email,
        name: admin.name,
      });

      res.status(201).json({ token, admin });
    } catch (error) {
      console.error('POST /api/admin/auth/claim error:', error);
      res.status(500).json({ error: 'Unable to claim admin account.' });
    }
  });

  app.post('/api/admin/auth/login', authLimiter, async (req, res) => {
    const loginSchema = z.object({
      email: z.string().trim().min(2, 'Username or email is required').max(160),
      password: z.string().min(1, 'Password is required').max(128),
    });
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Username/email and password are required.' });
      return;
    }

    const normalizedIdentifier = parsed.data.email.toLowerCase();
    const envPasscode = process.env['ADMIN_PASSCODE']?.trim();

    try {
      const [found] = await db
        .select()
        .from(adminUsers)
        .where(sql`LOWER(${adminUsers.email}) = ${normalizedIdentifier}`)
        .limit(1);

      if (found?.passwordHash) {
        if (!verifyPassword(parsed.data.password, found.passwordHash)) {
          res.status(401).json({ error: 'Invalid username or password.' });
          return;
        }

        await db
          .update(adminUsers)
          .set({ lastLoginAt: new Date() })
          .where(eq(adminUsers.id, found.id));

        const token = signAdminSessionToken({
          adminId: found.id,
          email: found.email,
          name: found.name,
        });

        res.json({
          token,
          admin: { id: found.id, email: found.email, name: found.name, role: found.role },
        });
        return;
      }

      if (envPasscode && timingSafeCompareStrings(parsed.data.password, envPasscode)) {
        const [admin] = await db
          .insert(adminUsers)
          .values({
            email: normalizedIdentifier,
            name: 'Portfolio Admin',
            role: 'admin',
            lastLoginAt: new Date(),
          })
          .onConflictDoUpdate({
            target: adminUsers.email,
            set: { lastLoginAt: new Date() },
          })
          .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
          });

        const token = signAdminSessionToken({
          adminId: admin.id,
          email: admin.email,
          name: admin.name,
        });
        res.json({ token, admin });
        return;
      }

      res.status(401).json({ error: 'Invalid username or password.' });
    } catch (error) {
      console.error('POST /api/admin/auth/login error:', error);
      res.status(500).json({ error: 'Sign-in failed. Please try again.' });
    }
  });

  app.post('/api/admin/auth/google', authLimiter, async (req, res) => {
    const schema = z.object({ idToken: z.string().min(10) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing Firebase ID token.' });
      return;
    }

    try {
      const decoded = await adminAuth.verifyIdToken(parsed.data.idToken);
      const email = (decoded.email || '').toLowerCase();
      if (!email) {
        res.status(403).json({ error: 'Google account has no verified email.' });
        return;
      }

      const ownerEmail = (process.env['ADMIN_EMAIL'] || 'shagorxxaa@gmail.com').toLowerCase();
      const existingAdmins = await db.select().from(adminUsers);
      const matched = existingAdmins.find(
        (a) => a.uid === decoded.uid || a.email.toLowerCase() === email,
      );

      if (!matched && email !== ownerEmail && existingAdmins.length > 0) {
        res.status(403).json({
          error: 'This Google account is not authorized as an administrator.',
        });
        return;
      }

      const [admin] = await db
        .insert(adminUsers)
        .values({
          uid: decoded.uid,
          email,
          name: decoded.name || email.split('@')[0],
          role: 'admin',
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: {
            uid: decoded.uid,
            name: decoded.name || matched?.name || email.split('@')[0],
            lastLoginAt: new Date(),
          },
        })
        .returning({
          id: adminUsers.id,
          email: adminUsers.email,
          name: adminUsers.name,
          role: adminUsers.role,
        });

      res.json({ admin });
    } catch (error) {
      console.error('POST /api/admin/auth/google error:', error);
      res.status(401).json({ error: 'Google verification failed.' });
    }
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AdminRequest, res) => {
    res.json({ admin: req.admin });
  });

  app.put('/api/admin/auth/password', requireAdmin, async (req: AdminRequest, res) => {
    const schema = z.object({
      newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password' });
      return;
    }
    try {
      const pwHash = hashPassword(parsed.data.newPassword);
      await db
        .update(adminUsers)
        .set({ passwordHash: pwHash })
        .where(eq(adminUsers.id, req.admin!.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('PUT /api/admin/auth/password error:', error);
      res.status(500).json({ error: 'Failed to update admin password.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Studio CRUD & Analytics Routes
  // ---------------------------------------------------------------------------

  app.get('/api/admin/overview', requireAdmin, async (_req: AdminRequest, res) => {
    try {
      const [portfolio, analytics, allPosts, messages] = await Promise.all([
        getPublicPortfolioData(),
        getAdminAnalyticsData(),
        db.select().from(blogPosts).orderBy(desc(blogPosts.updatedAt)),
        db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)),
      ]);

      const catMap = new Map(portfolio.blogCategories.map((c) => [c.id, c]));

      res.json({
        portfolio: {
          ...portfolio,
          blogPosts: allPosts.map((p) => ({
            ...p,
            categoryName: p.categoryId ? catMap.get(p.categoryId)?.name ?? null : null,
            categorySlug: p.categoryId ? catMap.get(p.categoryId)?.slug ?? null : null,
            viewCount: 0,
          })),
        },
        analytics,
        messages: messages.map(({ ipHash: _ignored, ...rest }) => rest),
      });
    } catch (error) {
      console.error('GET /api/admin/overview error:', error);
      res.status(500).json({ error: 'Unable to load admin overview.' });
    }
  });

  app.post('/api/admin/upload', requireAdmin, (req: AdminRequest, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Upload failed' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }
      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });
    });
  });

  app.post('/api/admin/resume', requireAdmin, (req: AdminRequest, res) => {
    upload.single('file')(req, res, async (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Resume upload failed' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF file to upload.' });
        return;
      }
      if (!ALLOWED_PDF_MIME.has(req.file.mimetype)) {
        const wrongPath = path.resolve(UPLOADS_DIR, req.file.filename);
        if (fs.existsSync(wrongPath)) fs.unlinkSync(wrongPath);
        res.status(400).json({ error: 'Only PDF files are allowed for the resume.' });
        return;
      }

      try {
        const [existing] = await db.select().from(profileSettings).limit(1);
        if (!existing) {
          res.status(404).json({ error: 'Profile record not initialized' });
          return;
        }

        if (existing.resumePdfUrl.startsWith('/uploads/')) {
          const oldResolved = path.resolve(UPLOADS_DIR, path.basename(existing.resumePdfUrl));
          if (oldResolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldResolved)) {
            fs.unlinkSync(oldResolved);
          }
        }

        const newUrl = `/uploads/${req.file.filename}`;
        const newFilename = req.file.originalname || 'Resume.pdf';

        const [updated] = await db
          .update(profileSettings)
          .set({
            resumePdfUrl: newUrl,
            resumeFilename: newFilename,
            updatedAt: new Date(),
          })
          .where(eq(profileSettings.id, existing.id))
          .returning();

        res.status(201).json({ profile: updated, url: newUrl, filename: newFilename });
      } catch (error) {
        console.error('POST /api/admin/resume error:', error);
        res.status(500).json({ error: 'Failed to save uploaded resume.' });
      }
    });
  });

  app.delete('/api/admin/resume', requireAdmin, async (_req: AdminRequest, res) => {
    try {
      const [existing] = await db.select().from(profileSettings).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Profile record not initialized' });
        return;
      }

      if (existing.resumePdfUrl.startsWith('/uploads/')) {
        const oldResolved = path.resolve(UPLOADS_DIR, path.basename(existing.resumePdfUrl));
        if (oldResolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldResolved)) {
          fs.unlinkSync(oldResolved);
        }
      }

      const defaultFilename = `${existing.fullName.replace(/[^a-zA-Z0-9]+/g, '_')}_Resume.pdf`;
      const [updated] = await db
        .update(profileSettings)
        .set({
          resumePdfUrl: '/api/resume/download',
          resumeFilename: defaultFilename,
          updatedAt: new Date(),
        })
        .where(eq(profileSettings.id, existing.id))
        .returning();

      res.json({ profile: updated });
    } catch (error) {
      console.error('DELETE /api/admin/resume error:', error);
      res.status(500).json({ error: 'Failed to remove uploaded resume.' });
    }
  });

  app.put('/api/admin/profile', requireAdmin, async (req: AdminRequest, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120),
      designation: z.string().trim().min(2).max(160),
      tagline: z.string().trim().min(2).max(240),
      shortIntro: z.string().trim().min(5).max(800),
      aboutIntro: z.string().trim().min(5).max(2000),
      careerObjective: z.string().trim().min(5).max(1500),
      educationSummary: z.string().trim().max(1500),
      professionalInterests: z.string().trim().max(1500),
      careerGoals: z.string().trim().max(1500),
      location: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(60),
      profileImageUrl: z.string().trim().max(500).default(''),
      resumePdfUrl: z.string().trim().min(1).max(500),
      resumeFilename: z.string().trim().min(1).max(160),
      githubUsername: z.string().trim().max(40),
      typingRoles: z.array(z.string().trim().min(1).max(80)).max(10),
      achievements: z.array(z.string().trim().min(1).max(300)).max(15),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data' });
      return;
    }

    const rawProfileImg = parsed.data.profileImageUrl.trim();
    const safeProfileImage = rawProfileImg ? sanitizeUrl(rawProfileImg) : '';
    const safeResumeUrl = sanitizeUrl(parsed.data.resumePdfUrl) || '/api/resume/download';
    if (rawProfileImg && !safeProfileImage) {
      res.status(400).json({ error: 'Invalid profile image URL' });
      return;
    }

    try {
      const [existing] = await db.select().from(profileSettings).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Profile record not initialized' });
        return;
      }

      const [updated] = await db
        .update(profileSettings)
        .set({
          ...parsed.data,
          profileImageUrl: safeProfileImage,
          resumePdfUrl: safeResumeUrl,
          updatedAt: new Date(),
        })
        .where(eq(profileSettings.id, existing.id))
        .returning();

      githubCache.clear();
      res.json({ profile: updated });
    } catch (error) {
      console.error('PUT /api/admin/profile error:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.put('/api/admin/social-links', requireAdmin, async (req: AdminRequest, res) => {
    const schema = z.object({
      links: z.array(
        z.object({
          platform: z.string().trim().min(1).max(40),
          label: z.string().trim().min(1).max(60),
          url: z.string().trim().min(1).max(300),
          displayOrder: z.number().int().min(0).max(100),
        }),
      ),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid social links payload' });
      return;
    }

    try {
      await db.delete(socialLinks);
      const validLinks = parsed.data.links
        .map((l) => ({ ...l, url: sanitizeUrl(l.url) }))
        .filter((l) => Boolean(l.url));
      const inserted = validLinks.length > 0 ? await db.insert(socialLinks).values(validLinks).returning() : [];
      res.json({ socialLinks: inserted });
    } catch (error) {
      console.error('PUT /api/admin/social-links error:', error);
      res.status(500).json({ error: 'Failed to save social links.' });
    }
  });

  // Projects CRUD
  const projectSchema = z.object({
    title: z.string().trim().min(2).max(160),
    slug: z.string().trim().max(180).optional(),
    shortDescription: z.string().trim().min(5).max(400),
    overview: z.string().trim().min(5).max(4000),
    problemStatement: z.string().trim().min(5).max(3000),
    architecture: z.string().trim().min(5).max(3000),
    challengesSolutions: z.string().trim().min(5).max(3000),
    techStack: z.array(z.string().trim().min(1).max(60)).max(25),
    categoryTags: z.array(z.string().trim().min(1).max(60)).max(15),
    thumbnailUrl: z.string().trim().max(500).default(''),
    liveDemoUrl: z.string().trim().max(500).optional(),
    githubUrl: z.string().trim().max(500).optional(),
    featured: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(999).default(0),
    galleryImages: z
      .array(
        z.object({
          imageUrl: z.string().trim().min(1).max(500),
          caption: z.string().trim().max(240).default(''),
        }),
      )
      .optional(),
  });

  app.post('/api/admin/projects', requireAdmin, async (req: AdminRequest, res) => {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
      return;
    }

    const rawThumb = parsed.data.thumbnailUrl.trim();
    const thumb = rawThumb ? sanitizeUrl(rawThumb) : '';
    if (rawThumb && !thumb) {
      res.status(400).json({ error: 'Invalid thumbnail URL' });
      return;
    }

    const slug = slugify(parsed.data.slug || parsed.data.title) || `project-${Date.now()}`;

    try {
      const [created] = await db
        .insert(projects)
        .values({
          title: parsed.data.title,
          slug,
          shortDescription: parsed.data.shortDescription,
          overview: parsed.data.overview,
          problemStatement: parsed.data.problemStatement,
          architecture: parsed.data.architecture,
          challengesSolutions: parsed.data.challengesSolutions,
          techStack: parsed.data.techStack,
          categoryTags: parsed.data.categoryTags,
          thumbnailUrl: thumb,
          liveDemoUrl: sanitizeUrl(parsed.data.liveDemoUrl || ''),
          githubUrl: sanitizeUrl(parsed.data.githubUrl || ''),
          featured: parsed.data.featured,
          displayOrder: parsed.data.displayOrder,
        })
        .returning();

      const gallery = (parsed.data.galleryImages || [])
        .map((img, idx) => ({
          projectId: created.id,
          imageUrl: sanitizeUrl(img.imageUrl),
          caption: img.caption,
          displayOrder: idx + 1,
        }))
        .filter((img) => Boolean(img.imageUrl));

      const images =
        gallery.length > 0
          ? await db.insert(projectImages).values(gallery).returning()
          : thumb
            ? await db
                .insert(projectImages)
                .values({
                  projectId: created.id,
                  imageUrl: thumb,
                  caption: `${created.title} preview`,
                  displayOrder: 1,
                })
                .returning()
            : [];

      res.status(201).json({ project: { ...created, viewCount: 0, images } });
    } catch (error) {
      console.error('POST /api/admin/projects error:', error);
      res.status(500).json({ error: 'Failed to create project (slug may already exist).' });
    }
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID' });
      return;
    }

    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
      return;
    }

    const rawThumb = parsed.data.thumbnailUrl.trim();
    const thumb = rawThumb ? sanitizeUrl(rawThumb) : '';
    if (rawThumb && !thumb) {
      res.status(400).json({ error: 'Invalid thumbnail URL' });
      return;
    }

    const slug = slugify(parsed.data.slug || parsed.data.title);

    try {
      const [updated] = await db
        .update(projects)
        .set({
          title: parsed.data.title,
          slug,
          shortDescription: parsed.data.shortDescription,
          overview: parsed.data.overview,
          problemStatement: parsed.data.problemStatement,
          architecture: parsed.data.architecture,
          challengesSolutions: parsed.data.challengesSolutions,
          techStack: parsed.data.techStack,
          categoryTags: parsed.data.categoryTags,
          thumbnailUrl: thumb,
          liveDemoUrl: sanitizeUrl(parsed.data.liveDemoUrl || ''),
          githubUrl: sanitizeUrl(parsed.data.githubUrl || ''),
          featured: parsed.data.featured,
          displayOrder: parsed.data.displayOrder,
          updatedAt: new Date(),
        })
        .where(eq(projects.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      if (parsed.data.galleryImages) {
        await db.delete(projectImages).where(eq(projectImages.projectId, id));
        const validGallery = parsed.data.galleryImages
          .map((img, idx) => ({
            projectId: id,
            imageUrl: sanitizeUrl(img.imageUrl),
            caption: img.caption,
            displayOrder: idx + 1,
          }))
          .filter((img) => Boolean(img.imageUrl));
        if (validGallery.length > 0) {
          await db.insert(projectImages).values(validGallery);
        }
      }

      const images = await db
        .select()
        .from(projectImages)
        .where(eq(projectImages.projectId, id))
        .orderBy(asc(projectImages.displayOrder));

      res.json({ project: { ...updated, images } });
    } catch (error) {
      console.error('PUT /api/admin/projects/:id error:', error);
      res.status(500).json({ error: 'Failed to update project.' });
    }
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID' });
      return;
    }
    try {
      await db.delete(projects).where(eq(projects.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/projects/:id error:', error);
      res.status(500).json({ error: 'Failed to delete project.' });
    }
  });

  // Blog Categories & Posts CRUD
  app.post('/api/admin/blog-categories', requireAdmin, async (req: AdminRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      description: z.string().trim().max(240).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category name' });
      return;
    }
    try {
      const [created] = await db
        .insert(blogCategories)
        .values({
          name: parsed.data.name,
          slug: slugify(parsed.data.name),
          description: parsed.data.description,
        })
        .returning();
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('POST /api/admin/blog-categories error:', error);
      res.status(500).json({ error: 'Failed to create blog category.' });
    }
  });

  app.delete('/api/admin/blog-categories/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category ID' });
      return;
    }
    try {
      await db.delete(blogCategories).where(eq(blogCategories.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/blog-categories/:id error:', error);
      res.status(500).json({ error: 'Failed to delete blog category.' });
    }
  });

  const blogPostSchema = z.object({
    categoryId: z.number().int().positive().nullable(),
    title: z.string().trim().min(3).max(200),
    slug: z.string().trim().max(220).optional(),
    excerpt: z.string().trim().min(5).max(500),
    contentMarkdown: z.string().trim().min(10).max(50000),
    coverImageUrl: z.string().trim().max(500).default(''),
    status: z.enum(['draft', 'published']).default('published'),
    featured: z.boolean().default(false),
  });

  app.post('/api/admin/blog', requireAdmin, async (req: AdminRequest, res) => {
    const parsed = blogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article fields' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.title) || `post-${Date.now()}`;
    const readingTimeMinutes = calculateReadingTime(parsed.data.contentMarkdown);

    try {
      const [created] = await db
        .insert(blogPosts)
        .values({
          categoryId: parsed.data.categoryId,
          title: parsed.data.title,
          slug,
          excerpt: parsed.data.excerpt,
          contentMarkdown: parsed.data.contentMarkdown,
          coverImageUrl: sanitizeUrl(parsed.data.coverImageUrl),
          readingTimeMinutes,
          status: parsed.data.status,
          featured: parsed.data.featured,
          publishedAt: new Date(),
        })
        .returning();
      res.status(201).json({ post: created });
    } catch (error) {
      console.error('POST /api/admin/blog error:', error);
      res.status(500).json({ error: 'Failed to create article (slug may already exist).' });
    }
  });

  app.put('/api/admin/blog/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post ID' });
      return;
    }
    const parsed = blogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article fields' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.title);
    const readingTimeMinutes = calculateReadingTime(parsed.data.contentMarkdown);

    try {
      const [updated] = await db
        .update(blogPosts)
        .set({
          categoryId: parsed.data.categoryId,
          title: parsed.data.title,
          slug,
          excerpt: parsed.data.excerpt,
          contentMarkdown: parsed.data.contentMarkdown,
          coverImageUrl: sanitizeUrl(parsed.data.coverImageUrl),
          readingTimeMinutes,
          status: parsed.data.status,
          featured: parsed.data.featured,
          updatedAt: new Date(),
        })
        .where(eq(blogPosts.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Article not found' });
        return;
      }
      res.json({ post: updated });
    } catch (error) {
      console.error('PUT /api/admin/blog/:id error:', error);
      res.status(500).json({ error: 'Failed to update article.' });
    }
  });

  app.delete('/api/admin/blog/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid post ID' });
      return;
    }
    try {
      await db.delete(blogPosts).where(eq(blogPosts.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/blog/:id error:', error);
      res.status(500).json({ error: 'Failed to delete article.' });
    }
  });

  // Skill Categories & Skills CRUD
  app.post('/api/admin/skill-categories', requireAdmin, async (req: AdminRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      description: z.string().trim().max(240).default(''),
      displayOrder: z.number().int().min(0).max(999).default(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill category data' });
      return;
    }
    try {
      const [created] = await db
        .insert(skillCategories)
        .values({
          name: parsed.data.name,
          slug: slugify(parsed.data.name),
          description: parsed.data.description,
          displayOrder: parsed.data.displayOrder,
        })
        .returning();
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('POST /api/admin/skill-categories error:', error);
      res.status(500).json({ error: 'Failed to create skill category.' });
    }
  });

  app.delete('/api/admin/skill-categories/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category ID' });
      return;
    }
    try {
      await db.delete(skillCategories).where(eq(skillCategories.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/skill-categories/:id error:', error);
      res.status(500).json({ error: 'Failed to delete skill category.' });
    }
  });

  const skillSchema = z.object({
    categoryId: z.number().int().positive(),
    name: z.string().trim().min(1).max(80),
    proficiency: z.number().min(0).max(100),
    skillType: z.enum(['technical', 'language', 'framework', 'tool', 'soft']).default('technical'),
    displayOrder: z.number().int().min(0).max(999).default(0),
  });

  app.post('/api/admin/skills', requireAdmin, async (req: AdminRequest, res) => {
    const parsed = skillSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill data' });
      return;
    }
    try {
      const [created] = await db
        .insert(skills)
        .values({
          ...parsed.data,
          proficiency: clampProficiency(parsed.data.proficiency),
        })
        .returning();
      res.status(201).json({ skill: created });
    } catch (error) {
      console.error('POST /api/admin/skills error:', error);
      res.status(500).json({ error: 'Failed to create skill.' });
    }
  });

  app.put('/api/admin/skills/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid skill ID' });
      return;
    }
    const parsed = skillSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill data' });
      return;
    }
    try {
      const [updated] = await db
        .update(skills)
        .set({
          ...parsed.data,
          proficiency: clampProficiency(parsed.data.proficiency),
        })
        .where(eq(skills.id, id))
        .returning();
      res.json({ skill: updated });
    } catch (error) {
      console.error('PUT /api/admin/skills/:id error:', error);
      res.status(500).json({ error: 'Failed to update skill.' });
    }
  });

  app.delete('/api/admin/skills/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid skill ID' });
      return;
    }
    try {
      await db.delete(skills).where(eq(skills.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/skills/:id error:', error);
      res.status(500).json({ error: 'Failed to delete skill.' });
    }
  });

  // Experiences CRUD
  const expSchema = z.object({
    designation: z.string().trim().min(2).max(160),
    companyName: z.string().trim().min(2).max(160),
    duration: z.string().trim().min(2).max(80),
    location: z.string().trim().min(2).max(120),
    summary: z.string().trim().min(5).max(1000),
    responsibilities: z.array(z.string().trim().min(1).max(400)).max(15),
    technologies: z.array(z.string().trim().min(1).max(60)).max(25),
    isCurrent: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(999).default(0),
  });

  app.post('/api/admin/experiences', requireAdmin, async (req: AdminRequest, res) => {
    const parsed = expSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid experience data' });
      return;
    }
    try {
      const [created] = await db.insert(experiences).values(parsed.data).returning();
      res.status(201).json({ experience: created });
    } catch (error) {
      console.error('POST /api/admin/experiences error:', error);
      res.status(500).json({ error: 'Failed to add experience.' });
    }
  });

  app.put('/api/admin/experiences/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid experience ID' });
      return;
    }
    const parsed = expSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid experience data' });
      return;
    }
    try {
      const [updated] = await db
        .update(experiences)
        .set(parsed.data)
        .where(eq(experiences.id, id))
        .returning();
      res.json({ experience: updated });
    } catch (error) {
      console.error('PUT /api/admin/experiences/:id error:', error);
      res.status(500).json({ error: 'Failed to update experience.' });
    }
  });

  app.delete('/api/admin/experiences/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid experience ID' });
      return;
    }
    try {
      await db.delete(experiences).where(eq(experiences.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/experiences/:id error:', error);
      res.status(500).json({ error: 'Failed to delete experience.' });
    }
  });

  // Education CRUD
  const eduSchema = z.object({
    institution: z.string().trim().min(2).max(200),
    degree: z.string().trim().min(2).max(160),
    department: z.string().trim().min(2).max(160),
    cgpa: z.string().trim().max(40).default(''),
    duration: z.string().trim().min(2).max(80),
    graduationYear: z.string().trim().min(2).max(20),
    highlights: z.array(z.string().trim().min(1).max(400)).max(15),
    displayOrder: z.number().int().min(0).max(999).default(0),
  });

  app.post('/api/admin/education', requireAdmin, async (req: AdminRequest, res) => {
    const parsed = eduSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid education data' });
      return;
    }
    try {
      const [created] = await db.insert(education).values(parsed.data).returning();
      res.status(201).json({ education: created });
    } catch (error) {
      console.error('POST /api/admin/education error:', error);
      res.status(500).json({ error: 'Failed to add education entry.' });
    }
  });

  app.put('/api/admin/education/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid education ID' });
      return;
    }
    const parsed = eduSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid education data' });
      return;
    }
    try {
      const [updated] = await db
        .update(education)
        .set(parsed.data)
        .where(eq(education.id, id))
        .returning();
      res.json({ education: updated });
    } catch (error) {
      console.error('PUT /api/admin/education/:id error:', error);
      res.status(500).json({ error: 'Failed to update education entry.' });
    }
  });

  app.delete('/api/admin/education/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid education ID' });
      return;
    }
    try {
      await db.delete(education).where(eq(education.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/education/:id error:', error);
      res.status(500).json({ error: 'Failed to delete education entry.' });
    }
  });

  // Messages Inbox
  app.patch('/api/admin/messages/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    const schema = z.object({ isRead: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status update' });
      return;
    }
    try {
      const [updated] = await db
        .update(contactMessages)
        .set({ isRead: parsed.data.isRead })
        .where(eq(contactMessages.id, id))
        .returning();
      res.json({ message: updated });
    } catch (error) {
      console.error('PATCH /api/admin/messages/:id error:', error);
      res.status(500).json({ error: 'Failed to update message status.' });
    }
  });

  app.delete('/api/admin/messages/:id', requireAdmin, async (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    try {
      await db.delete(contactMessages).where(eq(contactMessages.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/messages/:id error:', error);
      res.status(500).json({ error: 'Failed to delete message.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Dev Middleware vs Production Build)
  // ---------------------------------------------------------------------------

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
