import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { BlogPostItem } from '../types/portfolio.ts';

interface BlogSectionProps {
  posts: BlogPostItem[];
}

export function BlogSection({ posts }: BlogSectionProps) {
  const recentPosts = posts.slice(0, 3);

  return (
    <section
      id="blog"
      className="border-b border-[#F2E0DA] bg-[#FFF6F0] py-16 sm:py-24 dark:border-[#2B2129] dark:bg-[#141016]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
              Blog
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1D1B1E] sm:text-4xl dark:text-[#F5EFF2]">
              Essays on Teaching &amp; Design
            </h2>
          </div>

          <Link
            to="/blog"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#CC5A7A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E57A98]"
          >
            All Articles
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {recentPosts.length === 0 ? (
          <p className="mt-8 text-sm text-[#5C5458] dark:text-[#B8ADB3]">
            No published articles yet.
          </p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {recentPosts.map((post) => {
              const formattedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              return (
                <article
                  key={post.id}
                  className="flex flex-col justify-between border-t border-[#EED5DC] pt-5 dark:border-[#30242C]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#CC5A7A] dark:text-[#E57A98]">
                      <span>{post.categoryName || 'Editorial'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#5C5458] dark:text-[#B8ADB3]">{formattedDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#5C5458] tabular-nums dark:text-[#B8ADB3]">
                        {post.readingTimeMinutes} min read
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-[#1D1B1E] dark:text-[#F5EFF2]">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="hover:text-[#CC5A7A] dark:hover:text-[#E57A98]"
                      >
                        {post.title}
                      </Link>
                    </h3>

                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#4A4348] dark:text-[#C5B7BE]">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-5">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
                    >
                      Read Essay
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
