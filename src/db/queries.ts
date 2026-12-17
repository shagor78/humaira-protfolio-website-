import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blogCategories,
  blogPosts,
  blogViews,
  contactMessages,
  education,
  experiences,
  pageViews,
  profileSettings,
  projectImages,
  projects,
  projectViews,
  skillCategories,
  skills,
  socialLinks,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';

function wrapDbError(context: string, error: unknown): Error {
  console.error(`${context}:`, error);
  return new Error('Database operation failed. Please try again shortly.', { cause: error });
}

export async function getPublicPortfolioData() {
  try {
    await ensureSeeded();

    const [profileRow] = await db.select().from(profileSettings).limit(1);
    const links = await db.select().from(socialLinks).orderBy(asc(socialLinks.displayOrder), asc(socialLinks.id));
    const expRows = await db.select().from(experiences).orderBy(asc(experiences.displayOrder), desc(experiences.id));
    const eduRows = await db.select().from(education).orderBy(asc(education.displayOrder), desc(education.id));

    const skillCats = await db
      .select()
      .from(skillCategories)
      .orderBy(asc(skillCategories.displayOrder), asc(skillCategories.id));
    const skillRows = await db.select().from(skills).orderBy(asc(skills.displayOrder), asc(skills.id));

    const projectRows = await db
      .select()
      .from(projects)
      .orderBy(desc(projects.featured), asc(projects.displayOrder), desc(projects.createdAt));

    const imageRows = await db
      .select()
      .from(projectImages)
      .orderBy(asc(projectImages.displayOrder), asc(projectImages.id));

    const projectViewCounts = await db
      .select({
        projectId: projectViews.projectId,
        count: sql<number>`count(${projectViews.id})::int`,
      })
      .from(projectViews)
      .groupBy(projectViews.projectId);

    const projectViewMap = new Map(projectViewCounts.map((v) => [v.projectId, v.count]));
    const imageMap = new Map<number, typeof imageRows>();
    for (const img of imageRows) {
      const list = imageMap.get(img.projectId) ?? [];
      list.push(img);
      imageMap.set(img.projectId, list);
    }

    const blogCats = await db.select().from(blogCategories).orderBy(asc(blogCategories.name));
    const blogCatMap = new Map(blogCats.map((c) => [c.id, c]));

    const postRows = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.status, 'published'))
      .orderBy(desc(blogPosts.featured), desc(blogPosts.publishedAt));

    const blogViewCounts = await db
      .select({
        blogPostId: blogViews.blogPostId,
        count: sql<number>`count(${blogViews.id})::int`,
      })
      .from(blogViews)
      .groupBy(blogViews.blogPostId);
    const blogViewMap = new Map(blogViewCounts.map((v) => [v.blogPostId, v.count]));

    return {
      profile: profileRow,
      socialLinks: links,
      experiences: expRows,
      education: eduRows,
      skillCategories: skillCats.map((cat) => ({
        ...cat,
        skills: skillRows.filter((s) => s.categoryId === cat.id),
      })),
      projects: projectRows.map((p) => ({
        ...p,
        viewCount: projectViewMap.get(p.id) ?? 0,
        images: imageMap.get(p.id) ?? [],
      })),
      blogCategories: blogCats,
      blogPosts: postRows.map((post) => {
        const cat = post.categoryId ? blogCatMap.get(post.categoryId) : undefined;
        return {
          ...post,
          categoryName: cat?.name ?? null,
          categorySlug: cat?.slug ?? null,
          viewCount: blogViewMap.get(post.id) ?? 0,
        };
      }),
    };
  } catch (error) {
    throw wrapDbError('getPublicPortfolioData failed', error);
  }
}

export async function getProjectBySlug(slug: string, recordView: boolean) {
  try {
    await ensureSeeded();
    const [proj] = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
    if (!proj) return null;

    if (recordView) {
      await db.insert(projectViews).values({ projectId: proj.id });
    }

    const images = await db
      .select()
      .from(projectImages)
      .where(eq(projectImages.projectId, proj.id))
      .orderBy(asc(projectImages.displayOrder), asc(projectImages.id));

    const [{ count: viewsCount }] = await db
      .select({ count: sql<number>`count(${projectViews.id})::int` })
      .from(projectViews)
      .where(eq(projectViews.projectId, proj.id));

    return {
      ...proj,
      viewCount: viewsCount ?? 0,
      images,
    };
  } catch (error) {
    throw wrapDbError('getProjectBySlug failed', error);
  }
}

