import type {
  AdminAnalyticsResponse,
  BlogCategoryItem,
  BlogPostItem,
  ContactMessageItem,
  EducationItem,
  ExperienceItem,
  PortfolioDataResponse,
} from '../types/portfolio.ts';
import {
  buildResumePdfBytes,
  calculateReadingTime,
  sanitizeUrl,
  slugify,
} from '../utils/portfolio.ts';

const STORAGE_KEY = 'hzk_portfolio_fallback_v1';
const DEFAULT_ADMIN_HASH =
  '3911faa928e01944bbe5989ab9bfb7a1db9accc26dbcaa7f7a48c18fadac15e8'; // sha256('kabbo-admin-v1:kabbo12345')

interface StaticStoreState {
  portfolio: PortfolioDataResponse;
  messages: ContactMessageItem[];
  pageViews: number;
  customResumeDataUrl: string | null;
  adminPasswordHash: string;
}

function nowIso() {
  return new Date().toISOString();
}

function createInitialState(): StaticStoreState {
  const ts = nowIso();
  const blogCategories: BlogCategoryItem[] = [
    {
      id: 1,
      name: 'Teaching & Pedagogy',
      slug: 'teaching-pedagogy',
      description: 'Classroom craft, visual literacy, and thoughtful lesson design',
    },
    {
      id: 2,
      name: 'Graphic Design',
      slug: 'graphic-design',
      description: 'Typography, brand identity, print craft, and visual clarity',
    },
    {
      id: 3,
      name: 'Creative Practice',
      slug: 'creative-practice',
      description: 'Reflections on balancing education and freelance studio work',
    },
  ];

  const blogPosts: BlogPostItem[] = [
    {
      id: 1,
      categoryId: 1,
      categoryName: 'Teaching & Pedagogy',
      categorySlug: 'teaching-pedagogy',
      title: 'How Visual Hierarchy Transforms Elementary Worksheets',
      slug: 'how-visual-hierarchy-transforms-worksheets',
      excerpt:
        'Applying graphic design principles like generous whitespace, clear numbering, and calm typography helps young students focus with less anxiety.',
      coverImageUrl: '',
      readingTimeMinutes: 3,
      status: 'published',
      featured: true,
      viewCount: 0,
      publishedAt: ts,
      createdAt: ts,
      updatedAt: ts,
      contentMarkdown: `## Designing Pages for Young Attention Spans

When a classroom worksheet feels cluttered, students spend mental energy figuring out *where* to look before they even begin thinking about the question. As both a teacher and a graphic designer, I treat every handout as a small piece of editorial design.

### Three Small Shifts That Change Classroom Focus

1. **Generous Margins and Line Spacing**: Leaving breathing room around prompts lowers cognitive overwhelm and gives students space for neat handwriting.
2. **Consistent Section Cues**: Using one clear typographic style for directions and another for questions builds instant familiarity week after week.
3. **High-Contrast Print Readiness**: Most school copiers print in monochrome. Designing with crisp line weights and open boxes ensures clarity even on recycled paper.

> Thoughtful layout is not decoration—in a classroom, clear visual hierarchy is an act of care for every learner.`,
    },
    {
      id: 2,
      categoryId: 2,
      categoryName: 'Graphic Design',
      categorySlug: 'graphic-design',
      title: 'Building Calm Brand Identities with Restrained Typography',
      slug: 'building-calm-brand-identities-typography',
      excerpt:
        'Why independent businesses and educators connect more deeply with honest serif-and-sans pairings than with passing visual trends.',
      coverImageUrl: '',
      readingTimeMinutes: 3,
      status: 'published',
      featured: false,
      viewCount: 0,
      publishedAt: ts,
      createdAt: ts,
      updatedAt: ts,
      contentMarkdown: `## Restraint Outlasts Decoration

Many freelance clients arrive asking for an elaborate emblem or five competing colors, worried that simplicity might feel plain. Yet the identities that endure across packaging, stationery, and digital screens are almost always anchored by two things: proportion and type.

### My Typography Checklist for Small Brands

- **Pair Contrast with Harmony**: An expressive editorial serif for headings balanced by a clean humanist sans-serif for everyday menus, labels, and captions.
- **Test at Small Sizes First**: A wordmark should read effortlessly on a 25mm kraft sticker as well as a storefront banner.
- **Let Whitespace Carry Confidence**: Giving text room to breathe signals care, craftsmanship, and clarity.

When typography works quietly and reliably, the client’s craft stays at the center of attention.`,
    },
    {
      id: 3,
      categoryId: 3,
      categoryName: 'Creative Practice',
      categorySlug: 'creative-practice',
      title: 'Balancing Classroom Teaching with Freelance Graphic Design',
      slug: 'balancing-classroom-teaching-freelance-design',
      excerpt:
        'How the patience and clarity practiced in school teaching enrich client collaborations—and how design craft sharpens classroom storytelling.',
      coverImageUrl: '',
      readingTimeMinutes: 3,
      status: 'published',
      featured: false,
      viewCount: 0,
      publishedAt: ts,
      createdAt: ts,
      updatedAt: ts,
      contentMarkdown: `## Two Practices, One Purpose

People often ask whether classroom teaching and freelance graphic design feel like completely separate worlds. In reality, they feed each other every single week.

### What Teaching Brings to Design

Working with students teaches you to listen closely, ask gentle clarifying questions, and explain visual decisions without jargon. Those same habits turn client discovery conversations into calm, collaborative partnerships.

### What Design Brings to the Classroom

Graphic design trains an eye for pacing, rhythm, and clarity. Whether organizing a bulletin board, crafting a reading guide, or mentoring students on their first literary magazine, visual discipline helps every idea land clearly.`,
    },
  ];

  const experiences: ExperienceItem[] = [
    {
      id: 1,
      designation: 'School Teacher — English, Arts & Visual Literacy',
      companyName: 'Maple Crest Academy',
      duration: '2023 – Present',
      location: 'Dhaka',
      summary:
        'Designing inquiry-led lesson plans, interactive classroom activities, and custom visual learning guides for primary and middle-school students.',
      responsibilities: [
        'Prepared differentiated weekly lesson plans, rubric-based assessments, and parent progress conferences across Grades 3–7.',
        'Designed illustrated classroom posters, reading comprehension booklets, and phonics flashcards to support diverse learning styles.',
        'Coordinated the annual school art exhibition, student literary magazine typography, and cultural showcase print collateral.',
      ],
      technologies: [
        'Lesson Planning',
        'Classroom Management',
        'Canva for Education',
        'Adobe InDesign',
        'Google Classroom',
      ],
      isCurrent: true,
      displayOrder: 1,
    },
    {
      id: 2,
      designation: 'Freelance Graphic Designer',
      companyName: 'Independent Creative Practice',
      duration: '2021 – Present',
      location: 'Dhaka / Remote',
      summary:
        'Delivering brand identities, editorial print layouts, packaging, and educational graphics for small businesses, authors, and community organizations.',
      responsibilities: [
        'Crafted cohesive logo suites, color palettes, typography pairings, and brand guidelines tailored to each client’s voice.',
        'Designed print-ready children’s activity workbooks, event brochures, stationery, and social media visual kits.',
        'Managed client discovery briefs, iterative moodboards, pre-press color checks, and final vector asset handoffs.',
      ],
      technologies: [
        'Adobe Illustrator',
        'Adobe InDesign',
        'Adobe Photoshop',
        'Figma',
        'Print Pre-Press',
      ],
      isCurrent: true,
      displayOrder: 2,
    },
    {
      id: 3,
      designation: 'Assistant Teacher & Art Coordinator',
      companyName: 'Sunbeam Preparatory School',
      duration: '2019 – 2022',
      location: 'Dhaka',
      summary:
        'Supported early-grade classroom instruction, storytelling workshops, and visual learning boards.',
      responsibilities: [
        'Facilitated small-group reading circles, hands-on craft studios, and calm, structured classroom routines.',
        'Created seasonal school newsletters, parent invitation cards, and student achievement certificates.',
      ],
      technologies: [
        'Early Literacy',
        'Visual Aids',
        'CorelDRAW',
        'Adobe Photoshop',
        'Student Mentorship',
      ],
      isCurrent: false,
      displayOrder: 3,
    },
  ];

  const education: EducationItem[] = [
    {
      id: 1,
      institution: 'Uttara University',
      degree: 'B.Sc. in CSE',
      department: 'Computer Science & Engineering',
      cgpa: '5th Semester (Running)',
      duration: '4 Years (Ongoing)',
      graduationYear: 'Running',
      highlights: [],
      displayOrder: 1,
    },
    {
      id: 2,
      institution: 'Sirajgonj Polytechnic Institute',
      degree: 'Diploma in Engineering',
      department: 'Computer Technology',
      cgpa: '3.31 out of 4',
      duration: '4 Years',
      graduationYear: '2024',
      highlights: [],
      displayOrder: 2,
    },
    {
      id: 3,
      institution: 'Khagail High School',
      degree: 'SSC',
      department: 'Science',
      cgpa: '4.71 out of 5',
      duration: '2 Years',
      graduationYear: '2020',
      highlights: [],
      displayOrder: 3,
    },
  ];

  return {
    portfolio: {
      profile: {
        id: 1,
        fullName: 'Humayra Zihad Kabbo',
        designation: 'School Teacher & Freelance Graphic Designer',
        tagline: 'Educator & Freelance Designer',
        shortIntro:
          "I'm a school teacher and freelance graphic designer based in Mirpur 10, Dhaka, with a Diploma in Computer Technology from Sirajgonj Polytechnic Institute. My focus is to inspire confident learners and craft clean, creative designs using Adobe Photoshop and Illustrator.",
        aboutIntro:
          'With a background in Computer Technology and graphic design, I bring clarity, discipline, and warmth to both classroom teaching and freelance visual work.',
        careerObjective:
          'To build a career with high vigor and dedication in a collaborative environment, contributing creatively both as an educator and as a graphic designer.',
        educationSummary:
          'Currently pursuing a B.Sc. in CSE (5th Semester, Running) at Uttara University, building on a Diploma in Engineering in Computer Technology from Sirajgonj Polytechnic Institute (CGPA 3.31/4, 2024) and SSC in Science from Khagail High School.',
        professionalInterests:
          'Computer-aided Graphic Design (Adobe Photoshop & Adobe Illustrator), classroom instruction, creative visual storytelling, and organized document design.',
        careerGoals:
          'Inspire thoughtful learning in school classrooms while growing an independent freelance graphic design practice delivering polished brand and print visuals.',
        location: 'Mirpur 10, Dhaka · Permanent: Aria Mohon, Klia Haripur, Sirajganj',
        email: 'humayrakabbo07@gmail.com',
        phone: '01742-224324',
        profileImageUrl: '',
        resumePdfUrl: '/api/resume/download',
        resumeFilename: 'Humayra_Zihad_Kabbo_Resume.pdf',
        githubUsername: '',
        typingRoles: ['illustrate', 'design', 'teach', 'create'],
        achievements: [
          'Currently pursuing B.Sc. in CSE (5th Semester, Running) at Uttara University.',
          'Computer-Aided Graphic Design specialization covering Adobe Photoshop and Adobe Illustrator.',
          'Completed Diploma in Engineering in Computer Technology at Sirajgonj Polytechnic Institute (2024).',
        ],
        updatedAt: ts,
      },
      socialLinks: [
        {
          id: 1,
          platform: 'linkedin',
          label: 'LinkedIn',
          url: 'https://www.linkedin.com',
          displayOrder: 1,
        },
        {
          id: 2,
          platform: 'behance',
          label: 'Behance Portfolio',
          url: 'https://www.behance.net',
          displayOrder: 2,
        },
        {
          id: 3,
          platform: 'email',
          label: 'Email',
          url: 'mailto:humayrakabbo07@gmail.com',
          displayOrder: 3,
        },
      ],
      experiences,
      education,
      skillCategories: [],
      projects: [],
      blogCategories,
      blogPosts,
    },
    messages: [],
    pageViews: 0,
    customResumeDataUrl: null,
    adminPasswordHash: DEFAULT_ADMIN_HASH,
  };
}

