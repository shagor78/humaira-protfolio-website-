import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminAnalyticsResponse } from '../../types/portfolio.ts';
import { formatViewCount } from '../../utils/portfolio.ts';

interface AdminAnalyticsPanelProps {
  analytics: AdminAnalyticsResponse;
}

const truncateLabel = (v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v);

export function AdminAnalyticsPanel({ analytics }: AdminAnalyticsPanelProps) {
  const { totals, viewsByDay, topBlogPosts } = analytics;

  const stats = [
    { label: 'Total Website Visits', value: totals.pageViews },
    {
      label: 'Published Articles',
      value: totals.publishedBlogsCount,
      sub: `${totals.draftBlogsCount} drafts`,
    },
    {
      label: 'Total Article Reads',
      value: totals.blogViews,
    },
    {
      label: 'Inbox Messages',
      value: totals.messagesCount,
      sub: `${totals.unreadMessagesCount} unread`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#16141A] dark:text-[#F3F1F5]">
          Analytics Overview
        </h2>
        <p className="mt-1 text-xs text-[#5B5666] dark:text-[#A7A1B3]">
          Live metrics aggregated directly from PostgreSQL view and message records.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#E6E1DE] bg-white p-5 dark:border-[#26232D] dark:bg-[#19171E]"
          >
            <p className="text-xs font-medium text-[#5B5666] dark:text-[#A7A1B3]">{stat.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#16141A] tabular-nums dark:text-[#F3F1F5]">
              {stat.value}
            </p>
            {stat.sub && (
              <p className="mt-1 font-mono text-xs text-[#6E3F5E] tabular-nums dark:text-[#D7A7C7]">
                {stat.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* 14-Day Traffic Chart */}
      <div className="rounded-xl border border-[#E6E1DE] bg-white p-6 dark:border-[#26232D] dark:bg-[#19171E]">
        <h3 className="font-display text-lg font-semibold text-[#16141A] dark:text-[#F3F1F5]">
          14-Day Traffic &amp; Article Views
        </h3>
        <p className="mt-0.5 text-xs text-[#5B5666] dark:text-[#A7A1B3]">
          Daily website visits alongside journal article views.
        </p>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={viewsByDay} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6E1DE" opacity={0.45} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#7D7688" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#7D7688" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#19171E',
                  borderColor: '#322E3C',
                  borderRadius: '0.5rem',
                  color: '#F3F1F5',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="pageViews"
                name="Site Visits"
                stroke="#6E3F5E"
                fill="#D7A7C7"
                fillOpacity={0.28}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="blogViews"
                name="Article Views"
                stroke="#4D7C8A"
                fill="#88B7C4"
                fillOpacity={0.2}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Blog Posts */}
      <div className="rounded-xl border border-[#E6E1DE] bg-white p-6 dark:border-[#26232D] dark:bg-[#19171E]">
        <h3 className="font-display text-lg font-semibold text-[#16141A] dark:text-[#F3F1F5]">
          Most-Viewed Journal Articles
        </h3>
        {topBlogPosts.length === 0 ? (
          <p className="mt-4 text-xs text-[#5B5666] dark:text-[#A7A1B3]">No articles recorded yet.</p>
        ) : (
          <>
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topBlogPosts} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E1DE" opacity={0.4} />
                  <XAxis
                    dataKey="title"
                    tickFormatter={truncateLabel}
                    tick={{ fontSize: 10 }}
                    stroke="#7D7688"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#7D7688" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#19171E',
                      borderColor: '#322E3C',
                      borderRadius: '0.5rem',
                      color: '#F3F1F5',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="views" name="Views" fill="#6E3F5E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-4 divide-y divide-[#ECE8E5] text-xs dark:divide-[#26232D]">
              {topBlogPosts.map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2">
                  <span className="truncate font-medium text-[#16141A] dark:text-[#F3F1F5]">
                    {b.title}
                  </span>
                  <span className="font-mono text-[#6E3F5E] tabular-nums dark:text-[#D7A7C7]">
                    {formatViewCount(b.views)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
