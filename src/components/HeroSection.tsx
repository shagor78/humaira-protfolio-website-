import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Download,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Mouse,
  Phone,
} from 'lucide-react';
import type {
  EducationItem,
  ExperienceItem,
  ProfileSettings,
  SocialLink,
} from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/portfolio.ts';
import { downloadPdfFromUrl } from '../utils/download.ts';
import { useToast } from '../context/ToastContext.tsx';
import { ResumeViewerModal } from './ResumeViewerModal.tsx';

interface HeroSectionProps {
  profile: ProfileSettings;
  socialLinks: SocialLink[];
  experiences?: ExperienceItem[];
  education?: EducationItem[];
}

function getSocialIcon(platform: string) {
  const key = platform.toLowerCase();
  if (key.includes('linkedin')) return <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />;
  if (key.includes('mail') || key.includes('email')) return <Mail className="h-3.5 w-3.5" aria-hidden="true" />;
  return <Globe className="h-3.5 w-3.5" aria-hidden="true" />;
}

function renderFormattedIntro(intro: string) {
  const tokens = intro.split(/(Adobe Photoshop|Illustrator|Adobe Illustrator)/g);
  return tokens.map((part, idx) =>
    part === 'Adobe Photoshop' || part === 'Illustrator' || part === 'Adobe Illustrator' ? (
      <strong key={idx} className="font-semibold text-[#1D1B1E] dark:text-[#F8F3F5]">
        {part}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function HeroSection({
  profile,
  socialLinks,
  experiences = [],
  education = [],
}: HeroSectionProps) {
  const roles =
    profile.typingRoles && profile.typingRoles.length > 0
      ? profile.typingRoles
      : ['illustrate', 'design', 'teach'];

  const { showToast } = useToast();
  const nameWords = profile.fullName.trim().split(/\s+/).filter(Boolean);
  const [roleIndex, setRoleIndex] = useState(0);
  const [visibleWords, setVisibleWords] = useState(nameWords.length);
  const [imgFailed, setImgFailed] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || nameWords.length <= 1) {
      setVisibleWords(nameWords.length);
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const runCycle = (step: number) => {
      if (cancelled) return;
      setVisibleWords(step);
      if (step < nameWords.length) {
        timerId = setTimeout(() => runCycle(step + 1), 380);
      } else {
        timerId = setTimeout(() => runCycle(1), 3600);
      }
    };

    runCycle(1);
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [nameWords.length]);

  useEffect(() => {
    if (roles.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const intervalId = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }, 2800);

    return () => clearInterval(intervalId);
  }, [roles.length]);

  const currentVerb = roles[roleIndex % roles.length] || 'illustrate';

  const scrollToContact = () => {
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToAbout = () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResumeDownload = async () => {
    setResumeOpen(true);
    try {
      await downloadPdfFromUrl('/api/resume/download', profile.resumeFilename || 'Resume.pdf');
      showToast('Resume PDF downloaded.', 'success');
    } catch {
      showToast('Resume preview opened.', 'success');
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#F2E0DA] bg-[#FFF6F0] pt-8 pb-8 sm:pt-12 sm:pb-10 lg:pt-16 dark:border-[#2B2129] dark:bg-[#141016]"
    >
      {/* Mobile-Only Ambient Studio Desk Background Layer */}
      {!imgFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden lg:hidden"
        >
          <img
            src="/src/assets/images/hero_studio_desk_1797255015184.jpg"
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center opacity-24 mix-blend-multiply dark:opacity-18 dark:mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FFF6F0]/78 via-[#FFF6F0]/68 to-[#FFF6F0]/90 dark:from-[#141016]/86 dark:via-[#141016]/76 dark:to-[#141016]/92" />
        </div>
      )}

      {/* Subtle Decorative Bottom-Left Blush Wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 110"
        className="pointer-events-none absolute bottom-0 left-0 h-20 w-44 select-none opacity-80 dark:opacity-20"
      >
        <path
          d="M0 30 C45 10, 95 55, 145 70 C190 82, 225 78, 255 110 L0 110 Z"
          fill="#FAD4DC"
        />
      </svg>

      {/* Subtle Decorative Dot Grid Bottom-Right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-8 bottom-8 hidden grid-cols-5 gap-2.5 select-none opacity-55 sm:grid dark:opacity-25"
      >
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} className="h-1 w-1 rounded-full bg-[#E59BB0]" />
        ))}
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-10">
        {/* Left: Editorial Hero Typography & CTAs matching image_418c7bd4.png */}
        <div className="lg:col-span-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE2E6] px-3.5 py-1 text-xs font-medium text-[#3A2E33] dark:bg-[#2E1E27] dark:text-[#F5DCE4]">
              <span aria-hidden="true">👋</span>
              <span>Hello! I&apos;m</span>
            </span>
            <span aria-hidden="true" className="h-px w-16 bg-[#EABCC6] dark:bg-[#49323E]" />
          </div>

          <h1 className="mt-5 font-display font-bold leading-[1.14] tracking-tight text-[#1D1B1E] dark:text-[#F7F1F4]">
            <span
              aria-label={profile.fullName}
              className="inline-flex flex-nowrap items-baseline gap-[0.26em] whitespace-nowrap text-[clamp(1.5rem,6.3vw,2.95rem)]"
            >
              {nameWords.map((word, idx) => {
                const shown = idx < visibleWords;
                return (
                  <span
                    key={`${word}-${idx}`}
                    className={`inline-block transition-all duration-500 ease-out ${
                      shown
                        ? 'translate-y-0 opacity-100'
                        : 'translate-y-2 opacity-0'
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
            </span>
            <span className="mt-1.5 block text-[clamp(1.75rem,7vw,2.95rem)]">
              I love to{' '}
              <span
                key={currentVerb}
                className="relative inline-block text-[#CE5B79] dark:text-[#E87A97]"
              >
                {currentVerb}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 210 18"
                  className="pointer-events-none absolute -bottom-2.5 left-0 h-3 w-full"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 10 Q95 2, 206 9 M28 15 Q125 8, 194 13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-[15.5px] leading-[1.7] text-[#282327] sm:mt-8 sm:text-base sm:text-[#3F3A3E] dark:text-[#E1D7DC] dark:sm:text-[#CBBEC5]">
            {renderFormattedIntro(profile.shortIntro)}
          </p>

          <div className="mt-7 flex flex-nowrap items-center gap-2.5 sm:mt-8 sm:gap-4">
            <button
              type="button"
              onClick={handleResumeDownload}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#CC5A7A] to-[#B74366] py-1.5 pr-1.5 pl-3.5 text-[12.5px] font-semibold text-white shadow-[0_10px_24px_-6px_rgba(183,67,102,0.5)] transition-all hover:brightness-105 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CC5A7A] sm:min-h-[46px] sm:gap-3 sm:py-2 sm:pr-2.5 sm:pl-6 sm:text-sm dark:from-[#E57A98] dark:to-[#CC5A7A] dark:text-[#141016]"
            >
              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>Download Resume</span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#B74366] sm:h-7 sm:w-7 dark:bg-[#141016] dark:text-[#E57A98]">
                <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={scrollToContact}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#3F383C]/65 bg-white/90 px-3.5 py-2 text-[12.5px] font-semibold text-[#1D1B1E] transition-colors hover:border-[#CC5A7A] hover:text-[#CC5A7A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CC5A7A] sm:min-h-[46px] sm:gap-2.5 sm:px-6 sm:py-2.5 sm:text-sm dark:border-[#493C44] dark:bg-[#1D161E]/95 dark:text-[#F5EFF2] dark:hover:border-[#E57A98]"
            >
              <span>Contact Me</span>
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Info Metadata Strip */}
          <div className="mt-7 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs font-medium text-[#2F292D] sm:mt-8 sm:font-normal sm:text-[#4A4348] dark:text-[#D5C9D0] dark:sm:text-[#C2B5BC]">
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#CC5A7A] dark:text-[#E57A98]" aria-hidden="true" />
              <span>{profile.designation}</span>
            </span>
            <span aria-hidden="true" className="hidden text-[#D4BFC4] sm:inline dark:text-[#44353D]">|</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CC5A7A] dark:text-[#E57A98]" aria-hidden="true" />
              <span>{profile.location}</span>
            </span>
            <span aria-hidden="true" className="hidden text-[#D4BFC4] sm:inline dark:text-[#44353D]">|</span>
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 hover:text-[#CC5A7A] dark:hover:text-[#E57A98]"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#CC5A7A] dark:text-[#E57A98]" aria-hidden="true" />
              <span>{profile.email}</span>
            </a>
            {profile.phone && (
              <>
                <span aria-hidden="true" className="hidden text-[#D4BFC4] sm:inline dark:text-[#44353D]">|</span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#CC5A7A] dark:text-[#E57A98]" aria-hidden="true" />
                  <span>{profile.phone}</span>
                </span>
              </>
            )}
          </div>

          {/* Circular Social Icon Row */}
          {socialLinks.length > 0 && (
            <div className="mt-5 flex items-center gap-2.5">
              {socialLinks.map((link) => {
                const safe = sanitizeUrl(link.url);
                if (!safe) return null;
                return (
                  <a
                    key={link.id}
                    href={safe}
                    aria-label={link.label}
                    title={link.label}
                    target={safe.startsWith('http') ? '_blank' : undefined}
                    rel={safe.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FBE2E6] text-[#2A2428] transition-colors hover:bg-[#CC5A7A] hover:text-white dark:bg-[#2B1D25] dark:text-[#F0DCE3] dark:hover:bg-[#E57A98] dark:hover:text-[#141016]"
                  >
                    {getSocialIcon(link.platform)}
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Matching Generated Studio Workspace Visual (Desktop Side-by-Side Only) */}
        <div className="relative hidden justify-center lg:col-span-6 lg:flex lg:justify-end">
          {/* Subtle Blush Dot Matrix on Mid-Left of Illustration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2 hidden -translate-y-1/2 grid-cols-4 gap-2 select-none opacity-65 sm:grid dark:opacity-25"
          >
            {Array.from({ length: 16 }).map((_, i) => (
              <span key={i} className="h-1 w-1 rounded-full bg-[#E59BB0]" />
            ))}
          </div>

          {!imgFailed ? (
            <div className="relative w-full max-w-[580px] overflow-hidden rounded-3xl">
              <img
                src="/src/assets/images/hero_studio_desk_1797255015184.jpg"
                alt="Creative graphic design desk with laptop showing Design Create Inspire, floating Ps and Ai icons, stacked Graphic Design and Creative Ideas books, and potted plant"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-auto w-full rounded-3xl object-cover [mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_98%)] mix-blend-multiply dark:[mask-image:none] dark:mix-blend-normal dark:brightness-95"
              />
            </div>
          ) : (
            <div className="flex aspect-[4/3] w-full max-w-[540px] flex-col items-center justify-center rounded-3xl border border-[#EED5DC] bg-[#FBE9ED] p-8 text-center dark:border-[#372832] dark:bg-[#231920]">
              <p className="font-display text-2xl font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
                Design · Create · Inspire
              </p>
              <p className="mt-2 text-xs text-[#6B5D63] dark:text-[#C2B5BC]">
                Adobe Photoshop · Adobe Illustrator
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Center Scroll Down Indicator */}
      <div className="relative z-10 mx-auto mt-10 flex max-w-2xl items-center justify-center gap-6 px-4">
        <span aria-hidden="true" className="h-px flex-1 bg-[#E5CFD4] dark:bg-[#31252D]" />
        <button
          type="button"
          onClick={scrollToAbout}
          className="inline-flex flex-col items-center gap-1 text-[11px] font-medium text-[#4A4348] transition-colors hover:text-[#CC5A7A] dark:text-[#B8ADB3] dark:hover:text-[#E57A98]"
        >
          <Mouse className="h-4 w-4" aria-hidden="true" />
          <span>Scroll Down</span>
        </button>
        <span aria-hidden="true" className="h-px flex-1 bg-[#E5CFD4] dark:bg-[#31252D]" />
      </div>
      <ResumeViewerModal
        open={resumeOpen}
        onClose={() => setResumeOpen(false)}
        fullName={profile.fullName}
        designation={profile.designation}
        email={profile.email}
        phone={profile.phone}
        location={profile.location}
        resumeFilename={profile.resumeFilename}
        resumePdfUrl={profile.resumePdfUrl}
        careerObjective={profile.careerObjective}
        experiences={experiences}
        education={education}
      />
    </section>
  );
}
