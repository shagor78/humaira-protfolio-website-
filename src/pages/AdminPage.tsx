import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  FileText,
  LogOut,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import type {
  AdminAnalyticsResponse,
  ContactMessageItem,
  PortfolioDataResponse,
} from '../types/portfolio.ts';
import { useTheme } from '../context/ThemeContext.tsx';
import { apiFetch } from '../lib/apiClient.ts';
import { AdminAuthGate, type AdminUserSession } from '../components/admin/AdminAuthGate.tsx';
import { AdminAnalyticsPanel } from '../components/admin/AdminAnalyticsPanel.tsx';
import { AdminProfilePanel } from '../components/admin/AdminProfilePanel.tsx';
import { AdminBlogPanel } from '../components/admin/AdminBlogPanel.tsx';
import { AdminTimelinePanel } from '../components/admin/AdminTimelinePanel.tsx';
import { AdminMessagesPanel } from '../components/admin/AdminMessagesPanel.tsx';

type AdminTab =
  | 'overview'
  | 'profile'
  | 'blog'
  | 'timeline'
  | 'messages';

interface AdminOverviewPayload {
  portfolio: PortfolioDataResponse;
  analytics: AdminAnalyticsResponse;
  messages: ContactMessageItem[];
}

interface AdminPageProps {
  onPortfolioChanged: () => Promise<void>;
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'profile', label: 'Profile & Resume', icon: User },
  { id: 'blog', label: 'Journal Studio', icon: FileText },
  { id: 'timeline', label: 'Experience & Edu', icon: Briefcase },
  { id: 'messages', label: 'Messages', icon: Mail },
];

export function AdminPage({ onPortfolioChanged }: AdminPageProps) {
  const { theme, toggleTheme } = useTheme();
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserSession | null>(null);
  const [authProvider, setAuthProvider] = useState<'firebase' | 'session'>('session');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const authHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      let freshToken = token;
      if (authProvider === 'firebase') {
        const { auth } = await import('../lib/firebase.ts');
        if (auth.currentUser) {
          freshToken = await auth.currentUser.getIdToken();
          setToken(freshToken);
        }
      }

      const res = await apiFetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${freshToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        setToken(null);
        setAdminUser(null);
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to load admin overview.');
      }
      const json = (await res.json()) as AdminOverviewPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, authProvider]);

  useEffect(() => {
    if (token) {
      loadOverview();
    }
  }, [token, loadOverview]);

  const handleRefresh = async () => {
    await Promise.all([loadOverview(), onPortfolioChanged()]);
  };

  const handleLogout = async () => {
    if (authProvider === 'firebase') {
      const { logOutFirebase } = await import('../lib/firebase.ts');
      await logOutFirebase().catch(() => {});
    }
    setToken(null);
    setAdminUser(null);
    setData(null);
  };

  if (!token || !adminUser) {
    return (
      <AdminAuthGate
        onAuthenticated={(newToken, user, provider) => {
          setToken(newToken);
          setAdminUser(user);
          setAuthProvider(provider);
        }}
      />
    );
  }

  const activeLabel = TABS.find((t) => t.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="flex min-h-screen bg-[#FCF9F8] text-[#1C1624] dark:bg-[#120F17] dark:text-[#F5F1F7]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#EAE0E4] bg-white p-5 lg:flex dark:border-[#2C2436] dark:bg-[#16111E]">
        <div>
          <Link
            to="/"
            className="block font-display text-lg font-semibold text-[#1C1624] dark:text-[#F5F1F7]"
          >
            Portfolio Studio
          </Link>
          <p className="mt-1 truncate text-xs text-[#5E5468] dark:text-[#A99EB8]">
            {adminUser.email}
          </p>

          <nav aria-label="Admin sections" className="mt-8 space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#EFE5F3] text-[#5B3A6D] dark:bg-[#2A2035] dark:text-[#E5C9F2]'
                      : 'text-[#5E5468] hover:bg-[#F7F1F4] hover:text-[#1C1624] dark:text-[#B3A8C0] dark:hover:bg-[#1E1828]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                  {tab.id === 'messages' &&
                    data &&
                    data.analytics.totals.unreadMessagesCount > 0 && (
                      <span className="ml-auto font-mono text-[11px] tabular-nums">
                        {data.analytics.totals.unreadMessagesCount}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#EAE0E4] px-3 py-2 text-xs font-semibold text-[#4D4459] hover:bg-[#F7F1F4] dark:border-[#2C2436] dark:text-[#C5BBD2] dark:hover:bg-[#211B2B]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[#EAE0E4] bg-white px-4 sm:px-6 dark:border-[#2C2436] dark:bg-[#16111E]">
          <div className="flex items-center gap-2 text-xs text-[#5E5468] dark:text-[#A99EB8]">
            <span>Admin</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAE0E4] dark:border-[#2C2436]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/"
              className="inline-flex min-h-[36px] items-center rounded-lg border border-[#DED2D8] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#F5EEF3] dark:border-[#32293E] dark:hover:bg-[#211B2B]"
            >
              View Public Site
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 lg:hidden dark:bg-[#C49BD4] dark:text-[#140F1A]"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Mobile/Tablet Section Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#EAE0E4] bg-[#FAF5F8] px-4 py-2.5 lg:hidden dark:border-[#2C2436] dark:bg-[#15111C]">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#6D4C7D] text-white dark:bg-[#C49BD4] dark:text-[#140F1A]'
                  : 'bg-white text-[#5E5468] dark:bg-[#1E1828] dark:text-[#B3A8C0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {error && (
            <div className="mb-6 rounded-xl border border-[#E6B8C3] bg-[#FFF5F7] p-4 text-xs text-[#84203B] dark:border-[#6B2D3E] dark:bg-[#2A161D] dark:text-[#F8C8D4]">
              {error}
            </div>
          )}

          {loading && !data ? (
            <div className="space-y-4">
              <div className="h-28 animate-pulse rounded-xl bg-[#EFE7EC] dark:bg-[#231C2D]" />
              <div className="h-64 animate-pulse rounded-xl bg-[#EFE7EC] dark:bg-[#231C2D]" />
            </div>
          ) : data ? (
            <>
              {activeTab === 'overview' && (
                <AdminAnalyticsPanel analytics={data.analytics} />
              )}
              {activeTab === 'profile' && (
                <AdminProfilePanel
                  profile={data.portfolio.profile}
                  socialLinks={data.portfolio.socialLinks}
                  experiences={data.portfolio.experiences}
                  education={data.portfolio.education}
                  authHeaders={authHeaders}
                  onRefresh={handleRefresh}
                />
              )}
              {activeTab === 'blog' && (
                <AdminBlogPanel
                  posts={data.portfolio.blogPosts}
                  categories={data.portfolio.blogCategories}
                  authHeaders={authHeaders}
                  onRefresh={handleRefresh}
                />
              )}
              {activeTab === 'timeline' && (
                <AdminTimelinePanel
                  experiences={data.portfolio.experiences}
                  education={data.portfolio.education}
                  authHeaders={authHeaders}
                  onRefresh={handleRefresh}
                />
              )}
              {activeTab === 'messages' && (
                <AdminMessagesPanel
                  messages={data.messages}
                  authHeaders={authHeaders}
                  onRefresh={handleRefresh}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
