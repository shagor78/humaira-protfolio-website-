import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ExperienceItem } from '../types/portfolio.ts';

interface ExperienceSectionProps {
  experiences: ExperienceItem[];
}

export function ExperienceSection({ experiences }: ExperienceSectionProps) {
  const [expandedIds, setExpandedIds] = useState<number[]>(() =>
    experiences.length > 0 ? [experiences[0].id] : [],
  );

  const toggle = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section
      id="experience"
      className="border-b border-[#F2E0DA] bg-[#FFF6F0] py-16 sm:py-24 dark:border-[#2B2129] dark:bg-[#141016]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#CC5A7A] dark:text-[#E57A98]">
            Experience
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1D1B1E] sm:text-4xl dark:text-[#F5EFF2]">
            Professional Timeline
          </h2>
        </div>

        {experiences.length === 0 ? (
          <p className="mt-8 text-sm text-[#5C5458] dark:text-[#B8ADB3]">
            No experience entries added yet.
          </p>
        ) : (
          <div className="mt-10 divide-y divide-[#F0DCDF] border-y border-[#F0DCDF] dark:divide-[#2B2129] dark:border-[#2B2129]">
            {experiences.map((exp) => {
              const isExpanded = expandedIds.includes(exp.id);
              return (
                <article
                  key={exp.id}
                  className="grid grid-cols-1 gap-4 py-8 md:grid-cols-12 md:gap-8"
                >
                  <div className="md:col-span-4">
                    <p className="font-mono text-xs font-semibold text-[#CC5A7A] tabular-nums dark:text-[#E57A98]">
                      {exp.duration}
                    </p>
                    <p className="mt-1 text-xs text-[#5C5458] dark:text-[#B8ADB3]">
                      {exp.location}
                      {exp.isCurrent ? ' · Current' : ''}
                    </p>
                  </div>

                  <div className="md:col-span-8">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <h3 className="font-display text-xl font-semibold text-[#1D1B1E] dark:text-[#F5EFF2]">
                          {exp.designation}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-[#5C5458] dark:text-[#C5B7BE]">
                          {exp.companyName}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggle(exp.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-[36px] items-center gap-1.5 self-start text-xs font-semibold text-[#CC5A7A] hover:underline whitespace-nowrap shrink-0 dark:text-[#E57A98]"
                      >
                        {isExpanded ? 'Hide details' : 'View details'}
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#4A4348] dark:text-[#C5B7BE]">
                      {exp.summary}
                    </p>

                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t border-[#F2E0DA] pt-4 dark:border-[#2B2129]">
                        {exp.responsibilities.length > 0 && (
                          <ul className="space-y-1.5 text-sm text-[#3B3439] dark:text-[#D5C9D0]">
                            {exp.responsibilities.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#CC5A7A] dark:bg-[#E57A98]"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {exp.technologies.length > 0 && (
                          <p className="text-xs text-[#5C5458] dark:text-[#B8ADB3]">
                            <span className="font-semibold text-[#1D1B1E] dark:text-[#F5EFF2]">
                              Tools &amp; Methods:{' '}
                            </span>
                            {exp.technologies.join(' · ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
