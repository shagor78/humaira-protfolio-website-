import { Link } from 'react-router-dom';
import type { ProfileSettings, SocialLink } from '../types/portfolio.ts';
import { sanitizeUrl } from '../utils/portfolio.ts';

interface FooterProps {
  profile: ProfileSettings;
  socialLinks: SocialLink[];
}

export function Footer({ profile, socialLinks }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#F2E0DA] bg-[#FFF6F0] py-10 text-sm text-[#5C5458] dark:border-[#2B2129] dark:bg-[#141016] dark:text-[#B8ADB3] no-print">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-10">
        <div>
          <p className="font-display text-base font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
            {profile.fullName}
          </p>
          <p className="mt-1 text-xs">
            © {year} {profile.fullName}. All rights reserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
          <Link to="/blog" className="hover:text-[#CC5A7A] dark:hover:text-[#E57A98]">
            Blog
          </Link>
          <Link to="/resume" className="hover:text-[#CC5A7A] dark:hover:text-[#E57A98]">
            Resume
          </Link>
          {socialLinks.map((link) => {
            const safe = sanitizeUrl(link.url);
            if (!safe) return null;
            return (
              <a
                key={link.id}
                href={safe}
                target={safe.startsWith('http') ? '_blank' : undefined}
                rel={safe.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="hover:text-[#CC5A7A] dark:hover:text-[#E57A98]"
              >
                {link.label}
              </a>
            );
          })}
          <Link
            to="/admin"
            className="text-[#CC5A7A] underline underline-offset-4 hover:text-[#B74366] dark:text-[#E57A98] dark:hover:text-[#F09EB6]"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
