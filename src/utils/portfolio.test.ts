import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildResumePdfBytes,
  calculateReadingTime,
  clampProficiency,
  filterBlogPosts,
  filterProjects,
  formatContactAddress,
  formatViewCount,
  parseCsvList,
  sanitizeUrl,
  slugify,
} from './portfolio.ts';
import { handleStaticFallbackRequest } from '../lib/staticPortfolioStore.ts';

test('slugify creates clean URL-safe slugs', () => {
  assert.equal(slugify('Hello, World! 2026'), 'hello-world-2026');
  assert.equal(slugify('  Curriculum & Visual Design  '), 'curriculum-visual-design');
});

test('calculateReadingTime estimates minutes accurately with a 1-minute floor', () => {
  assert.equal(calculateReadingTime('Short note'), 1);
  const words450 = Array.from({ length: 450 }, () => 'pedagogy').join(' ');
  assert.equal(calculateReadingTime(words450), 3);
});

test('sanitizeUrl blocks javascript and data protocols while allowing http/https/relative', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>'), '');
  assert.equal(sanitizeUrl('https://www.behance.net/example'), 'https://www.behance.net/example');
  assert.equal(sanitizeUrl('/api/resume/download'), '/api/resume/download');
});

test('filterProjects supports search query, multi-tag AND matching, and featured filtering', () => {
  const sample = [
    {
      id: 1,
      title: 'Blooming Readers Workbook',
      shortDescription: 'Illustrated primary literacy print series',
      techStack: ['Adobe InDesign', 'Adobe Illustrator'],
      categoryTags: ['Educational Design', 'Teaching'],
      featured: true,
    },
    {
      id: 2,
      title: 'Saffron & Sage Brand Identity',
      shortDescription: 'Packaging and typography for artisan bakery',
      techStack: ['Adobe Illustrator', 'Typography'],
      categoryTags: ['Brand Identity', 'Freelance'],
      featured: false,
    },
  ];

  assert.equal(filterProjects(sample, 'blooming', []).length, 1);
  assert.equal(filterProjects(sample, '', ['Adobe InDesign', 'Teaching']).length, 1);
  assert.equal(filterProjects(sample, '', ['Adobe InDesign', 'Freelance']).length, 0);
  assert.equal(filterProjects(sample, '', [], true).length, 1);
});

test('filterBlogPosts hides drafts unless requested and filters by category and query', () => {
  const posts = [
    {
      id: 1,
      title: 'Visual Hierarchy in Worksheets',
      excerpt: 'Clear spacing for young readers',
      categorySlug: 'teaching-pedagogy',
      status: 'published',
    },
    {
      id: 2,
      title: 'Draft Essay',
      excerpt: 'WIP',
      categorySlug: 'teaching-pedagogy',
      status: 'draft',
    },
  ];

  assert.equal(filterBlogPosts(posts, '', 'all').length, 1);
  assert.equal(filterBlogPosts(posts, '', 'all', true).length, 2);
  assert.equal(filterBlogPosts(posts, 'hierarchy', 'teaching-pedagogy').length, 1);
  assert.equal(filterBlogPosts(posts, 'hierarchy', 'graphic-design').length, 0);
});

test('parseCsvList, clampProficiency, and formatViewCount normalize inputs safely', () => {
  assert.deepEqual(parseCsvList('Illustrator, InDesign, , Lesson Planning'), [
    'Illustrator',
    'InDesign',
    'Lesson Planning',
  ]);
  assert.equal(clampProficiency(150), 100);
  assert.equal(clampProficiency(-10), 0);
  assert.equal(clampProficiency(87.4), 87);
  assert.equal(formatViewCount(0), '0 views');
  assert.equal(formatViewCount(1), '1 view');
  assert.equal(formatViewCount(42), '42 views');
});

test('buildResumePdfBytes produces a valid PDF header, formatted education, and EOF trailer', () => {
  const buf = buildResumePdfBytes({
    fullName: 'Ananya Rahman',
    designation: 'School Teacher & Freelance Graphic Designer',
    email: 'ananya@example.com',
    phone: '+880 1700-000000',
    location: 'Dhaka',
    careerObjective: 'Inspiring client’s grades 3–7 learners and crafting clear visual identities.',
    experiences: [],
    education: [
      {
        degree: 'B.Sc. in CSE',
        department: 'Computer Science & Engineering',
        institution: 'Uttara University',
        duration: '5th Semester (Running)',
        cgpa: '',
      },
    ],
    skills: ['Lesson Planning', 'Adobe Illustrator'],
  });
  const text = new TextDecoder().decode(buf);
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('Ananya Rahman'));
  assert.ok(text.includes('B.Sc. in CSE - Computer Science & Engineering'));
  assert.ok(!text.includes('B.Sc. in CSE in Computer Science & Engineering'));
  assert.ok(text.includes("client's grades 3-7"));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});

test('formatContactAddress extracts permanent short address cleanly', () => {
  assert.equal(
    formatContactAddress('Mirpur 10, Dhaka · Permanent: Aria Mohon, Klia Haripur, Sirajganj'),
    'Aria Mohon, Klia Haripur, Sirajganj',
  );
  assert.equal(
    formatContactAddress('Aria Mohon, Klia Haripur, Sirajganj'),
    'Aria Mohon, Klia Haripur, Sirajganj',
  );
});

test('handleStaticFallbackRequest serves portfolio, authenticates kabbo/kabbo12345, and generates valid PDF bytes', async () => {
  const portfolioRes = await handleStaticFallbackRequest('/api/portfolio');
  assert.equal(portfolioRes.status, 200);
  const portfolioData = (await portfolioRes.json()) as {
    profile: { fullName: string };
    education: Array<{ degree: string }>;
  };
  assert.equal(portfolioData.profile.fullName, 'Humayra Zihad Kabbo');
  assert.ok(portfolioData.education.some((item) => item.degree === 'B.Sc. in CSE'));

  const okLoginRes = await handleStaticFallbackRequest('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'kabbo', password: 'kabbo12345' }),
  });
  assert.equal(okLoginRes.status, 200);
  const okLoginData = (await okLoginRes.json()) as { token: string; admin: { email: string } };
  assert.equal(okLoginData.admin.email, 'kabbo');
  assert.ok(okLoginData.token.length > 0);

  const badLoginRes = await handleStaticFallbackRequest('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'kabbo', password: 'wrong-password' }),
  });
  assert.equal(badLoginRes.status, 401);

  const pdfRes = await handleStaticFallbackRequest('/api/resume/download');
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
  const pdfText = await pdfRes.text();
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('Humayra Zihad Kabbo'));
});

