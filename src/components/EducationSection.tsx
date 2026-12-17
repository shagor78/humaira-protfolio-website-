import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { EducationItem } from '../types/portfolio.ts';

interface EducationSectionProps {
  education: EducationItem[];
}

export function EducationSection({ education }: EducationSectionProps) {
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  const toggle = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section
      id="education"
      className="border-b border-[#F2E0DA] bg-white py-16 sm:py-24 dark:border-[#2B2129] dark:bg-[#19141C]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
            Education
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1D1B1E] sm:text-4xl dark:text-[#F5EFF2]">
            Academic Qualifications
          </h2>
        </div>

        {education.length === 0 ? (
          <p className="mt-8 text-sm text-[#5C5458] dark:text-[#B8ADB3]">
            No education entries added yet.
          </p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {education.map((edu) => {
              const isExpanded = expandedIds.includes(edu.id);
              const showDept = edu.department && edu.department.trim().toUpperCase() !== 'N/A';

              return (
                <article
                  key={edu.id}
                  className="flex flex-col justify-between border-t-2 border-[#CC5A7A] pt-5 dark:border-[#E57A98]"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-[#CC5A7A] tabular-nums dark:text-[#E57A98]">
                        {edu.graduationYear} · {edu.duration}
                      </span>
                      {edu.cgpa && (
                        <span className="font-mono font-semibold text-[#1D1B1E] tabular-nums dark:text-[#F5EFF2]">
                          {edu.cgpa}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-display text-xl font-bold text-[#1D1B1E] dark:text-[#F5EFF2]">
                      {edu.degree}
                    </h3>
                    {showDept && (
                      <p className="mt-1 text-sm font-medium text-[#4A4348] dark:text-[#D5C9D0]">
                        {edu.department}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-[#5C5458] dark:text-[#B8ADB3]">
                      {edu.institution}
                    </p>

                    {isExpanded && edu.highlights.length > 0 && (
                      <ul className="mt-4 space-y-1.5 border-t border-[#F0DCDF] pt-3 text-sm text-[#3B3439] dark:border-[#30242C] dark:text-[#D5C9D0]">
                        {edu.highlights.map((h, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#CC5A7A] dark:bg-[#E57A98]"
                            />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {edu.highlights.length > 0 && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => toggle(edu.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
                      >
                        {isExpanded ? 'Hide highlights' : 'Show highlights'}
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