export async function getBlogPostBySlug(slug: string, recordView: boolean) {
  try {
    await ensureSeeded();
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1);
    if (!post || post.status !== 'published') return null;

    if (recordView) {
      await db.insert(blogViews).values({ blogPostId: post.id });
    }

    const cats = await db.select().from(blogCategories);
    const catMap = new Map(cats.map((c) => [c.id, c]));

    const [{ count: viewsCount }] = await db
      .select({ count: sql<number>`count(${blogViews.id})::int` })
      .from(blogViews)
      .where(eq(blogViews.blogPostId, post.id));

    const allPublished = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.status, 'published'))
      .orderBy(desc(blogPosts.publishedAt));

    const related = allPublished
      .filter((p) => p.id !== post.id)
      .sort((a, b) => Number(b.categoryId === post.categoryId) - Number(a.categoryId === post.categoryId))
      .slice(0, 3)
      .map((p) => ({
        ...p,
        categoryName: p.categoryId ? catMap.get(p.categoryId)?.name ?? null : null,
        categorySlug: p.categoryId ? catMap.get(p.categoryId)?.slug ?? null : null,
        viewCount: 0,
      }));

    const cat = post.categoryId ? catMap.get(post.categoryId) : undefined;

    return {
      post: {
        ...post,
        categoryName: cat?.name ?? null,
        categorySlug: cat?.slug ?? null,
        viewCount: viewsCount ?? 0,
      },
      related,
    };
  } catch (error) {
    throw wrapDbError('getBlogPostBySlug failed', error);
  }
}

export async function getAdminAnalyticsData() {
  try {
    await ensureSeeded();

    const [{ totalPageViews }] = await db
      .select({ totalPageViews: sql<number>`count(*)::int` })
      .from(pageViews);
    const [{ totalProjectViews }] = await db
      .select({ totalProjectViews: sql<number>`count(*)::int` })
      .from(projectViews);
    const [{ totalBlogViews }] = await db
      .select({ totalBlogViews: sql<number>`count(*)::int` })
      .from(blogViews);
    const [{ projectsCount }] = await db
      .select({ projectsCount: sql<number>`count(*)::int` })
      .from(projects);
    const [{ publishedBlogsCount }] = await db
      .select({ publishedBlogsCount: sql<number>`count(*)::int` })
      .from(blogPosts)
      .where(eq(blogPosts.status, 'published'));
    const [{ draftBlogsCount }] = await db
      .select({ draftBlogsCount: sql<number>`count(*)::int` })
      .from(blogPosts)
      .where(eq(blogPosts.status, 'draft'));
    const [{ messagesCount }] = await db
      .select({ messagesCount: sql<number>`count(*)::int` })
      .from(contactMessages);
    const [{ unreadMessagesCount }] = await db
      .select({ unreadMessagesCount: sql<number>`count(*)::int` })
      .from(contactMessages)
      .where(eq(contactMessages.isRead, false));

    const topProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        slug: projects.slug,
        views: sql<number>`count(${projectViews.id})::int`,
      })
      .from(projects)
      .leftJoin(projectViews, eq(projects.id, projectViews.projectId))
      .groupBy(projects.id)
      .orderBy(desc(sql`count(${projectViews.id})`), asc(projects.id))
      .limit(5);

    const topBlogPosts = await db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        views: sql<number>`count(${blogViews.id})::int`,
      })
      .from(blogPosts)
      .leftJoin(blogViews, eq(blogPosts.id, blogViews.blogPostId))
      .groupBy(blogPosts.id)
      .orderBy(desc(sql`count(${blogViews.id})`), asc(blogPosts.id))
      .limit(5);

    const pageDaily = await db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${pageViews.viewedAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(pageViews)
      .where(sql`${pageViews.viewedAt} >= now() - interval '13 days'`)
      .groupBy(sql`date_trunc('day', ${pageViews.viewedAt})`);

    const projDaily = await db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${projectViews.viewedAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(projectViews)
      .where(sql`${projectViews.viewedAt} >= now() - interval '13 days'`)
      .groupBy(sql`date_trunc('day', ${projectViews.viewedAt})`);

    const blogDaily = await db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${blogViews.viewedAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(blogViews)
      .where(sql`${blogViews.viewedAt} >= now() - interval '13 days'`)
      .groupBy(sql`date_trunc('day', ${blogViews.viewedAt})`);

    const pageMap = new Map(pageDaily.map((r) => [r.day, r.count]));
    const projMap = new Map(projDaily.map((r) => [r.day, r.count]));
    const blogMap = new Map(blogDaily.map((r) => [r.day, r.count]));

    const viewsByDay: Array<{
      date: string;
      pageViews: number;
      projectViews: number;
      blogViews: number;
    }> = [];

    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      viewsByDay.push({
        date: iso.slice(5),
        pageViews: pageMap.get(iso) ?? 0,
        projectViews: projMap.get(iso) ?? 0,
        blogViews: blogMap.get(iso) ?? 0,
      });
    }

    return {
      totals: {
        pageViews: totalPageViews,
        projectViews: totalProjectViews,
        blogViews: totalBlogViews,
        projectsCount,
        publishedBlogsCount,
        draftBlogsCount,
        messagesCount,
        unreadMessagesCount,
      },
      viewsByDay,
      topProjects,
      topBlogPosts,
    };
  } catch (error) {
    throw wrapDbError('getAdminAnalyticsData failed', error);
  }
}
