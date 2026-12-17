import type { ProfileSettings } from '../types/portfolio.ts';

interface AboutSectionProps {
  profile: ProfileSettings;
}

export function AboutSection({ profile }: AboutSectionProps) {
  const pillars = [
    { title: 'Career Objective', body: profile.careerObjective },
    { title: 'Academic Foundation', body: profile.educationSummary },
    { title: 'Professional Interests', body: profile.professionalInterests },
    { title: 'Long-Term Goals', body: profile.careerGoals },
  ];

  return (
    <section
      id="about"
      className="border-b border-[#F2E0DA] bg-white py-16 sm:py-24 dark:border-[#2B2129] dark:bg-[#19141C]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
              About
            </p>
            <h2 className="mt-2 font-sans text-xl font-semibold leading-snug tracking-tight text-[#1D1B1E] sm:text-2xl dark:text-[#F5EFF2]">
              {profile.tagline}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#4A4348] sm:text-[15px] dark:text-[#C5B7BE]">
              {profile.aboutIntro}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:col-span-7">
            {pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="border-t border-[#F0DCDF] pt-5 dark:border-[#30242C]"
              >
                <h3 className="font-display text-lg font-semibold text-[#1D1B1E] dark:text-[#F5EFF2]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A4348] dark:text-[#C5B7BE]">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        {profile.achievements && profile.achievements.length > 0 && (
          <div className="mt-14 border-t border-[#F0DCDF] pt-10 dark:border-[#30242C]">
            <h3 className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
              Selected Highlights
            </h3>
            <ul className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
              {profile.achievements.map((item, idx) => (
                <li
                  key={idx}
                  className="border-t border-[#F4E3E6] pt-4 text-sm leading-relaxed text-[#3B3439] dark:border-[#2B2129] dark:text-[#D5C9D0]"
                >
                  <span className="font-mono text-xs font-semibold text-[#CC5A7A] tabular-nums dark:text-[#E57A98]">
                    0{idx + 1}.
                  </span>
                  <p className="mt-2">{item}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
