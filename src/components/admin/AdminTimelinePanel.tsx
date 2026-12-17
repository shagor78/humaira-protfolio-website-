import React, { useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import type { EducationItem, ExperienceItem } from '../../types/portfolio.ts';
import { parseCsvList } from '../../utils/portfolio.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { apiFetch } from '../../lib/apiClient.ts';

interface AdminTimelinePanelProps {
  experiences: ExperienceItem[];
  education: EducationItem[];
  authHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
}

const EMPTY_EXP = {
  designation: '',
  companyName: '',
  duration: '',
  location: '',
  summary: '',
  responsibilitiesText: '',
  technologiesText: '',
  isCurrent: false,
  displayOrder: 0,
};

const EMPTY_EDU = {
  institution: '',
  degree: '',
  department: '',
  cgpa: '',
  duration: '',
  graduationYear: '',
  highlightsText: '',
  displayOrder: 0,
};

export function AdminTimelinePanel({
  experiences,
  education,
  authHeaders,
  onRefresh,
}: AdminTimelinePanelProps) {
  const { showToast } = useToast();
  const [expEditId, setExpEditId] = useState<number | 'new' | null>(null);
  const [expForm, setExpForm] = useState(EMPTY_EXP);

  const [eduEditId, setEduEditId] = useState<number | 'new' | null>(null);
  const [eduForm, setEduForm] = useState(EMPTY_EDU);

  const saveExp = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      designation: expForm.designation,
      companyName: expForm.companyName,
      duration: expForm.duration,
      location: expForm.location,
      summary: expForm.summary,
      responsibilities: expForm.responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      technologies: parseCsvList(expForm.technologiesText),
      isCurrent: expForm.isCurrent,
      displayOrder: Number(expForm.displayOrder) || 0,
    };
    const url =
      expEditId === 'new' ? '/api/admin/experiences' : `/api/admin/experiences/${expEditId}`;
    const method = expEditId === 'new' ? 'POST' : 'PUT';
    const res = await apiFetch(url, {
      method,
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      showToast('Failed to save experience.', 'error');
      return;
    }
    setExpEditId(null);
    await onRefresh();
    showToast('Experience saved.', 'success');
  };

  const deleteExp = async (id: number) => {
    const res = await apiFetch(`/api/admin/experiences/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await onRefresh();
      showToast('Experience removed.', 'success');
    }
  };

  const saveEdu = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      institution: eduForm.institution,
      degree: eduForm.degree,
      department: eduForm.department,
      cgpa: eduForm.cgpa,
      duration: eduForm.duration,
      graduationYear: eduForm.graduationYear,
      highlights: eduForm.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      displayOrder: Number(eduForm.displayOrder) || 0,
    };
    const url = eduEditId === 'new' ? '/api/admin/education' : `/api/admin/education/${eduEditId}`;
    const method = eduEditId === 'new' ? 'POST' : 'PUT';
    const res = await apiFetch(url, {
      method,
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      showToast('Failed to save education entry.', 'error');
      return;
    }
    setEduEditId(null);
    await onRefresh();
    showToast('Education entry saved.', 'success');
  };

  const deleteEdu = async (id: number) => {
    const res = await apiFetch(`/api/admin/education/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await onRefresh();
      showToast('Education entry removed.', 'success');
    }
  };

  return (
    <div className="space-y-10">
      {/* Experiences Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
              Experience Management
            </h2>
            <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
              Control chronological ordering, roles, responsibilities, and technologies.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setExpEditId('new');
              setExpForm({ ...EMPTY_EXP, displayOrder: experiences.length + 1 });
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-4 py-2 text-xs font-semibold text-white dark:bg-[#C49BD4] dark:text-[#140F1A]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Experience
          </button>
        </div>

        {expEditId !== null && (
          <form
            onSubmit={saveExp}
            className="space-y-4 rounded-xl border border-[#EAE0E4] bg-white p-6 dark:border-[#2C2436] dark:bg-[#1B1623]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                {expEditId === 'new' ? 'New Experience' : 'Edit Experience'}
              </h3>
              <button type="button" onClick={() => setExpEditId(null)} aria-label="Close form">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Role / Title (e.g. School Teacher)"
                value={expForm.designation}
                onChange={(e) => setExpForm({ ...expForm, designation: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="School / Studio Name"
                value={expForm.companyName}
                onChange={(e) => setExpForm({ ...expForm, companyName: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="Duration (e.g. 2022 – Present)"
                value={expForm.duration}
                onChange={(e) => setExpForm({ ...expForm, duration: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={expForm.location}
                onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <textarea
                rows={2}
                required
                placeholder="Role summary"
                value={expForm.summary}
                onChange={(e) => setExpForm({ ...expForm, summary: e.target.value })}
                className="rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-xs md:col-span-2 dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <textarea
                rows={3}
                placeholder="Responsibilities (one per line)"
                value={expForm.responsibilitiesText}
                onChange={(e) => setExpForm({ ...expForm, responsibilitiesText: e.target.value })}
                className="rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Tools & Methods (comma separated)"
                  value={expForm.technologiesText}
                  onChange={(e) => setExpForm({ ...expForm, technologiesText: e.target.value })}
                  className="min-h-[38px] w-full rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
                />
                <div className="flex items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={expForm.isCurrent}
                      onChange={(e) => setExpForm({ ...expForm, isCurrent: e.target.checked })}
                      className="accent-[#6D4C7D]"
                    />
                    Current Role
                  </label>
                  <label className="inline-flex items-center gap-2">
                    Order:
                    <input
                      type="number"
                      value={expForm.displayOrder}
                      onChange={(e) =>
                        setExpForm({ ...expForm, displayOrder: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-[#DED2D8] bg-[#FCF9F8] px-2 py-1 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
                    />
                  </label>
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-4 py-1.5 text-xs font-semibold text-white dark:bg-[#C49BD4] dark:text-[#140F1A]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Experience
            </button>
          </form>
        )}

        <div className="space-y-3">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EAE0E4] bg-white p-4 text-xs dark:border-[#2C2436] dark:bg-[#1B1623]"
            >
              <div>
                <p className="font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
                  #{exp.displayOrder} · {exp.designation} at {exp.companyName}
                </p>
                <p className="text-[#5E5468] dark:text-[#A99EB8]">
                  {exp.duration} · {exp.location}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Edit ${exp.designation}`}
                  onClick={() => {
                    setExpEditId(exp.id);
                    setExpForm({
                      designation: exp.designation,
                      companyName: exp.companyName,
                      duration: exp.duration,
                      location: exp.location,
                      summary: exp.summary,
                      responsibilitiesText: exp.responsibilities.join('\n'),
                      technologiesText: exp.technologies.join(', '),
                      isCurrent: exp.isCurrent,
                      displayOrder: exp.displayOrder,
                    });
                  }}
                  className="rounded border border-[#DED2D8] p-1.5 dark:border-[#32293E]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${exp.designation}`}
                  onClick={() => deleteExp(exp.id)}
                  className="rounded border border-[#E6B8C3] p-1.5 text-[#84203B] dark:border-[#6B2D3E] dark:text-[#F8C8D4]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Education Section */}
      <div className="space-y-4 border-t border-[#EAE0E4] pt-8 dark:border-[#2C2436]">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
              Education Management
            </h2>
            <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
              Manage degrees, institutions, CGPA, and timeline ordering.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEduEditId('new');
              setEduForm({ ...EMPTY_EDU, displayOrder: education.length + 1 });
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-4 py-2 text-xs font-semibold text-white dark:bg-[#C49BD4] dark:text-[#140F1A]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Education
          </button>
        </div>

        {eduEditId !== null && (
          <form
            onSubmit={saveEdu}
            className="space-y-4 rounded-xl border border-[#EAE0E4] bg-white p-6 dark:border-[#2C2436] dark:bg-[#1B1623]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                {eduEditId === 'new' ? 'New Education' : 'Edit Education'}
              </h3>
              <button type="button" onClick={() => setEduEditId(null)} aria-label="Close form">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Institution Name"
                value={eduForm.institution}
                onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="Degree / Program"
                value={eduForm.degree}
                onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="Department / Major"
                value={eduForm.department}
                onChange={(e) => setEduForm({ ...eduForm, department: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                placeholder="CGPA / Result (optional)"
                value={eduForm.cgpa}
                onChange={(e) => setEduForm({ ...eduForm, cgpa: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <input
                type="text"
                required
                placeholder="Duration (e.g. 2016 – 2020)"
                value={eduForm.duration}
                onChange={(e) => setEduForm({ ...eduForm, duration: e.target.value })}
                className="min-h-[38px] rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
              />
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  required
                  placeholder="Graduation Year"
                  value={eduForm.graduationYear}
                  onChange={(e) => setEduForm({ ...eduForm, graduationYear: e.target.value })}
                  className="min-h-[38px] flex-1 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-3 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
                />
                <input
                  type="number"
                  placeholder="Order"
                  value={eduForm.displayOrder}
                  onChange={(e) =>
                    setEduForm({ ...eduForm, displayOrder: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-20 rounded-lg border border-[#DED2D8] bg-[#FCF9F8] px-2 text-xs dark:border-[#32293E] dark:bg-[#14101B]"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Academic highlights (one per line)"
                value={eduForm.highlightsText}
                onChange={(e) => setEduForm({ ...eduForm, highlightsText: e.target.value })}
                className="rounded-lg border border-[#DED2D8] bg-[#FCF9F8] p-3 text-xs md:col-span-2 dark:border-[#32293E] dark:bg-[#14101B]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#6D4C7D] px-4 py-1.5 text-xs font-semibold text-white dark:bg-[#C49BD4] dark:text-[#140F1A]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Education
            </button>
          </form>
        )}

        <div className="space-y-3">
          {education.map((edu) => (
            <div
              key={edu.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EAE0E4] bg-white p-4 text-xs dark:border-[#2C2436] dark:bg-[#1B1623]"
            >
              <div>
                <p className="font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
                  #{edu.displayOrder} · {edu.degree} — {edu.institution}
                </p>
                <p className="text-[#5E5468] dark:text-[#A99EB8]">
                  {edu.duration} · {edu.department} {edu.cgpa ? `· ${edu.cgpa}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Edit ${edu.degree}`}
                  onClick={() => {
                    setEduEditId(edu.id);
                    setEduForm({
                      institution: edu.institution,
                      degree: edu.degree,
                      department: edu.department,
                      cgpa: edu.cgpa,
                      duration: edu.duration,
                      graduationYear: edu.graduationYear,
                      highlightsText: edu.highlights.join('\n'),
                      displayOrder: edu.displayOrder,
                    });
                  }}
                  className="rounded border border-[#DED2D8] p-1.5 dark:border-[#32293E]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${edu.degree}`}
                  onClick={() => deleteEdu(edu.id)}
                  className="rounded border border-[#E6B8C3] p-1.5 text-[#84203B] dark:border-[#6B2D3E] dark:text-[#F8C8D4]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
