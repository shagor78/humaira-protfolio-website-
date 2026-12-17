export interface ProfileSettings {
  id: number;
  fullName: string;
  designation: string;
  tagline: string;
  shortIntro: string;
  aboutIntro: string;
  careerObjective: string;
  educationSummary: string;
  professionalInterests: string;
  careerGoals: string;
  location: string;
  email: string;
  phone: string;
  profileImageUrl: string;
  resumePdfUrl: string;
  resumeFilename: string;
  githubUsername: string;
  typingRoles: string[];
  achievements: string[];
  updatedAt: string;
}

export interface SocialLink {
  id: number;
  platform: string;
  label: string;
  url: string;
  displayOrder: number;
}

export interface ExperienceItem {
  id: number;
  designation: string;
  companyName: string;
  duration: string;
  location: string;
  summary: string;
  responsibilities: string[];
  technologies: string[];
  isCurrent: boolean;
  displayOrder: number;
}

export interface EducationItem {
  id: number;
  institution: string;
  degree: string;
  department: string;
  cgpa: string;
  duration: string;
  graduationYear: string;
  highlights: string[];
  displayOrder: number;
}

export interface SkillItem {
  id: number;
  categoryId: number;
  name: string;
  proficiency: number;
  skillType: string;
  displayOrder: number;
}

export interface SkillCategoryWithSkills {
  id: number;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  skills: SkillItem[];
}

export interface ProjectImageItem {
  id: number;
  projectId: number;
  imageUrl: string;
  caption: string;
  displayOrder: number;
}

export interface ProjectItem {
  id: number;
  title: string;
  slug: string;
  shortDescription: string;
  overview: string;
  problemStatement: string;
  architecture: string;
  challengesSolutions: string;
  techStack: string[];
  categoryTags: string[];
  thumbnailUrl: string;
  liveDemoUrl: string;
  githubUrl: string;
  featured: boolean;
  displayOrder: number;
  viewCount: number;
  images: ProjectImageItem[];
  createdAt: string;
  updatedAt: string;
}

export interface BlogCategoryItem {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface BlogPostItem {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  title: string;
  slug: string;
  excerpt: string;
  contentMarkdown: string;
  coverImageUrl: string;
  readingTimeMinutes: number;
  status: 'draft' | 'published';
  featured: boolean;
  viewCount: number;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PortfolioDataResponse {
  profile: ProfileSettings;
  socialLinks: SocialLink[];
  experiences: ExperienceItem[];
  education: EducationItem[];
  skillCategories: SkillCategoryWithSkills[];
  projects: ProjectItem[];
  blogCategories: BlogCategoryItem[];
  blogPosts: BlogPostItem[];
}

export interface GitHubPayload {
  configured: boolean;
  username: string;
  profile: {
    login: string;
    name: string;
    bio: string;
    avatarUrl: string;
    htmlUrl: string;
    publicRepos: number;
    followers: number;
    following: number;
    location: string;
  } | null;
  repos: Array<{
    id: number;
    name: string;
    description: string;
    htmlUrl: string;
    homepage: string;
    language: string;
    stargazersCount: number;
    forksCount: number;
    updatedAt: string;
  }>;
  error?: string;
}

export interface AdminAnalyticsResponse {
  totals: {
    pageViews: number;
    projectViews: number;
    blogViews: number;
    projectsCount: number;
    publishedBlogsCount: number;
    draftBlogsCount: number;
    messagesCount: number;
    unreadMessagesCount: number;
  };
  viewsByDay: Array<{
    date: string;
    pageViews: number;
    projectViews: number;
    blogViews: number;
  }>;
  topProjects: Array<{
    id: number;
    title: string;
    slug: string;
    views: number;
  }>;
  topBlogPosts: Array<{
    id: number;
    title: string;
    slug: string;
    views: number;
  }>;
}
