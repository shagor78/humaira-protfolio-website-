import type { PortfolioDataResponse } from '../types/portfolio.ts';
import { HeroSection } from '../components/HeroSection.tsx';
import { AboutSection } from '../components/AboutSection.tsx';
import { ExperienceSection } from '../components/ExperienceSection.tsx';
import { EducationSection } from '../components/EducationSection.tsx';
import { BlogSection } from '../components/BlogSection.tsx';
import { ContactSection } from '../components/ContactSection.tsx';

interface HomePageProps {
  data: PortfolioDataResponse;
}

export function HomePage({ data }: HomePageProps) {
  return (
    <main>
      <HeroSection
        profile={data.profile}
        socialLinks={data.socialLinks}
        experiences={data.experiences}
        education={data.education}
      />
      <AboutSection profile={data.profile} />
      <ExperienceSection experiences={data.experiences} />
      <EducationSection education={data.education} />
      <BlogSection posts={data.blogPosts} />
      <ContactSection profile={data.profile} socialLinks={data.socialLinks} />
    </main>
  );
}
