import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { PortfolioDataResponse } from './types/portfolio.ts';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { apiFetch } from './lib/apiClient.ts';

const BlogListPage = lazy(() =>
  import('./pages/BlogListPage.tsx').then((m) => ({ default: m.BlogListPage })),
);
const BlogPostPage = lazy(() =>
  import('./pages/BlogPostPage.tsx').then((m) => ({ default: m.BlogPostPage })),
);
const ResumePage = lazy(() =>
  import('./pages/ResumePage.tsx').then((m) => ({ default: m.ResumePage })),
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage.tsx').then((m) => ({ default: m.AdminPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage.tsx').then((m) => ({ default: m.NotFoundPage })),
);

function RouteFallback() {
  return (
    <div className="min-h-[60vh] bg-[#FFF6F0] px-4 py-12 dark:bg-[#141016]">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-[#F5E4E8] dark:bg-[#231B24]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#F5E4E8] dark:bg-[#231B24]" />
      </div>
    </div>
  );
}

function PageViewTracker() {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    apiFetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: location.pathname,
        referrer: typeof document !== 'undefined' ? document.referrer : '',
      }),
    }).catch(() => {});
  }, [location.pathname]);

  return null;
}

function AppShell() {
  const [data, setData] = useState<PortfolioDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPortfolio = useCallback(async () => {
    try {
      const res = await apiFetch('/api/portfolio');
      if (!res.ok) throw new Error('Unable to load portfolio data.');
      const json = (await res.json()) as PortfolioDataResponse;
      setData(json);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error loading portfolio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortfolio();
  }, [fetchPortfolio]);

  useEffect(() => {
    if (data?.profile?.fullName) {
      document.title = `${data.profile.fullName} — ${data.profile.designation}`;
    }
  }, [data?.profile?.fullName, data?.profile?.designation]);

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-[#FFF6F0] px-4 py-12 dark:bg-[#141016]">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="h-14 animate-pulse rounded-xl bg-[#F5E4E8] dark:bg-[#231B24]" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-2xl bg-[#F5E4E8] lg:col-span-6 dark:bg-[#231B24]" />
            <div className="h-80 animate-pulse rounded-2xl bg-[#F5E4E8] lg:col-span-6 dark:bg-[#231B24]" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF6F0] px-4 text-center dark:bg-[#141016]">
        <h1 className="font-display text-2xl font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
          Unable to Load Portfolio
        </h1>
        <p className="mt-2 text-sm text-[#5C5458] dark:text-[#B8ADB3]">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchPortfolio();
          }}
          className="mt-5 rounded-full bg-[#CC5A7A] px-6 py-2.5 text-xs font-semibold text-white dark:bg-[#E57A98] dark:text-[#141016]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <>
      <PageViewTracker />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route
            path="/admin"
            element={<AdminPage onPortfolioChanged={fetchPortfolio} />}
          />
          <Route
            path="*"
            element={
              <div className="flex min-h-screen flex-col bg-[#FFF6F0] dark:bg-[#141016]">
                <Navbar brandName={data.profile.fullName} />
                <div className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage data={data} />} />
                    <Route
                      path="/blog"
                      element={
                        <BlogListPage
                          posts={data.blogPosts}
                          categories={data.blogCategories}
                        />
                      }
                    />
                    <Route path="/blog/:slug" element={<BlogPostPage />} />
                    <Route path="/resume" element={<ResumePage data={data} />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </div>
                <Footer profile={data.profile} socialLinks={data.socialLinks} />
              </div>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
