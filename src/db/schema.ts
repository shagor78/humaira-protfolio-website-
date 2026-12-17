import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at'),
});

export const profileSettings = pgTable('profile_settings', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  designation: text('designation').notNull(),
  tagline: text('tagline').notNull(),
  shortIntro: text('short_intro').notNull(),
  aboutIntro: text('about_intro').notNull(),
  careerObjective: text('career_objective').notNull(),
  educationSummary: text('education_summary').notNull(),
  professionalInterests: text('professional_interests').notNull(),
  careerGoals: text('career_goals').notNull(),
  location: text('location').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  profileImageUrl: text('profile_image_url').notNull(),
  resumePdfUrl: text('resume_pdf_url').notNull().default('/api/resume/download'),
  resumeFilename: text('resume_filename').notNull().default('Resume.pdf'),
  githubUsername: text('github_username').notNull().default(''),
  typingRoles: jsonb('typing_roles').$type<string[]>().notNull().default([]),
  achievements: jsonb('achievements').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const socialLinks = pgTable('social_links', {
  id: serial('id').primaryKey(),
  platform: text('platform').notNull(),
  label: text('label').notNull(),
  url: text('url').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const experiences = pgTable('experiences', {
  id: serial('id').primaryKey(),
  designation: text('designation').notNull(),
  companyName: text('company_name').notNull(),
  duration: text('duration').notNull(),
  location: text('location').notNull(),
  summary: text('summary').notNull(),
  responsibilities: jsonb('responsibilities').$type<string[]>().notNull().default([]),
  technologies: jsonb('technologies').$type<string[]>().notNull().default([]),
  isCurrent: boolean('is_current').notNull().default(false),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const education = pgTable('education', {
  id: serial('id').primaryKey(),
  institution: text('institution').notNull(),
  degree: text('degree').notNull(),
  department: text('department').notNull(),
  cgpa: text('cgpa').notNull().default(''),
  duration: text('duration').notNull(),
  graduationYear: text('graduation_year').notNull(),
  highlights: jsonb('highlights').$type<string[]>().notNull().default([]),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const skillCategories = pgTable('skill_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const skills = pgTable(
  'skills',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => skillCategories.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    proficiency: integer('proficiency').notNull().default(80),
    skillType: text('skill_type').notNull().default('technical'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('skills_category_idx').on(table.categoryId)],
);

export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescription: text('short_description').notNull(),
    overview: text('overview').notNull(),
    problemStatement: text('problem_statement').notNull(),
    architecture: text('architecture').notNull(),
    challengesSolutions: text('challenges_solutions').notNull(),
    techStack: jsonb('tech_stack').$type<string[]>().notNull().default([]),
    categoryTags: jsonb('category_tags').$type<string[]>().notNull().default([]),
    thumbnailUrl: text('thumbnail_url').notNull(),
    liveDemoUrl: text('live_demo_url').notNull().default(''),
    githubUrl: text('github_url').notNull().default(''),
    featured: boolean('featured').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('projects_slug_idx').on(table.slug)],
);

export const projectImages = pgTable(
  'project_images',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    imageUrl: text('image_url').notNull(),
    caption: text('caption').notNull().default(''),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('project_images_project_idx').on(table.projectId)],
);

export const blogCategories = pgTable('blog_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blogPosts = pgTable(
  'blog_posts',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id').references(() => blogCategories.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    excerpt: text('excerpt').notNull(),
    contentMarkdown: text('content_markdown').notNull(),
    coverImageUrl: text('cover_image_url').notNull().default(''),
    readingTimeMinutes: integer('reading_time_minutes').notNull().default(4),
    status: text('status').notNull().default('published'),
    featured: boolean('featured').notNull().default(false),
    publishedAt: timestamp('published_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('blog_posts_slug_idx').on(table.slug),
    index('blog_posts_status_idx').on(table.status),
  ],
);

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  ipHash: text('ip_hash').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const pageViews = pgTable(
  'page_views',
  {
    id: serial('id').primaryKey(),
    path: text('path').notNull(),
    referrer: text('referrer').notNull().default(''),
    userAgent: text('user_agent').notNull().default(''),
    viewedAt: timestamp('viewed_at').defaultNow().notNull(),
  },
  (table) => [index('page_views_viewed_at_idx').on(table.viewedAt)],
);

export const projectViews = pgTable(
  'project_views',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    viewedAt: timestamp('viewed_at').defaultNow().notNull(),
  },
  (table) => [index('project_views_project_idx').on(table.projectId)],
);

export const blogViews = pgTable(
  'blog_views',
  {
    id: serial('id').primaryKey(),
    blogPostId: integer('blog_post_id')
      .references(() => blogPosts.id, { onDelete: 'cascade' })
      .notNull(),
    viewedAt: timestamp('viewed_at').defaultNow().notNull(),
  },
  (table) => [index('blog_views_post_idx').on(table.blogPostId)],
);

export const skillCategoriesRelations = relations(skillCategories, ({ many }) => ({
  skills: many(skills),
}));

export const skillsRelations = relations(skills, ({ one }) => ({
  category: one(skillCategories, {
    fields: [skills.categoryId],
    references: [skillCategories.id],
  }),
}));

export const projectsRelations = relations(projects, ({ many }) => ({
  images: many(projectImages),
  views: many(projectViews),
}));

export const projectImagesRelations = relations(projectImages, ({ one }) => ({
  project: one(projects, {
    fields: [projectImages.projectId],
    references: [projects.id],
  }),
}));

export const blogCategoriesRelations = relations(blogCategories, ({ many }) => ({
  posts: many(blogPosts),
}));

export const blogPostsRelations = relations(blogPosts, ({ one, many }) => ({
  category: one(blogCategories, {
    fields: [blogPosts.categoryId],
    references: [blogCategories.id],
  }),
  views: many(blogViews),
}));

export const projectViewsRelations = relations(projectViews, ({ one }) => ({
  project: one(projects, {
    fields: [projectViews.projectId],
    references: [projects.id],
  }),
}));

export const blogViewsRelations = relations(blogViews, ({ one }) => ({
  post: one(blogPosts, {
    fields: [blogViews.blogPostId],
    references: [blogPosts.id],
  }),
}));
