export interface FilterableProject {
  id: number;
  title: string;
  shortDescription: string;
  techStack: string[];
  categoryTags: string[];
  featured: boolean;
}

export interface FilterableBlogPost {
  id: number;
  title: string;
  excerpt: string;
  categorySlug: string | null;
  status: string;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function calculateReadingTime(markdown: string): number {
  const words = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`_\-[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function filterProjects<T extends FilterableProject>(
  items: T[],
  query: string,
  selectedTags: string[],
  featuredOnly = false,
): T[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedTags = selectedTags.map((t) => t.trim().toLowerCase()).filter(Boolean);

  return items.filter((item) => {
    if (featuredOnly && !item.featured) {
      return false;
    }

    if (normalizedTags.length > 0) {
      const itemTagSet = new Set(
        [...item.categoryTags, ...item.techStack].map((t) => t.toLowerCase()),
      );
      const matchesAll = normalizedTags.every((tag) => itemTagSet.has(tag));
      if (!matchesAll) return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [
      item.title,
      item.shortDescription,
      ...item.techStack,
      ...item.categoryTags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function filterBlogPosts<T extends FilterableBlogPost>(
  posts: T[],
  query: string,
  categorySlug: string,
  includeDrafts = false,
): T[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedCat = categorySlug.trim().toLowerCase();

  return posts.filter((post) => {
    if (!includeDrafts && post.status !== 'published') {
      return false;
    }
    if (normalizedCat && normalizedCat !== 'all') {
      if ((post.categorySlug ?? '').toLowerCase() !== normalizedCat) {
        return false;
      }
    }
    if (!normalizedQuery) return true;
    const haystack = `${post.title} ${post.excerpt}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function parseCsvList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function clampProficiency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatViewCount(count: number): string {
  return count === 1 ? '1 view' : `${count} views`;
}

export function formatContactAddress(location: string): string {
  const trimmed = location.trim();
  const permanentMatch = trimmed.match(/permanent\s*:\s*(.+)$/i);
  if (permanentMatch && permanentMatch[1]) {
    return permanentMatch[1].trim();
  }
  return trimmed;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[·•]/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface ResumePdfInput {
  fullName: string;
  designation: string;
  email: string;
  phone: string;
  location: string;
  careerObjective: string;
  experiences: Array<{
    designation: string;
    companyName: string;
    duration: string;
    location: string;
    responsibilities: string[];
  }>;
  education: Array<{
    degree: string;
    department: string;
    institution: string;
    duration: string;
    cgpa: string;
  }>;
  skills: string[];
}

export function buildResumePdfBytes(data: ResumePdfInput): Uint8Array {
  const lines: Array<{ text: string; size: number; bold?: boolean; gapAfter?: number }> = [];

  lines.push({ text: data.fullName, size: 18, bold: true, gapAfter: 4 });
  lines.push({ text: data.designation, size: 12, bold: false, gapAfter: 4 });
  lines.push({
    text: [data.email, data.phone, data.location].filter(Boolean).join('  |  '),
    size: 9,
    gapAfter: 12,
  });

  if (data.careerObjective) {
    lines.push({ text: 'CAREER OBJECTIVE', size: 11, bold: true, gapAfter: 4 });
    for (const line of wrapText(data.careerObjective, 88)) {
      lines.push({ text: line, size: 9.5, gapAfter: 2 });
    }
    lines.push({ text: '', size: 8, gapAfter: 6 });
  }

  if (data.experiences.length > 0) {
    lines.push({ text: 'EXPERIENCE', size: 11, bold: true, gapAfter: 4 });
    for (const exp of data.experiences) {
      lines.push({
        text: `${exp.designation} - ${exp.companyName} (${exp.duration})`,
        size: 10,
        bold: true,
        gapAfter: 2,
      });
      for (const bullet of exp.responsibilities.slice(0, 3)) {
        for (const wrapped of wrapText(`- ${bullet}`, 86)) {
          lines.push({ text: wrapped, size: 9, gapAfter: 2 });
        }
      }
      lines.push({ text: '', size: 6, gapAfter: 4 });
    }
  }

  if (data.education.length > 0) {
    lines.push({ text: 'EDUCATION', size: 11, bold: true, gapAfter: 4 });
    for (const edu of data.education) {
      const gpa = edu.cgpa ? ` | CGPA: ${edu.cgpa}` : '';
      const dept = edu.department?.trim() || '';
      const hasDept = dept && dept.toUpperCase() !== 'N/A';
      const heading = !hasDept
        ? edu.degree
        : /\bin\b/i.test(edu.degree)
          ? `${edu.degree} - ${dept}`
          : `${edu.degree} in ${dept}`;
      lines.push({
        text: heading,
        size: 10,
        bold: true,
        gapAfter: 2,
      });
      lines.push({
        text: `${edu.institution} (${edu.duration})${gpa}`,
        size: 9,
        gapAfter: 5,
      });
    }
  }

  if (data.skills.length > 0) {
    lines.push({ text: 'CORE SKILLS', size: 11, bold: true, gapAfter: 4 });
    for (const line of wrapText(data.skills.join(', '), 88)) {
      lines.push({ text: line, size: 9.5, gapAfter: 2 });
    }
  }

  const streamCommands: string[] = ['BT'];
  let y = 752;
  for (const line of lines) {
    if (y < 52) break;
    if (line.text) {
      const font = line.bold ? '/F2' : '/F1';
      streamCommands.push(`${font} ${line.size} Tf`);
      streamCommands.push(`1 0 0 1 50 ${y} Tm`);
      streamCommands.push(`(${escapePdfText(line.text)}) Tj`);
    }
    y -= line.size + (line.gapAfter ?? 3);
  }
  streamCommands.push('ET');
  const streamBody = streamCommands.join('\n');
  const encoder = new TextEncoder();
  const streamByteLength = encoder.encode(streamBody).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamByteLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return encoder.encode(pdf);
}
