import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { BlogPostItem } from '../types/portfolio.ts';
import { formatViewCount } from '../utils/portfolio.ts';
import { apiFetch } from '../lib/apiClient.ts';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostItem | null>(null);
  const [related, setRelated] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    apiFetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error('Failed to load article');
        return res.json() as Promise<{ post: BlogPostItem; related: BlogPostItem[] }>;
      })
      .then((json) => {
        if (json?.post) {
          setPost(json.post);
          setRelated(json.related || []);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="h-8 w-56 animate-pulse rounded bg-[#F5E4E8] dark:bg-[#231B24]" />
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-[#F5E4E8] dark:bg-[#231B24]" />
      </main>
    );
  }

  if (notFound || !post) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
          Article Not Found
        </h1>
        <Link
          to="/blog"
          className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#CC5A7A] px-6 py-2 text-xs font-semibold text-white dark:bg-[#E57A98] dark:text-[#141016]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Blog
        </Link>
      </main>
    );
  }

  const formattedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <main className="bg-[#FFF6F0] py-14 sm:py-20 dark:bg-[#141016]">
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          to="/blog"
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Articles
        </Link>

        <header className="mt-6 border-b border-[#F0DCDF] pb-8 dark:border-[#2B2129]">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
            <span>{post.categoryName || 'Journal'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#6B5E64] dark:text-[#A3969D]">{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#6B5E64] tabular-nums dark:text-[#A3969D]">
              {post.readingTimeMinutes} min read
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#6B5E64] tabular-nums dark:text-[#A3969D]">
              {formatViewCount(post.viewCount)}
            </span>
          </div>

          <h1
            className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#1D1B1E] sm:text-5xl dark:text-[#F5EFF2]"
            style={{ textWrap: 'balance' }}
          >
            {post.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#4A4348] sm:text-lg dark:text-[#C5B7BE]">
            {post.excerpt}
          </p>
        </header>

        <div className="prose-editorial mt-10 text-[#2A2428] dark:text-[#ECE3E7]">
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
            {post.contentMarkdown}
          </ReactMarkdown>
        </div>

        {related.length > 0 && (
          <section className="mt-14 border-t border-[#F0DCDF] pt-10 dark:border-[#2B2129]">
            <h2 className="font-display text-2xl font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
              Related Articles
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/blog/${item.slug}`}
                  className="group border-t border-[#EED5DC] pt-4 transition-colors dark:border-[#30242C]"
                >
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
                    {item.categoryName || 'Journal'} · {item.readingTimeMinutes} min read
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#1D1B1E] group-hover:text-[#CC5A7A] dark:text-[#F5EFF2] dark:group-hover:text-[#E57A98]">
                    {item.title}
                  </h3>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#CC5A7A] dark:text-[#E57A98]">
                    Read essay
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
