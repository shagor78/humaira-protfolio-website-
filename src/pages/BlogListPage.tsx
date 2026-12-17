import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import type { BlogCategoryItem, BlogPostItem } from '../types/portfolio.ts';
import { filterBlogPosts, formatViewCount } from '../utils/portfolio.ts';

interface BlogListPageProps {
  posts: BlogPostItem[];
  categories: BlogCategoryItem[];
}

export function BlogListPage({ posts, categories }: BlogListPageProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filtered = useMemo(
    () => filterBlogPosts(posts, query, selectedCategory),
    [posts, query, selectedCategory],
  );

  return (
    <main className="min-h-[75vh] bg-[#FFF6F0] py-16 sm:py-20 dark:bg-[#141016]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Portfolio
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#CC5A7A] dark:text-[#E57A98]">
              Blog
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#1D1B1E] sm:text-5xl dark:text-[#F5EFF2]">
              Essays on Teaching &amp; Graphic Design
            </h1>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E64]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              aria-label="Search blog articles"
              className="min-h-[44px] w-full rounded-full border border-[#EAD0D6] bg-white pl-10 pr-4 text-sm text-[#1D1B1E] focus:border-[#CC5A7A] focus:outline-none dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2] dark:focus:border-[#E57A98]"
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter articles by category"
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-[#F0DCDF] pb-5 dark:border-[#2B2129]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#CC5A7A] text-white dark:bg-[#E57A98] dark:text-[#141016]'
                : 'border border-[#EAD0D6] bg-white text-[#5C5458] hover:text-[#1D1B1E] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#B8ADB3]'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.slug}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[#CC5A7A] text-white dark:bg-[#E57A98] dark:text-[#141016]'
                  : 'border border-[#EAD0D6] bg-white text-[#5C5458] hover:text-[#1D1B1E] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#B8ADB3]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 border-t border-dashed border-[#EAD0D6] py-12 text-center dark:border-[#372832]">
            <p className="text-sm text-[#5C5458] dark:text-[#B8ADB3]">
              No published articles matched your filter.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => {
              const dateText = new Date(post.publishedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              return (
                <article
                  key={post.id}
                  className="group flex flex-col justify-between border-t border-[#EED5DC] pt-6 dark:border-[#30242C]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
                      <span>{post.categoryName || 'Journal'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#6B5E64] dark:text-[#A3969D]">{dateText}</span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-[#1D1B1E] dark:text-[#F5EFF2]">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="transition-colors group-hover:text-[#CC5A7A] dark:group-hover:text-[#E57A98]"
                      >
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4A4348] dark:text-[#C5B7BE]">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between text-xs">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
                    >
                      Read Article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <span className="font-mono text-[#6B5E64] tabular-nums dark:text-[#A3969D]">
                      {post.readingTimeMinutes} min · {formatViewCount(post.viewCount)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
