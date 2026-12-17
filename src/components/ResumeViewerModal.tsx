import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import type { EducationItem, ExperienceItem } from '../types/portfolio.ts';
import { downloadPdfFromUrl } from '../utils/download.ts';
import { useToast } from '../context/ToastContext.tsx';
import { ResumeDocumentSheet } from './ResumeDocumentSheet.tsx';

interface ResumeViewerModalProps {
  open: boolean;
  onClose: () => void;
  fullName: string;
  designation: string;
  email: string;
  phone: string;
  location: string;
  resumeFilename: string;
  resumePdfUrl?: string;
  careerObjective: string;
  experiences?: ExperienceItem[];
  education?: EducationItem[];
}

export function ResumeViewerModal({
  open,
  onClose,
  fullName,
  designation,
  email,
  phone,
  location,
  resumeFilename,
  resumePdfUrl = '/api/resume/download',
  careerObjective,
  experiences = [],
  education = [],
}: ResumeViewerModalProps) {
  const { showToast } = useToast();
  const hasCustomPdf = resumePdfUrl.startsWith('/uploads/');
  const [tab, setTab] = useState<'formatted' | 'pdf'>(hasCustomPdf ? 'pdf' : 'formatted');

  useEffect(() => {
    setTab(resumePdfUrl.startsWith('/uploads/') ? 'pdf' : 'formatted');
  }, [resumePdfUrl, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = async () => {
    try {
      await downloadPdfFromUrl('/api/resume/download', resumeFilename || 'Resume.pdf');
      showToast('Resume PDF downloaded.', 'success');
    } catch {
      showToast('Unable to download resume PDF.', 'error');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#F0DCDF] bg-white shadow-2xl dark:border-[#2B2129] dark:bg-[#19141C]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0DCDF] bg-[#FFF6F0] px-4 py-3 sm:px-6 dark:border-[#2B2129] dark:bg-[#141016]">
          <div className="min-w-0">
            <h2
              id="resume-modal-title"
              className="truncate font-display text-lg font-bold text-[#1D1B1E] dark:text-[#F5EFF2]"
            >
              {fullName} — Resume
            </h2>
            <p className="truncate text-xs text-[#6B5E64] dark:text-[#A3969D]">
              {resumeFilename || 'Resume.pdf'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasCustomPdf && (
              <div className="inline-flex rounded-full border border-[#EAD0D6] bg-white p-0.5 dark:border-[#372832] dark:bg-[#1E1720]">
                <button
                  type="button"
                  onClick={() => setTab('pdf')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                    tab === 'pdf'
                      ? 'bg-[#FBE2E6] text-[#9E3554] dark:bg-[#301E28] dark:text-[#F09EB6]'
                      : 'text-[#5C5458] dark:text-[#B8ADB3]'
                  }`}
                >
                  Uploaded PDF
                </button>
                <button
                  type="button"
                  onClick={() => setTab('formatted')}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                    tab === 'formatted'
                      ? 'bg-[#FBE2E6] text-[#9E3554] dark:bg-[#301E28] dark:text-[#F09EB6]'
                      : 'text-[#5C5458] dark:text-[#B8ADB3]'
                  }`}
                >
                  Summary
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#CC5A7A] to-[#B74366] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-105 dark:from-[#E57A98] dark:to-[#CC5A7A] dark:text-[#141016]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </button>

            <Link
              to="/resume"
              onClick={onClose}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#EAD0D6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1D1B1E] hover:border-[#CC5A7A] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Full View</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAD0D6] bg-white text-[#3F383C] hover:border-[#CC5A7A] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#E5DCE1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#F8F3F5] p-3 sm:p-6 dark:bg-[#120E14]">
          {tab === 'pdf' && hasCustomPdf ? (
            <div className="overflow-hidden rounded-xl border border-[#EAD0D6] bg-white dark:border-[#372832] dark:bg-[#19141C]">
              <object
                data="/api/resume/download?inline=1#view=FitH"
                type="application/pdf"
                aria-label={`${fullName} Uploaded Resume PDF`}
                className="h-[66vh] w-full"
              >
                <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                  <FileText className="h-10 w-10 text-[#CC5A7A]" aria-hidden="true" />
                  <p className="font-display text-lg font-semibold text-[#1D1B1E] dark:text-[#F5EFF2]">
                    {resumeFilename || 'Uploaded Resume.pdf'}
                  </p>
                  <p className="max-w-md text-xs text-[#5C5458] dark:text-[#B8ADB3]">
                    Inline PDF preview is not available in this browser view. Click Download PDF to save and open your file.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#CC5A7A] px-5 py-2 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download PDF
                  </button>
                </div>
              </object>
            </div>
          ) : (
            <ResumeDocumentSheet
              profile={{ fullName, designation, email, phone, location, careerObjective }}
              experiences={experiences}
              education={education}
            />
          )}
        </div>
      </div>
    </div>
  );
}
