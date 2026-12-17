import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blogCategories,
  blogPosts,
  education,
  experiences,
  profileSettings,
  projects,
  skillCategories,
  skills,
  socialLinks,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const [{ value: profileCount }] = await db.select({ value: count() }).from(profileSettings);

  if (profileCount === 0) {
    await db.insert(profileSettings).values({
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
    });
  }

  const [{ value: socialCount }] = await db.select({ value: count() }).from(socialLinks);
  if (socialCount === 0) {
    await db.insert(socialLinks).values([
      {
        platform: 'linkedin',
        label: 'LinkedIn',
        url: 'https://www.linkedin.com',
        displayOrder: 1,
      },
      {
        platform: 'behance',
        label: 'Behance Portfolio',
        url: 'https://www.behance.net',
        displayOrder: 2,
      },
      {
        platform: 'email',
        label: 'Email',
        url: 'mailto:humayrakabbo07@gmail.com',
        displayOrder: 3,
      },
    ]);
  }

  const [{ value: expCount }] = await db.select({ value: count() }).from(experiences);
  if (expCount === 0) {
    await db.insert(experiences).values([
      {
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
    ]);
  }

  const [{ value: eduCount }] = await db.select({ value: count() }).from(education);
  if (eduCount === 0) {
    await db.insert(education).values([
      {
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
        institution: 'Khagail High School',
        degree: 'SSC',
        department: 'Science',
        cgpa: '4.71 out of 5',
        duration: '2 Years',
        graduationYear: '2020',
        highlights: [],
        displayOrder: 3,
      },
    ]);
  }

  const [{ value: catCount }] = await db.select({ value: count() }).from(skillCategories);
  if (catCount === 0) {
    const insertedCategories = await db
      .insert(skillCategories)
      .values([
        {
          name: 'Teaching & Classroom Pedagogy',
          slug: 'teaching-pedagogy',
          description: 'Curriculum design, student engagement, and inclusive instruction',
          displayOrder: 1,
        },
        {
          name: 'Graphic Design & Brand Craft',
          slug: 'graphic-design',
          description: 'Visual identity, editorial layout, typography, and print design',
          displayOrder: 2,
        },
        {
          name: 'Design & Classroom Tools',
          slug: 'design-tools',
          description: 'Creative software, publishing workflows, and digital teaching platforms',
          displayOrder: 3,
        },
        {
          name: 'Collaboration & Soft Skills',
          slug: 'collaboration-soft-skills',
          description: 'Communication, mentorship, and freelance client management',
          displayOrder: 4,
        },
      ])
      .returning();

    const bySlug = new Map(insertedCategories.map((c) => [c.slug, c.id]));

    await db.insert(skills).values([
      { categoryId: bySlug.get('teaching-pedagogy')!, name: 'Lesson & Curriculum Planning', proficiency: 95, skillType: 'technical', displayOrder: 1 },
      { categoryId: bySlug.get('teaching-pedagogy')!, name: 'Classroom Management & Empathy', proficiency: 94, skillType: 'soft', displayOrder: 2 },
      { categoryId: bySlug.get('teaching-pedagogy')!, name: 'Differentiated Assessment & Rubrics', proficiency: 91, skillType: 'technical', displayOrder: 3 },
      { categoryId: bySlug.get('teaching-pedagogy')!, name: 'Visual Learning Aids & Storyboarding', proficiency: 94, skillType: 'technical', displayOrder: 4 },

      { categoryId: bySlug.get('graphic-design')!, name: 'Brand Identity & Logo Systems', proficiency: 94, skillType: 'technical', displayOrder: 1 },
      { categoryId: bySlug.get('graphic-design')!, name: 'Typography & Editorial Layout', proficiency: 93, skillType: 'technical', displayOrder: 2 },
      { categoryId: bySlug.get('graphic-design')!, name: 'Print Production & Pre-Press', proficiency: 89, skillType: 'technical', displayOrder: 3 },
      { categoryId: bySlug.get('graphic-design')!, name: 'Packaging & Stationery Design', proficiency: 88, skillType: 'technical', displayOrder: 4 },

      { categoryId: bySlug.get('design-tools')!, name: 'Adobe Illustrator', proficiency: 94, skillType: 'tool', displayOrder: 1 },
      { categoryId: bySlug.get('design-tools')!, name: 'Adobe InDesign', proficiency: 92, skillType: 'tool', displayOrder: 2 },
      { categoryId: bySlug.get('design-tools')!, name: 'Adobe Photoshop', proficiency: 90, skillType: 'tool', displayOrder: 3 },
      { categoryId: bySlug.get('design-tools')!, name: 'Figma & Canva for Education', proficiency: 92, skillType: 'tool', displayOrder: 4 },

      { categoryId: bySlug.get('collaboration-soft-skills')!, name: 'Parent & Student Communication', proficiency: 95, skillType: 'soft', displayOrder: 1 },
      { categoryId: bySlug.get('collaboration-soft-skills')!, name: 'Client Discovery & Creative Briefs', proficiency: 91, skillType: 'soft', displayOrder: 2 },
      { categoryId: bySlug.get('collaboration-soft-skills')!, name: 'Bilingual Content Editing', proficiency: 89, skillType: 'language', displayOrder: 3 },
      { categoryId: bySlug.get('collaboration-soft-skills')!, name: 'Workshop & Art Club Facilitation', proficiency: 92, skillType: 'soft', displayOrder: 4 },
    ]);
  }

  const [{ value: projCount }] = await db.select({ value: count() }).from(projects);
  if (projCount === 0) {
    await db.insert(projects).values([
      {
        title: 'Blooming Readers Workbook Series',
        slug: 'blooming-readers-workbook-series',
        shortDescription:
          'A structured 64-page primary literacy and creative writing workbook series designed for Grades 2–4 classrooms.',
        overview:
          'Blooming Readers combines gentle typographic hierarchy, guided reading prompts, and structured margin space to help young students build confidence in English comprehension and storytelling.',
        problemStatement:
          'Standard school worksheets often felt visually crowded, causing early readers to lose their place and feel overwhelmed during independent study.',
        architecture:
          'Built on an 8-point baseline grid in Adobe InDesign with generous line height, custom vector icon cues created in Illustrator, and step-by-step scaffolding across 12 thematic units.',
        challengesSolutions:
          'Balanced high readability on monochrome school printers by testing grayscale contrast ratios and replacing heavy dark fills with crisp hairline boxes and open writing guides.',
        techStack: ['Adobe InDesign', 'Adobe Illustrator', 'Curriculum Design', 'Print Typography'],
        categoryTags: ['Educational Design', 'Editorial Print', 'Teaching'],
        thumbnailUrl: '',
        liveDemoUrl: '',
        githubUrl: '',
        featured: true,
        displayOrder: 1,
      },
      {
        title: 'Saffron & Sage Artisan Bakery Identity',
        slug: 'saffron-sage-bakery-identity',
        shortDescription:
          'Complete freelance brand identity, botanical wordmark, packaging sleeves, and menu typography for a neighborhood bakery.',
        overview:
          'A warm, understated visual identity commissioned by an independent sourdough and pastry kitchen seeking a timeless neighborhood presence across storefronts, paper bags, and seasonal gift boxes.',
        problemStatement:
          'The client previously relied on inconsistent social graphics and generic labels that failed to reflect the handcrafted quality of their small-batch baking.',
        architecture:
          'Developed a classic serif wordmark paired with a clean sans-serif menu system, custom botanical emblem stamps, two-color kraft packaging templates, and a concise brand style guide.',
        challengesSolutions:
          'Kept packaging print costs sustainable for a small business by designing crisp single-ink stamp and two-color sticker layouts adaptable across box sizes.',
        techStack: ['Adobe Illustrator', 'Adobe Photoshop', 'Brand Identity', 'Packaging Print'],
        categoryTags: ['Brand Identity', 'Packaging', 'Freelance'],
        thumbnailUrl: '',
        liveDemoUrl: '',
        githubUrl: '',
        featured: true,
        displayOrder: 2,
      },
      {
        title: 'Kindle & Canvas School Literary Magazine',
        slug: 'kindle-canvas-literary-magazine',
        shortDescription:
          'Editorial art direction and annual print publication mentoring Grade 6–8 students through writing, layout, and publishing.',
        overview:
          'An annual 48-page anthology celebrating student poetry, short fiction, and reflections—designed through a collaborative after-school editorial club.',
        problemStatement:
          'Students needed an authentic publishing workflow that honored their voices in print while teaching real-world editorial deadlines and visual hierarchy.',
        architecture:
          'Guided a twelve-student editorial team from manuscript proofreading and pull-quote curation to a refined Swiss-inspired two-column InDesign layout ready for local offset printing.',
        challengesSolutions:
          'Created modular page templates in InDesign and Canva so student editors could place essays and poetry cleanly while keeping margins, folios, and typography consistent.',
        techStack: ['Adobe InDesign', 'Figma', 'Student Mentorship', 'Editorial Layout'],
        categoryTags: ['Editorial Print', 'Typography', 'Teaching'],
        thumbnailUrl: '',
        liveDemoUrl: '',
        githubUrl: '',
        featured: false,
        displayOrder: 3,
      },
    ]);
  }

  const [{ value: blogCatCount }] = await db.select({ value: count() }).from(blogCategories);
  if (blogCatCount === 0) {
    const insertedBlogCats = await db
      .insert(blogCategories)
      .values([
        {
          name: 'Teaching & Pedagogy',
          slug: 'teaching-pedagogy',
          description: 'Classroom craft, visual literacy, and thoughtful lesson design',
        },
        {
          name: 'Graphic Design',
          slug: 'graphic-design',
          description: 'Typography, brand identity, print craft, and visual clarity',
        },
        {
          name: 'Creative Practice',
          slug: 'creative-practice',
          description: 'Reflections on balancing education and freelance studio work',
        },
      ])
      .returning();

    const catBySlug = new Map(insertedBlogCats.map((c) => [c.slug, c.id]));

    await db.insert(blogPosts).values([
      {
        categoryId: catBySlug.get('teaching-pedagogy')!,
        title: 'How Visual Hierarchy Transforms Elementary Worksheets',
        slug: 'how-visual-hierarchy-transforms-worksheets',
        excerpt:
          'Applying graphic design principles like generous whitespace, clear numbering, and calm typography helps young students focus with less anxiety.',
        coverImageUrl: '',
        readingTimeMinutes: 3,
        status: 'published',
        featured: true,
        contentMarkdown: `## Designing Pages for Young Attention Spans

When a classroom worksheet feels cluttered, students spend mental energy figuring out *where* to look before they even begin thinking about the question. As both a teacher and a graphic designer, I treat every handout as a small piece of editorial design.

### Three Small Shifts That Change Classroom Focus

1. **Generous Margins and Line Spacing**: Leaving breathing room around prompts lowers cognitive overwhelm and gives students space for neat handwriting.
2. **Consistent Section Cues**: Using one clear typographic style for directions and another for questions builds instant familiarity week after week.
3. **High-Contrast Print Readiness**: Most school copiers print in monochrome. Designing with crisp line weights and open boxes ensures clarity even on recycled paper.

> Thoughtful layout is not decoration—in a classroom, clear visual hierarchy is an act of care for every learner.`,
      },
      {
        categoryId: catBySlug.get('graphic-design')!,
        title: 'Building Calm Brand Identities with Restrained Typography',
        slug: 'building-calm-brand-identities-typography',
        excerpt:
          'Why independent businesses and educators connect more deeply with honest serif-and-sans pairings than with passing visual trends.',
        coverImageUrl: '',
        readingTimeMinutes: 3,
        status: 'published',
        featured: false,
        contentMarkdown: `## Restraint Outlasts Decoration

Many freelance clients arrive asking for an elaborate emblem or five competing colors, worried that simplicity might feel plain. Yet the identities that endure across packaging, stationery, and digital screens are almost always anchored by two things: proportion and type.

### My Typography Checklist for Small Brands

- **Pair Contrast with Harmony**: An expressive editorial serif for headings balanced by a clean humanist sans-serif for everyday menus, labels, and captions.
- **Test at Small Sizes First**: A wordmark should read effortlessly on a 25mm kraft sticker as well as a storefront banner.
- **Let Whitespace Carry Confidence**: Giving text room to breathe signals care, craftsmanship, and clarity.

When typography works quietly and reliably, the client’s craft stays at the center of attention.`,
      },
      {
        categoryId: catBySlug.get('creative-practice')!,
        title: 'Balancing Classroom Teaching with Freelance Graphic Design',
        slug: 'balancing-classroom-teaching-freelance-design',
        excerpt:
          'How the patience and clarity practiced in school teaching enrich client collaborations—and how design craft sharpens classroom storytelling.',
        coverImageUrl: '',
        readingTimeMinutes: 3,
        status: 'published',
        featured: false,
        contentMarkdown: `## Two Practices, One Purpose

People often ask whether classroom teaching and freelance graphic design feel like completely separate worlds. In reality, they feed each other every single week.

### What Teaching Brings to Design

Working with students teaches you to listen closely, ask gentle clarifying questions, and explain visual decisions without jargon. Those same habits turn client discovery conversations into calm, collaborative partnerships.

### What Design Brings to the Classroom

Graphic design trains an eye for pacing, rhythm, and clarity. Whether organizing a bulletin board, crafting a reading guide, or mentoring students on their first literary magazine, visual discipline helps every idea land clearly.`,
      },
    ]);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