function readState(): StaticStoreState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<StaticStoreState>;
    const initial = createInitialState();
    return {
      portfolio: parsed.portfolio ?? initial.portfolio,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      pageViews: typeof parsed.pageViews === 'number' ? parsed.pageViews : 0,
      customResumeDataUrl:
        typeof parsed.customResumeDataUrl === 'string' ? parsed.customResumeDataUrl : null,
      adminPasswordHash:
        typeof parsed.adminPasswordHash === 'string' && parsed.adminPasswordHash
          ? parsed.adminPasswordHash
          : DEFAULT_ADMIN_HASH,
    };
  } catch {
    return createInitialState();
  }
}

function writeState(state: StaticStoreState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read uploaded file'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildAnalytics(state: StaticStoreState): AdminAnalyticsResponse {
  const publishedBlogsCount = state.portfolio.blogPosts.filter(
    (p) => p.status === 'published',
  ).length;
  const draftBlogsCount = state.portfolio.blogPosts.length - publishedBlogsCount;
  const blogViews = state.portfolio.blogPosts.reduce((sum, p) => sum + (p.viewCount || 0), 0);
  const unreadMessagesCount = state.messages.filter((m) => !m.isRead).length;
  const today = new Date().toISOString().slice(0, 10);

  return {
    totals: {
      pageViews: state.pageViews,
      projectViews: 0,
      blogViews,
      projectsCount: state.portfolio.projects.length,
      publishedBlogsCount,
      draftBlogsCount,
      messagesCount: state.messages.length,
      unreadMessagesCount,
    },
    viewsByDay: [
      {
        date: today,
        pageViews: state.pageViews,
        projectViews: 0,
        blogViews,
      },
    ],
    topProjects: [],
    topBlogPosts: [...state.portfolio.blogPosts]
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        views: p.viewCount,
      })),
  };
}

function parseJsonBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function handleStaticFallbackRequest(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const parsedUrl = new URL(input, 'http://localhost');
  const pathname = parsedUrl.pathname;
  const state = readState();

  if (pathname === '/api/portfolio' && method === 'GET') {
    return jsonResponse(state.portfolio);
  }

  if (pathname === '/api/resume/download' && method === 'GET') {
    const profile = state.portfolio.profile;
    const safeName = (profile.resumeFilename || 'Resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    let bytes: Uint8Array;
    if (profile.resumePdfUrl.startsWith('/uploads/') && state.customResumeDataUrl) {
      bytes = dataUrlToUint8Array(state.customResumeDataUrl);
    } else {
      bytes = buildResumePdfBytes({
        fullName: profile.fullName,
        designation: profile.designation,
        email: profile.email,
        phone: profile.phone,
        location: profile.location,
        careerObjective: profile.careerObjective,
        experiences: state.portfolio.experiences,
        education: state.portfolio.education,
        skills: [],
      });
    }
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    return new Response(new Blob([copy], { type: 'application/pdf' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName}"`,
      },
    });
  }

  if (pathname.startsWith('/api/blog/') && method === 'GET') {
    const slug = decodeURIComponent(pathname.slice('/api/blog/'.length));
    const idx = state.portfolio.blogPosts.findIndex((p) => p.slug === slug);
    if (idx === -1) {
      return jsonResponse({ error: 'Article not found' }, 404);
    }
    const updated = {
      ...state.portfolio.blogPosts[idx],
      viewCount: (state.portfolio.blogPosts[idx].viewCount || 0) + 1,
    };
    state.portfolio.blogPosts[idx] = updated;
    writeState(state);
    const related = state.portfolio.blogPosts
      .filter((p) => p.slug !== slug && p.status === 'published')
      .slice(0, 2);
    return jsonResponse({ post: updated, related });
  }

  if (pathname === '/api/analytics/pageview' && method === 'POST') {
    state.pageViews += 1;
    writeState(state);
    return jsonResponse({ ok: true }, 201);
  }

  if (pathname === '/api/contact' && method === 'POST') {
    const body = parseJsonBody(init);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const website = String(body.website || '').trim();
    if (website) {
      return jsonResponse({ ok: true, message: 'Message received.' }, 201);
    }
    if (name.length < 2 || !email.includes('@') || subject.length < 3 || message.length < 10) {
      return jsonResponse({ error: 'Please complete all required fields.' }, 400);
    }
    const nextId = state.messages.reduce((max, m) => Math.max(max, m.id), 0) + 1;
    state.messages.unshift({
      id: nextId,
      name,
      email,
      subject,
      message,
      isRead: false,
      createdAt: nowIso(),
    });
    writeState(state);
    return jsonResponse({ ok: true, message: 'Thank you—your message has been saved.' }, 201);
  }

  if (pathname === '/api/admin/auth/status' && method === 'GET') {
    return jsonResponse({
      hasClaimedAdmin: true,
      hasEnvPasscode: false,
      firebaseEnabled: true,
    });
  }

  if (pathname === '/api/admin/auth/login' && method === 'POST') {
    const body = parseJsonBody(init);
    const identifier = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const validUser =
      identifier === 'kabbo' || identifier === state.portfolio.profile.email.toLowerCase();
    const digest = await sha256Hex(`kabbo-admin-v1:${password}`);
    if (!validUser || digest !== state.adminPasswordHash) {
      return jsonResponse({ error: 'Invalid username/email or password.' }, 401);
    }
    return jsonResponse({
      token: 'static-admin-session',
      admin: {
        id: 1,
        email: 'kabbo',
        name: state.portfolio.profile.fullName,
        role: 'admin',
      },
    });
  }

  if (pathname === '/api/admin/auth/password' && method === 'PUT') {
    const body = parseJsonBody(init);
    const newPassword = String(body.newPassword || '');
    if (newPassword.trim().length < 6) {
      return jsonResponse({ error: 'New password must be at least 6 characters.' }, 400);
    }
    state.adminPasswordHash = await sha256Hex(`kabbo-admin-v1:${newPassword}`);
    writeState(state);
    return jsonResponse({ ok: true });
  }

  if (pathname === '/api/admin/overview' && method === 'GET') {
    return jsonResponse({
      portfolio: state.portfolio,
      analytics: buildAnalytics(state),
      messages: state.messages,
    });
  }

  if (pathname === '/api/admin/profile' && method === 'PUT') {
    const body = parseJsonBody(init);
    state.portfolio.profile = {
      ...state.portfolio.profile,
      fullName: String(body.fullName || state.portfolio.profile.fullName),
      designation: String(body.designation || state.portfolio.profile.designation),
      tagline: String(body.tagline || state.portfolio.profile.tagline),
      shortIntro: String(body.shortIntro || state.portfolio.profile.shortIntro),
      aboutIntro: String(body.aboutIntro || state.portfolio.profile.aboutIntro),
      careerObjective: String(body.careerObjective || state.portfolio.profile.careerObjective),
      educationSummary: String(body.educationSummary ?? state.portfolio.profile.educationSummary),
      professionalInterests: String(
        body.professionalInterests ?? state.portfolio.profile.professionalInterests,
      ),
      careerGoals: String(body.careerGoals ?? state.portfolio.profile.careerGoals),
      location: String(body.location || state.portfolio.profile.location),
      email: String(body.email || state.portfolio.profile.email),
      phone: String(body.phone ?? state.portfolio.profile.phone),
      profileImageUrl: String(body.profileImageUrl ?? ''),
      resumePdfUrl: sanitizeUrl(String(body.resumePdfUrl || '')) || '/api/resume/download',
      resumeFilename: String(body.resumeFilename || state.portfolio.profile.resumeFilename),
      githubUsername: String(body.githubUsername ?? ''),
      typingRoles: Array.isArray(body.typingRoles)
        ? body.typingRoles.map(String)
        : state.portfolio.profile.typingRoles,
      achievements: Array.isArray(body.achievements)
        ? body.achievements.map(String)
        : state.portfolio.profile.achievements,
      updatedAt: nowIso(),
    };
    writeState(state);
    return jsonResponse({ profile: state.portfolio.profile });
  }

  if (pathname === '/api/admin/social-links' && method === 'PUT') {
    const body = parseJsonBody(init);
    const links = Array.isArray(body.links) ? body.links : [];
    state.portfolio.socialLinks = links
      .map((l, idx) => {
        const rec = l as Record<string, unknown>;
        return {
          id: idx + 1,
          platform: String(rec.platform || 'website'),
          label: String(rec.label || 'Link'),
          url: sanitizeUrl(String(rec.url || '')),
          displayOrder: Number(rec.displayOrder) || idx + 1,
        };
      })
      .filter((l) => Boolean(l.url));
    writeState(state);
    return jsonResponse({ socialLinks: state.portfolio.socialLinks });
  }

  if (pathname === '/api/admin/resume' && method === 'POST') {
    if (init?.body instanceof FormData) {
      const file = init.body.get('file');
      if (!(file instanceof File) || file.type !== 'application/pdf') {
        return jsonResponse({ error: 'Please upload a valid PDF file.' }, 400);
      }
      const dataUrl = await fileToDataUrl(file);
      const newUrl = `/uploads/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      state.customResumeDataUrl = dataUrl;
      state.portfolio.profile.resumePdfUrl = newUrl;
      state.portfolio.profile.resumeFilename = file.name;
      state.portfolio.profile.updatedAt = nowIso();
      writeState(state);
      return jsonResponse(
        {
          profile: state.portfolio.profile,
          url: newUrl,
          filename: file.name,
        },
        201,
      );
    }
    return jsonResponse({ error: 'No PDF file uploaded.' }, 400);
  }

  if (pathname === '/api/admin/resume' && method === 'DELETE') {
    const defaultName = `${state.portfolio.profile.fullName.replace(/[^a-zA-Z0-9]+/g, '_')}_Resume.pdf`;
    state.customResumeDataUrl = null;
    state.portfolio.profile.resumePdfUrl = '/api/resume/download';
    state.portfolio.profile.resumeFilename = defaultName;
    state.portfolio.profile.updatedAt = nowIso();
    writeState(state);
    return jsonResponse({ profile: state.portfolio.profile });
  }

  if (pathname === '/api/admin/upload' && method === 'POST') {
    if (init?.body instanceof FormData) {
      const file = init.body.get('file');
      if (file instanceof File) {
        const url = await fileToDataUrl(file);
        return jsonResponse({ url, filename: file.name }, 201);
      }
    }
    return jsonResponse({ error: 'No file uploaded.' }, 400);
  }

  if (pathname === '/api/admin/blog' && method === 'POST') {
    const body = parseJsonBody(init);
    const title = String(body.title || '').trim();
    const catId = body.categoryId ? Number(body.categoryId) : null;
    const cat = state.portfolio.blogCategories.find((c) => c.id === catId) || null;
    const contentMarkdown = String(body.contentMarkdown || '');
    const nextId = state.portfolio.blogPosts.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const ts = nowIso();
    const post: BlogPostItem = {
      id: nextId,
      categoryId: catId,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null,
      title,
      slug: slugify(String(body.slug || title)) || `post-${nextId}`,
      excerpt: String(body.excerpt || ''),
      contentMarkdown,
      coverImageUrl: String(body.coverImageUrl || ''),
      readingTimeMinutes: calculateReadingTime(contentMarkdown),
      status: body.status === 'draft' ? 'draft' : 'published',
      featured: Boolean(body.featured),
      viewCount: 0,
      publishedAt: ts,
      createdAt: ts,
      updatedAt: ts,
    };
    state.portfolio.blogPosts.unshift(post);
    writeState(state);
    return jsonResponse({ post }, 201);
  }

  if (pathname.startsWith('/api/admin/blog/') && (method === 'PUT' || method === 'DELETE')) {
    const id = Number(pathname.slice('/api/admin/blog/'.length));
    const idx = state.portfolio.blogPosts.findIndex((p) => p.id === id);
    if (idx === -1) return jsonResponse({ error: 'Article not found' }, 404);
    if (method === 'DELETE') {
      state.portfolio.blogPosts.splice(idx, 1);
      writeState(state);
      return jsonResponse({ ok: true });
    }
    const body = parseJsonBody(init);
    const catId = body.categoryId ? Number(body.categoryId) : null;
    const cat = state.portfolio.blogCategories.find((c) => c.id === catId) || null;
    const contentMarkdown = String(body.contentMarkdown || state.portfolio.blogPosts[idx].contentMarkdown);
    const title = String(body.title || state.portfolio.blogPosts[idx].title);
    state.portfolio.blogPosts[idx] = {
      ...state.portfolio.blogPosts[idx],
      categoryId: catId,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null,
      title,
      slug: slugify(String(body.slug || title)),
      excerpt: String(body.excerpt ?? state.portfolio.blogPosts[idx].excerpt),
      contentMarkdown,
      coverImageUrl: String(body.coverImageUrl ?? ''),
      readingTimeMinutes: calculateReadingTime(contentMarkdown),
      status: body.status === 'draft' ? 'draft' : 'published',
      featured: Boolean(body.featured),
      updatedAt: nowIso(),
    };
    writeState(state);
    return jsonResponse({ post: state.portfolio.blogPosts[idx] });
  }

  if (pathname === '/api/admin/blog-categories' && method === 'POST') {
    const body = parseJsonBody(init);
    const name = String(body.name || '').trim();
    const nextId = state.portfolio.blogCategories.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    const created: BlogCategoryItem = {
      id: nextId,
      name,
      slug: slugify(name),
      description: String(body.description || ''),
    };
    state.portfolio.blogCategories.push(created);
    writeState(state);
    return jsonResponse({ category: created }, 201);
  }

  if (pathname.startsWith('/api/admin/blog-categories/') && method === 'DELETE') {
    const id = Number(pathname.slice('/api/admin/blog-categories/'.length));
    state.portfolio.blogCategories = state.portfolio.blogCategories.filter((c) => c.id !== id);
    writeState(state);
    return jsonResponse({ ok: true });
  }

  if (pathname === '/api/admin/experiences' && method === 'POST') {
    const body = parseJsonBody(init);
    const nextId = state.portfolio.experiences.reduce((m, e) => Math.max(m, e.id), 0) + 1;
    const created: ExperienceItem = {
      id: nextId,
      designation: String(body.designation || ''),
      companyName: String(body.companyName || ''),
      duration: String(body.duration || ''),
      location: String(body.location || ''),
      summary: String(body.summary || ''),
      responsibilities: Array.isArray(body.responsibilities)
        ? body.responsibilities.map(String)
        : [],
      technologies: Array.isArray(body.technologies) ? body.technologies.map(String) : [],
      isCurrent: Boolean(body.isCurrent),
      displayOrder: Number(body.displayOrder) || nextId,
    };
    state.portfolio.experiences.push(created);
    writeState(state);
    return jsonResponse({ experience: created }, 201);
  }

  if (pathname.startsWith('/api/admin/experiences/') && (method === 'PUT' || method === 'DELETE')) {
    const id = Number(pathname.slice('/api/admin/experiences/'.length));
    if (method === 'DELETE') {
      state.portfolio.experiences = state.portfolio.experiences.filter((e) => e.id !== id);
      writeState(state);
      return jsonResponse({ ok: true });
    }
    const idx = state.portfolio.experiences.findIndex((e) => e.id === id);
    if (idx === -1) return jsonResponse({ error: 'Not found' }, 404);
    const body = parseJsonBody(init);
    state.portfolio.experiences[idx] = {
      ...state.portfolio.experiences[idx],
      designation: String(body.designation || state.portfolio.experiences[idx].designation),
      companyName: String(body.companyName || state.portfolio.experiences[idx].companyName),
      duration: String(body.duration || state.portfolio.experiences[idx].duration),
      location: String(body.location || state.portfolio.experiences[idx].location),
      summary: String(body.summary || state.portfolio.experiences[idx].summary),
      responsibilities: Array.isArray(body.responsibilities)
        ? body.responsibilities.map(String)
        : state.portfolio.experiences[idx].responsibilities,
      technologies: Array.isArray(body.technologies)
        ? body.technologies.map(String)
        : state.portfolio.experiences[idx].technologies,
      isCurrent: Boolean(body.isCurrent),
      displayOrder: Number(body.displayOrder) || state.portfolio.experiences[idx].displayOrder,
    };
    writeState(state);
    return jsonResponse({ experience: state.portfolio.experiences[idx] });
  }

  if (pathname === '/api/admin/education' && method === 'POST') {
    const body = parseJsonBody(init);
    const nextId = state.portfolio.education.reduce((m, e) => Math.max(m, e.id), 0) + 1;
    const created: EducationItem = {
      id: nextId,
      institution: String(body.institution || ''),
      degree: String(body.degree || ''),
      department: String(body.department || ''),
      cgpa: String(body.cgpa || ''),
      duration: String(body.duration || ''),
      graduationYear: String(body.graduationYear || ''),
      highlights: Array.isArray(body.highlights) ? body.highlights.map(String) : [],
      displayOrder: Number(body.displayOrder) || nextId,
    };
    state.portfolio.education.push(created);
    writeState(state);
    return jsonResponse({ education: created }, 201);
  }

  if (pathname.startsWith('/api/admin/education/') && (method === 'PUT' || method === 'DELETE')) {
    const id = Number(pathname.slice('/api/admin/education/'.length));
    if (method === 'DELETE') {
      state.portfolio.education = state.portfolio.education.filter((e) => e.id !== id);
      writeState(state);
      return jsonResponse({ ok: true });
    }
    const idx = state.portfolio.education.findIndex((e) => e.id === id);
    if (idx === -1) return jsonResponse({ error: 'Not found' }, 404);
    const body = parseJsonBody(init);
    state.portfolio.education[idx] = {
      ...state.portfolio.education[idx],
      institution: String(body.institution || state.portfolio.education[idx].institution),
      degree: String(body.degree || state.portfolio.education[idx].degree),
      department: String(body.department || state.portfolio.education[idx].department),
      cgpa: String(body.cgpa ?? state.portfolio.education[idx].cgpa),
      duration: String(body.duration || state.portfolio.education[idx].duration),
      graduationYear: String(body.graduationYear || state.portfolio.education[idx].graduationYear),
      highlights: Array.isArray(body.highlights)
        ? body.highlights.map(String)
        : state.portfolio.education[idx].highlights,
      displayOrder: Number(body.displayOrder) || state.portfolio.education[idx].displayOrder,
    };
    writeState(state);
    return jsonResponse({ education: state.portfolio.education[idx] });
  }

  if (pathname.startsWith('/api/admin/messages/') && (method === 'PATCH' || method === 'DELETE')) {
    const id = Number(pathname.slice('/api/admin/messages/'.length));
    if (method === 'DELETE') {
      state.messages = state.messages.filter((m) => m.id !== id);
      writeState(state);
      return jsonResponse({ ok: true });
    }
    const idx = state.messages.findIndex((m) => m.id === id);
    if (idx === -1) return jsonResponse({ error: 'Message not found' }, 404);
    const body = parseJsonBody(init);
    state.messages[idx].isRead = Boolean(body.isRead);
    writeState(state);
    return jsonResponse({ message: state.messages[idx] });
  }

  return jsonResponse({ error: 'Endpoint unavailable in static mode.' }, 404);
}
