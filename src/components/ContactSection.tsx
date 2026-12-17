import React, { useState } from 'react';
import { Send } from 'lucide-react';
import type { ProfileSettings, SocialLink } from '../types/portfolio.ts';
import { formatContactAddress, sanitizeUrl } from '../utils/portfolio.ts';
import { useToast } from '../context/ToastContext.tsx';
import { apiFetch } from '../lib/apiClient.ts';

interface ContactSectionProps {
  profile: ProfileSettings;
  socialLinks: SocialLink[];
}

export function ContactSection({ profile, socialLinks }: ContactSectionProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);

    if (name.trim().length < 2) {
      setStatusBanner({ type: 'error', text: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatusBanner({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (subject.trim().length < 3) {
      setStatusBanner({ type: 'error', text: 'Please add a subject (at least 3 characters).' });
      return;
    }
    if (message.trim().length < 10) {
      setStatusBanner({ type: 'error', text: 'Please write a message (at least 10 characters).' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        const msg = json.error || 'Unable to send message.';
        setStatusBanner({ type: 'error', text: msg });
        showToast(msg, 'error');
        return;
      }

      const successText = json.message || 'Thank you—your message has been saved.';
      setStatusBanner({ type: 'success', text: successText });
      showToast(successText, 'success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while sending message.' });
      showToast('Network error while sending message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-white py-16 sm:py-24 dark:bg-[#19141C]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
              Contact
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1D1B1E] sm:text-4xl dark:text-[#F5EFF2]">
              Let&apos;s Start a Conversation
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A4348] dark:text-[#C5B7BE]">
              Open to school teaching roles, curriculum design partnerships, and freelance graphic design commissions.
            </p>

            <dl className="mt-8 divide-y divide-[#F0DCDF] border-y border-[#F0DCDF] text-sm dark:divide-[#2B2129] dark:border-[#2B2129]">
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-xs font-medium text-[#6B5E64] dark:text-[#A3969D]">Email</dt>
                <dd className="text-right">
                  <a
                    href={`mailto:${profile.email}`}
                    className="font-medium text-[#1D1B1E] hover:text-[#CC5A7A] dark:text-[#F5EFF2] dark:hover:text-[#E57A98]"
                  >
                    {profile.email}
                  </a>
                </dd>
              </div>
              {profile.phone && (
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs font-medium text-[#6B5E64] dark:text-[#A3969D]">Phone</dt>
                  <dd className="font-mono text-xs font-medium text-[#1D1B1E] tabular-nums dark:text-[#F5EFF2]">
                    {profile.phone}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-xs font-medium text-[#6B5E64] dark:text-[#A3969D]">Address</dt>
                <dd className="text-right text-[#3B3439] dark:text-[#D5C9D0]">
                  {formatContactAddress(profile.location)}
                </dd>
              </div>
            </dl>

            {socialLinks.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-5 text-xs font-semibold">
                {socialLinks.map((link) => {
                  const safe = sanitizeUrl(link.url);
                  if (!safe) return null;
                  return (
                    <a
                      key={link.id}
                      href={safe}
                      target={safe.startsWith('http') ? '_blank' : undefined}
                      rel={safe.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-[#F0DCDF] bg-[#FFF6F0] p-6 sm:p-8 dark:border-[#2B2129] dark:bg-[#141016]"
            >
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#3B3439] dark:text-[#DFD5DA]"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#EAD0D6] bg-white px-3.5 text-sm text-[#1D1B1E] focus:border-[#CC5A7A] focus:outline-none dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2] dark:focus:border-[#E57A98]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#3B3439] dark:text-[#DFD5DA]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#EAD0D6] bg-white px-3.5 text-sm text-[#1D1B1E] focus:border-[#CC5A7A] focus:outline-none dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2] dark:focus:border-[#E57A98]"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold text-[#3B3439] dark:text-[#DFD5DA]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Teaching inquiry or graphic design commission"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#EAD0D6] bg-white px-3.5 text-sm text-[#1D1B1E] focus:border-[#CC5A7A] focus:outline-none dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2] dark:focus:border-[#E57A98]"
                />
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#3B3439] dark:text-[#DFD5DA]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share a brief overview of what you have in mind..."
                  className="mt-1.5 w-full rounded-xl border border-[#EAD0D6] bg-white p-3.5 text-sm text-[#1D1B1E] focus:border-[#CC5A7A] focus:outline-none dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2] dark:focus:border-[#E57A98]"
                />
              </div>

              {statusBanner && (
                <div
                  role="alert"
                  className={`mt-4 rounded-xl border px-4 py-3 text-xs font-medium ${
                    statusBanner.type === 'success'
                      ? 'border-[#DFBAC4] bg-[#FBEFF2] text-[#7D2F47] dark:border-[#533041] dark:bg-[#261820] dark:text-[#F2C3D1]'
                      : 'border-[#E6B8C3] bg-[#FFF5F7] text-[#84203B] dark:border-[#6B2D3E] dark:bg-[#2A161D] dark:text-[#F8C8D4]'
                  }`}
                >
                  {statusBanner.text}
                </div>
              )}

              <div className="mt-6">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-[#CC5A7A] to-[#B74366] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(183,67,102,0.5)] transition-all hover:brightness-105 disabled:opacity-60 dark:from-[#E57A98] dark:to-[#CC5A7A] dark:text-[#141016]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
