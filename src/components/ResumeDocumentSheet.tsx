import type { EducationItem, ExperienceItem, ProfileSettings, SocialLink } from '../types/portfolio.ts';

interface ResumeDocumentSheetProps {
  profile: Pick<
    ProfileSettings,
    'fullName' | 'designation' | 'email' | 'phone' | 'location' | 'careerObjective'
  >;
  experiences?: ExperienceItem[];
  education?: EducationItem[];
  socialLinks?: SocialLink[];
}

export function ResumeDocumentSheet({
  profile,
  experiences = [],
  education = [],
  socialLinks = [],
}: ResumeDocumentSheetProps) {
  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-[#F0DCDF] bg-white p-6 shadow-xs sm:p-10 dark:border-[#2B2129] dark:bg-[#19141C]">
      <header className="border-b border-[#F0DCDF] pb-5 dark:border-[#2B2129]">
        <h3 className="font-display text-2xl font-bold text-[#1D1B1E] sm:text-3xl dark:text-[#F5EFF2]">
          {profile.fullName}
        </h3>
        <p className="mt-1 text-sm font-medium text-[#CC5A7A] sm:text-base dark:text-[#E57A98]">
          {profile.designation}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5458] dark:text-[#B8ADB3]">
          <span>{profile.email}</span>
          {profile.phone && (
            <>
              <span aria-hidden="true">·</span>
              <span>{profile.phone}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{profile.location}</span>
          {socialLinks.map((l) => (
            <span key={l.id}>
              <span aria-hidden="true">· </span>
              {l.label}: {l.url}
            </span>
          ))}
        </div>
      </header>

      <section className="mt-5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
          Career Objective
        </h4>
        <p className="mt-2 text-sm leading-relaxed text-[#3B3439] dark:text-[#D5C9D0]">
          {profile.careerObjective}
        </p>
      </section>

      {experiences.length > 0 && (
        <section className="mt-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
            Professional Experience
          </h4>
          <div className="mt-3 space-y-4">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h5 className="font-display text-base font-semibold text-[#1D1B1E] sm:text-lg dark:text-[#F5EFF2]">
                    {exp.designation} — {exp.companyName}
                  </h5>
                  <span className="font-mono text-xs text-[#5C5458] tabular-nums dark:text-[#B8ADB3]">
                    {exp.duration} · {exp.location}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#4A4348] dark:text-[#C5B7BE]">{exp.summary}</p>
                {exp.responsibilities.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#3B3439] dark:text-[#D5C9D0]">
                    {exp.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="mt-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#CC5A7A] dark:text-[#E57A98]">
            Education
          </h4>
          <div className="mt-3 space-y-3.5">
            {education.map((edu) => {
              const dept = edu.department?.trim() || '';
              const showDept = dept && dept.toUpperCase() !== 'N/A';
              const heading = !showDept
                ? edu.degree
                : /\bin\b/i.test(edu.degree)
                  ? `${edu.degree} — ${dept}`
                  : `${edu.degree} in ${dept}`;
              return (
                <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h5 className="font-display text-base font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
                      {heading}
                    </h5>
                    <p className="text-sm text-[#5C5458] dark:text-[#B8ADB3]">
                      {edu.institution}
                      {edu.cgpa ? ` · ${edu.cgpa}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#5C5458] tabular-nums dark:text-[#B8ADB3]">
                    {edu.graduationYear} · {edu.duration}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
