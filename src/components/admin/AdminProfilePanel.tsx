import React, { useState } from 'react';
import { Download, Eye, Plus, Save, Trash2, Upload } from 'lucide-react';
import type {
  EducationItem,
  ExperienceItem,
  ProfileSettings,
  SocialLink,
} from '../../types/portfolio.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { apiFetch } from '../../lib/apiClient.ts';
import { downloadPdfFromUrl } from '../../utils/download.ts';
import { ResumeViewerModal } from '../ResumeViewerModal.tsx';

interface AdminProfilePanelProps {
  profile: ProfileSettings;
  socialLinks: SocialLink[];
  experiences?: ExperienceItem[];
  education?: EducationItem[];
  authHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
}

export function AdminProfilePanel({
  profile,
  socialLinks,
  experiences = [],
  education = [],
  authHeaders,
  onRefresh,
}: AdminProfilePanelProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    ...profile,
    typingRolesText: profile.typingRoles.join('\n'),
    achievementsText: profile.achievements.join('\n'),
  });
  const [links, setLinks] = useState(
    socialLinks.map((l, idx) => ({
      platform: l.platform,
      label: l.label,
      url: l.url,
      displayOrder: idx + 1,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'image' | 'pdf' | null>(null);
  const [resumePreviewOpen, setResumePreviewOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [updatingPw, setUpdatingPw] = useState(false);

  const handleUpload = async (file: File, kind: 'image' | 'pdf') => {
    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const headers = authHeaders();
      delete headers['Content-Type'];

      const endpoint = kind === 'pdf' ? '/api/admin/resume' : '/api/admin/upload';
      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers,
        body: fd,
      });
      const json = (await res.json()) as { url?: string; filename?: string; error?: string };
      if (!res.ok || !json.url) {
        showToast(json.error || 'Upload failed.', 'error');
        return;
      }

      if (kind === 'image') {
        setForm((prev) => ({ ...prev, profileImageUrl: json.url! }));
        showToast('Portrait uploaded—remember to click Save Profile.', 'success');
      } else {
        setForm((prev) => ({
          ...prev,
          resumePdfUrl: json.url!,
          resumeFilename: json.filename || 'Resume.pdf',
        }));
        await onRefresh();
        showToast(`Uploaded "${json.filename || 'Resume.pdf'}" and saved.`, 'success');
      }
    } catch {
      showToast('File upload failed.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const handleRemoveResume = async () => {
    setUploading('pdf');
    try {
      const res = await apiFetch('/api/admin/resume', {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = (await res.json()) as { profile?: ProfileSettings; error?: string };
      if (!res.ok || !json.profile) {
        showToast(json.error || 'Failed to remove uploaded resume.', 'error');
        return;
      }
      setForm((prev) => ({
        ...prev,
        resumePdfUrl: json.profile!.resumePdfUrl,
        resumeFilename: json.profile!.resumeFilename,
      }));
      await onRefresh();
      showToast('Uploaded custom resume removed. Using auto-generated CV PDF.', 'success');
    } catch {
      showToast('Network error removing resume.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const handleDownloadResume = async () => {
    try {
      await downloadPdfFromUrl('/api/resume/download', form.resumeFilename || 'Resume.pdf');
      showToast('Resume PDF downloaded.', 'success');
    } catch {
      showToast('Unable to download resume PDF.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        designation: form.designation,
        tagline: form.tagline,
        shortIntro: form.shortIntro,
        aboutIntro: form.aboutIntro,
        careerObjective: form.careerObjective,
        educationSummary: form.educationSummary,
        professionalInterests: form.professionalInterests,
        careerGoals: form.careerGoals,
        location: form.location,
        email: form.email,
        phone: form.phone,
        profileImageUrl: form.profileImageUrl,
        resumePdfUrl: form.resumePdfUrl,
        resumeFilename: form.resumeFilename,
        githubUsername: form.githubUsername,
        typingRoles: form.typingRolesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        achievements: form.achievementsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const res = await apiFetch('/api/admin/profile', {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Failed to save profile.', 'error');
        return;
      }

      await apiFetch('/api/admin/social-links', {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          links: links.map((l, idx) => ({ ...l, displayOrder: idx + 1 })),
        }),
      });

      await onRefresh();
      showToast('Profile, resume settings, and social links saved.', 'success');
    } catch {
      showToast('Network error saving profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.trim().length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    setUpdatingPw(true);
    try {
      const res = await apiFetch('/api/admin/auth/password', {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Failed to update password.', 'error');
        return;
      }
      setNewPassword('');
      showToast('Admin password updated successfully.', 'success');
    } catch {
      showToast('Network error updating password.', 'error');
    } finally {
      setUpdatingPw(false);
    }
  };

  return (
    <form onSubmit={handleSaveProfile} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
            Profile, Resume &amp; Identity
          </h2>
          <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
            Manage your Resume PDF (upload, download, preview, or remove) and update personal profile details.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#6D4C7D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5A3D68] disabled:opacity-60 dark:bg-[#C49BD4] dark:text-[#140F1A]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      {/* Prominent Resume PDF Manager */}
      <div className="space-y-3 rounded-xl border border-[#EAE0E4] bg-white p-5 dark:border-[#2C2436] dark:bg-[#1B1623]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
              Resume PDF Manager
            </h3>
            <p className="mt-0.5 text-xs text-[#5E5468] dark:text-[#A99EB8]">
              Active file:{' '}
              <span className="font-medium text-[#1C1624] dark:text-[#F5F1F7]">
                {form.resumeFilename}
              </span>
            </p>
          </div>
          <span className="rounded-full bg-[#EFE5F3] px-3 py-1 text-[11px] font-semibold text-[#5B3A6D] dark:bg-[#2A2035] dark:text-[#E5C9F2]">
            {form.resumePdfUrl.startsWith('/uploads/') ? 'Custom PDF Active' : 'Auto-Generated PDF'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A3D68] dark:bg-[#C49BD4] dark:text-[#140F1A]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading === 'pdf' ? 'Uploading...' : 'Upload PDF'}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file, 'pdf');
                e.currentTarget.value = '';
              }}
            />
          </label>

          <button
            type="button"
            onClick={handleDownloadResume}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3.5 py-2 text-xs font-semibold text-[#1C1624] hover:bg-[#F3EBF1] dark:border-[#32293E] dark:bg-[#14101B] dark:text-[#F5F1F7]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download
          </button>

          <button
            type="button"
            onClick={() => setResumePreviewOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3.5 py-2 text-xs font-semibold text-[#1C1624] hover:bg-[#F3EBF1] dark:border-[#32293E] dark:bg-[#14101B] dark:text-[#F5F1F7]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Preview
          </button>

          {form.resumePdfUrl.startsWith('/uploads/') && (
            <button
              type="button"
              disabled={uploading === 'pdf'}
              onClick={handleRemoveResume}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E6B8C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#84203B] hover:bg-[#FFF5F7] disabled:opacity-60 dark:border-[#6B2D3E] dark:bg-[#1B1623] dark:text-[#F8C8D4]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#EAE0E4] bg-white p-6 md:grid-cols-2 dark:border-[#2C2436] dark:bg-[#1B1623]">
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Full Name
          </label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Professional Designation
          </label>
          <input
            type="text"
            required
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Email Address
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Phone (optional)
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Location
          </label>
          <input
            type="text"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            GitHub Username (for live API feed)
          </label>
          <input
            type="text"
            value={form.githubUsername}
            onChange={(e) => setForm({ ...form, githubUsername: e.target.value })}
            placeholder="e.g. octocat"
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Tagline
          </label>
          <input
            type="text"
            required
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Hero Short Intro
          </label>
          <textarea
            rows={2}
            required
            value={form.shortIntro}
            onChange={(e) => setForm({ ...form, shortIntro: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            About Introduction
          </label>
          <textarea
            rows={3}
            required
            value={form.aboutIntro}
            onChange={(e) => setForm({ ...form, aboutIntro: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Career Objective
          </label>
          <textarea
            rows={3}
            required
            value={form.careerObjective}
            onChange={(e) => setForm({ ...form, careerObjective: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Education Summary
          </label>
          <textarea
            rows={3}
            value={form.educationSummary}
            onChange={(e) => setForm({ ...form, educationSummary: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Professional Interests
          </label>
          <textarea
            rows={3}
            value={form.professionalInterests}
            onChange={(e) => setForm({ ...form, professionalInterests: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Career Goals
          </label>
          <textarea
            rows={3}
            value={form.careerGoals}
            onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Typing Roles (one per line)
          </label>
          <textarea
            rows={4}
            value={form.typingRolesText}
            onChange={(e) => setForm({ ...form, typingRolesText: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Achievements (one per line)
          </label>
          <textarea
            rows={4}
            value={form.achievementsText}
            onChange={(e) => setForm({ ...form, achievementsText: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
        </div>

        {/* Optional Portrait Upload */}
        <div className="space-y-2 md:col-span-2">
          <label className="block text-xs font-semibold text-[#3F354B] dark:text-[#D8CFE3]">
            Optional Portrait URL (leave blank for image-free layout)
          </label>
          <input
            type="text"
            value={form.profileImageUrl}
            onChange={(e) => setForm({ ...form, profileImageUrl: e.target.value })}
            placeholder="Optional"
            className="min-h-[40px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3.5 py-2 text-xs font-semibold hover:bg-[#F3EBF1] dark:border-[#32293E] dark:bg-[#14101B]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading === 'image' ? 'Uploading...' : 'Upload Portrait (JPG/PNG/WebP)'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file, 'image');
              }}
            />
          </label>
        </div>
      </div>

      {/* Social Links Editor */}
      <div className="rounded-xl border border-[#EAE0E4] bg-white p-6 dark:border-[#2C2436] dark:bg-[#1B1623]">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
            Social &amp; Contact Links
          </h3>
          <button
            type="button"
            onClick={() =>
              setLinks([
                ...links,
                { platform: 'website', label: 'Website', url: 'https://', displayOrder: links.length + 1 },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED2D8] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5EEF3] dark:border-[#32293E]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Link
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {links.map((link, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Platform (linkedin, github...)"
                value={link.platform}
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...link, platform: e.target.value };
                  setLinks(next);
                }}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs sm:col-span-3 dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                placeholder="Label"
                value={link.label}
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...link, label: e.target.value };
                  setLinks(next);
                }}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs sm:col-span-3 dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                placeholder="URL"
                value={link.url}
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...link, url: e.target.value };
                  setLinks(next);
                }}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs sm:col-span-5 dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <button
                type="button"
                aria-label={`Remove ${link.label}`}
                onClick={() => setLinks(links.filter((_, i) => i !== idx))}
                className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[#E6B8C3] text-[#84203B] hover:bg-[#FFF5F7] sm:col-span-1 dark:border-[#6B2D3E] dark:text-[#F8C8D4]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Password Security Box */}
      <div className="rounded-xl border border-[#EAE0E4] bg-white p-6 dark:border-[#2C2436] dark:bg-[#1B1623]">
        <h3 className="font-display text-lg font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
          Admin Account Password
        </h3>
        <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
          Update the login password for your admin account.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (6+ characters)"
            aria-label="New admin password"
            className="min-h-[40px] flex-1 min-w-[220px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-sm dark:border-[#32293E] dark:bg-[#14101B]"
          />
          <button
            type="button"
            disabled={updatingPw}
            onClick={handlePasswordChange}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#6D4C7D] px-4 py-2 text-xs font-semibold text-[#6D4C7D] hover:bg-[#F5EEF3] disabled:opacity-60 dark:border-[#C49BD4] dark:text-[#C49BD4] dark:hover:bg-[#251E30]"
          >
            {updatingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </div>

      <ResumeViewerModal
        open={resumePreviewOpen}
        onClose={() => setResumePreviewOpen(false)}
        fullName={form.fullName}
        designation={form.designation}
        email={form.email}
        phone={form.phone}
        location={form.location}
        resumeFilename={form.resumeFilename}
        resumePdfUrl={form.resumePdfUrl}
        careerObjective={form.careerObjective}
        experiences={experiences}
        education={education}
      />
    </form>
  );
}
