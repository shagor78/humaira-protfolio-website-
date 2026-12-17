import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import type { BlogCategoryItem, BlogPostItem } from '../../types/portfolio.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { apiFetch } from '../../lib/apiClient.ts';

interface AdminBlogPanelProps {
  posts: BlogPostItem[];
  categories: BlogCategoryItem[];
  authHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
}

const EMPTY_POST = {
  categoryId: '' as string,
  title: '',
  slug: '',
  excerpt: '',
  contentMarkdown: '## Heading\n\nWrite your essay or classroom reflection in Markdown...',
  coverImageUrl: '',
  status: 'published' as 'draft' | 'published',
  featured: false,
};

export function AdminBlogPanel({
  posts,
  categories,
  authHeaders,
  onRefresh,
}: AdminBlogPanelProps) {
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY_POST);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setEditingId('new');
    setForm({
      ...EMPTY_POST,
      categoryId: categories[0] ? String(categories[0].id) : '',
    });
  };

  const startEdit = (p: BlogPostItem) => {
    setEditingId(p.id);
    setForm({
      categoryId: p.categoryId ? String(p.categoryId) : '',
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      contentMarkdown: p.contentMarkdown,
      coverImageUrl: p.coverImageUrl,
      status: p.status,
      featured: p.featured,
    });
  };

  const handleCoverUpload = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/upload', {
        method: 'POST',
        headers: authHeaders(),
        body: fd,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        showToast(json.error || 'Upload failed.', 'error');
        return;
      }
      setForm((prev) => ({ ...prev, coverImageUrl: json.url! }));
      showToast('Cover image uploaded.', 'success');
    } catch {
      showToast('Upload failed.', 'error');
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        title: form.title,
        slug: form.slug || undefined,
        excerpt: form.excerpt,
        contentMarkdown: form.contentMarkdown,
        coverImageUrl: form.coverImageUrl,
        status: form.status,
        featured: form.featured,
      };
      const url = editingId === 'new' ? '/api/admin/blog' : `/api/admin/blog/${editingId}`;
      const method = editingId === 'new' ? 'POST' : 'PUT';
      const res = await apiFetch(url, {
        method,
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Failed to save article.', 'error');
        return;
      }
      showToast(editingId === 'new' ? 'Article created.' : 'Article updated.', 'success');
      setEditingId(null);
      await onRefresh();
    } catch {
      showToast('Network error saving article.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (post: BlogPostItem) => {
    try {
      const res = await apiFetch(`/api/admin/blog/${post.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('Failed to delete article.', 'error');
        return;
      }
      showToast(`Deleted "${post.title}".`, 'success');
      if (editingId === post.id) setEditingId(null);
      await onRefresh();
    } catch {
      showToast('Network error deleting article.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await apiFetch('/api/admin/blog-categories', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      if (!res.ok) {
        showToast('Failed to add category.', 'error');
        return;
      }
      setNewCategoryName('');
      await onRefresh();
      showToast('Blog category added.', 'success');
    } catch {
      showToast('Failed to add category.', 'error');
    }
  };

  const handleDeleteCategory = async (category: BlogCategoryItem) => {
    try {
      const res = await apiFetch(`/api/admin/blog-categories/${category.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('Failed to delete category.', 'error');
        return;
      }
      await onRefresh();
      showToast(`Deleted category "${category.name}".`, 'success');
    } catch {
      showToast('Failed to delete category.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
            Blog Studio &amp; Markdown Editor
          </h2>
          <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
            Draft or publish essays and classroom reflections with live Markdown preview.
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A3D68] dark:bg-[#C49BD4] dark:text-[#140F1A]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Article
        </button>
      </div>

      {/* Category Quick Manager */}
      <form
        onSubmit={handleAddCategory}
        className="flex flex-wrap items-center gap-3 rounded-xl border border-[#EAE0E4] bg-white p-4 dark:border-[#2C2436] dark:bg-[#1B1623]"
      >
        <span className="text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
          Categories:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {categories.length === 0 ? (
            <span className="text-xs text-[#5E5468] dark:text-[#A99EB8]">None</span>
          ) : (
            categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1 rounded-md border border-[#DED2D8] bg-[#FCF9F8] px-2 py-0.5 text-xs text-[#3F354B] dark:border-[#32293E] dark:bg-[#14101B] dark:text-[#D8CFE3]"
              >
                <span>{cat.name}</span>
                <button
                  type="button"
                  aria-label={`Delete category ${cat.name}`}
                  onClick={() => handleDeleteCategory(cat)}
                  className="text-[#84203B] hover:opacity-75 dark:text-[#F8C8D4]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category..."
            aria-label="New blog category name"
            className="min-h-[36px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
          />
          <button
            type="submit"
            className="min-h-[36px] rounded-lg border border-[#DED2D8] px-3 text-xs font-semibold hover:bg-[#F5EEF3] dark:border-[#32293E]"
          >
            Add
          </button>
        </div>
      </form>

      {editingId !== null && (
        <form
          onSubmit={handleSavePost}
          className="space-y-4 rounded-xl border border-[#EAE0E4] bg-white p-6 dark:border-[#2C2436] dark:bg-[#1B1623]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
              {editingId === 'new' ? 'Write New Article' : 'Edit Article'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              aria-label="Cancel article editing"
              className="rounded-lg p-1.5 hover:bg-[#F5EEF3] dark:hover:bg-[#251E30]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold">Article Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold">Excerpt</label>
              <input
                type="text"
                required
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'draft' | 'published' })
                }
                className="mt-1 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold">Cover Image URL or Upload</label>
              <div className="mt-1 flex flex-wrap gap-3">
                <input
                  type="text"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  className="min-h-[40px] flex-1 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DED2D8] px-3.5 py-2 text-xs font-semibold hover:bg-[#F5EEF3] dark:border-[#32293E]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload Cover
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCoverUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Live Split Markdown Editor & Preview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">Markdown Source</label>
              <textarea
                rows={16}
                required
                value={form.contentMarkdown}
                onChange={(e) => setForm({ ...form, contentMarkdown: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 font-mono text-xs leading-relaxed dark:border-[#32293E] dark:bg-[#14101B]"
              />
            </div>

            <div>
              <p className="text-xs font-semibold">Live Preview</p>
              <div className="prose-editorial mt-1 h-[368px] overflow-y-auto rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-4 text-sm dark:border-[#32293E] dark:bg-[#14101B]">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                  {form.contentMarkdown}
                </ReactMarkdown>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="h-4 w-4 accent-[#6D4C7D]"
              />
              Featured Article
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="min-h-[40px] rounded-lg border border-[#DED2D8] px-4 py-2 text-xs font-semibold dark:border-[#32293E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5A3D68] disabled:opacity-60 dark:bg-[#C49BD4] dark:text-[#140F1A]"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save Article'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Blog Posts Table */}
      <div className="overflow-x-auto rounded-xl border border-[#EAE0E4] bg-white dark:border-[#2C2436] dark:bg-[#1B1623]">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-[#EAE0E4] bg-[#FAF5F8] text-[#5E5468] dark:border-[#2C2436] dark:bg-[#15111C] dark:text-[#A99EB8]">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Read Time</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE7EA] dark:divide-[#2C2436]">
            {posts.map((post) => (
              <tr key={post.id} className="hover:bg-[#FCF9F8] dark:hover:bg-[#211B2B]">
                <td className="px-4 py-3 font-medium text-[#1C1624] dark:text-[#F5F1F7]">
                  {post.title}
                </td>
                <td className="px-4 py-3 text-[#5E5468] dark:text-[#B3A8C0]">
                  {post.categoryName || 'Uncategorized'}
                </td>
                <td className="px-4 py-3 font-semibold text-[#6D4C7D] dark:text-[#C49BD4]">
                  {post.status === 'published' ? 'Published' : 'Draft'}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {post.readingTimeMinutes} min
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(post)}
                      aria-label={`Edit ${post.title}`}
                      className="rounded border border-[#DED2D8] p-1.5 hover:bg-[#F5EEF3] dark:border-[#32293E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post)}
                      aria-label={`Delete ${post.title}`}
                      className="rounded border border-[#E6B8C3] p-1.5 text-[#84203B] hover:bg-[#FFF5F7] dark:border-[#6B2D3E] dark:text-[#F8C8D4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
