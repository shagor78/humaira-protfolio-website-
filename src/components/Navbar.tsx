import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Download, Home, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';

interface NavbarProps {
  brandName: string;
}

const NAV_ITEMS = [
  { id: 'about', label: 'About', hash: '#about' },
  { id: 'experience', label: 'Experience', hash: '#experience' },
  { id: 'education', label: 'Education', hash: '#education' },
  { id: 'blog', label: 'Blog', hash: '#blog' },
  { id: 'contact', label: 'Contact', hash: '#contact' },
];

const MOBILE_STRIP_ITEMS = [
  { id: 'home', label: 'Home', hash: '#home' },
  { id: 'about', label: 'About', hash: '#about' },
  { id: 'education', label: 'Education', hash: '#education' },
  { id: 'blog', label: 'Blog', hash: '#blog' },
  { id: 'contact', label: 'Contact', hash: '#contact' },
];

export function Navbar({ brandName }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('home');

  useEffect(() => {
    if (location.pathname.startsWith('/blog')) {
      setActiveSection('blog');
      return;
    }
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['home', ...NAV_ITEMS.map((item) => item.id)];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-28% 0px -58% 0px', threshold: 0.01 },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [location.pathname]);

  const handleNavClick = (id: string, hash: string) => {
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      setTimeout(() => {
        if (id === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
      return;
    }
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveSection('home');
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(id);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#F3E2DD]/70 bg-[#FFF6F0]/92 backdrop-blur-md transition-colors dark:border-[#2B2129] dark:bg-[#141016]/92 no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:gap-6 sm:px-6 lg:px-10">
        {/* Zone 1: HK Botanical Monogram + Vertical Rule + Full Name */}
        <Link
          to="/"
          onClick={() => handleNavClick('home', '#home')}
          className="inline-flex items-center gap-3.5 text-[#1D1B1E] whitespace-nowrap shrink-0 dark:text-[#F5EFF2]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 42 38"
            className="h-8 w-9"
            fill="none"
          >
            <path
              d="M5 7 V31 M5 19 H17 M17 7 V31"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M22 7 V31 M22 20 L33 9 M24 18 L34 31"
              stroke="#CC5A7A"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M32 6 C35 4, 38 6, 37 10 C34 11, 31 9, 32 6 Z"
              fill="#DF859D"
            />
          </svg>
          <span aria-hidden="true" className="hidden h-5 w-px bg-[#DFC7CC] sm:inline-block dark:bg-[#3A2D35]" />
          <span className="text-[15px] font-medium tracking-tight">{brandName}</span>
        </Link>

        {/* Zone 2: Minimal Nav with Soft Blush Active Capsule */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-3 lg:gap-5 text-[14px] font-medium text-[#3F383C] dark:text-[#D7CCD2]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeSection === item.id ||
              (activeSection === 'home' && item.id === 'about');
            return (
              <a
                key={item.id}
                href={`/${item.hash}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id, item.hash);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#FBE2E6] text-[#9E3554] font-semibold dark:bg-[#301E28] dark:text-[#F09EB6]'
                    : 'hover:text-[#CC5A7A] dark:hover:text-[#E57A98]'
                }`}
              >
                {isActive && item.id === 'about' && (
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switch + Resume Pill Button */}
        <div className="flex items-center gap-3 shrink-0">
          <span aria-hidden="true" className="hidden h-5 w-px bg-[#DFC7CC] md:inline-block dark:bg-[#3A2D35]" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EED5DC] bg-white/80 px-2.5 text-[#3F383C] transition-colors hover:border-[#CC5A7A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CC5A7A] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#E5DCE1]"
          >
            <Sun
              className={`h-3.5 w-3.5 ${
                theme === 'light' ? 'text-[#CC5A7A]' : 'text-[#8C7D85]'
              }`}
              aria-hidden="true"
            />
            <Moon
              className={`h-3.5 w-3.5 ${
                theme === 'dark' ? 'text-[#E57A98]' : 'text-[#8C7D85]'
              }`}
              aria-hidden="true"
            />
          </button>

          <Link
            to="/resume"
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#CC5A7A] to-[#B74366] px-5 text-xs font-semibold text-white shadow-[0_6px_16px_-4px_rgba(183,67,102,0.45)] transition-all hover:brightness-105 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CC5A7A] dark:from-[#E57A98] dark:to-[#CC5A7A] dark:text-[#141016]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Resume</span>
          </Link>
        </div>
      </div>

      {/* Permanent Mobile Quick Nav Strip matching user mockup */}
      <nav
        aria-label="Mobile quick navigation"
        className="border-t border-[#F3E2DD]/70 px-3 py-2 md:hidden dark:border-[#2B2129]"
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-1">
          {MOBILE_STRIP_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`/${item.hash}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id, item.hash);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#FBE2E6] text-[#9E3554] font-semibold dark:bg-[#301E28] dark:text-[#F09EB6]'
                    : 'text-[#3F383C] hover:text-[#CC5A7A] dark:text-[#D7CCD2] dark:hover:text-[#E57A98]'
                }`}
              >
                {item.id === 'home' && <Home className="h-3 w-3" aria-hidden="true" />}
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
