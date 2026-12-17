import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Eye, FileText, Printer } from 'lucide-react';
import type { PortfolioDataResponse } from '../types/portfolio.ts';
import { downloadPdfFromUrl } from '../utils/download.ts';
import { useToast } from '../context/ToastContext.tsx';
import { ResumeDocumentSheet } from '../components/ResumeDocumentSheet.tsx';

interface ResumePageProps {
  data: PortfolioDataResponse;
}

export function ResumePage({ data }: ResumePageProps) {
  const { profile, experiences, education, socialLinks } = data;
  const { showToast } = useToast();
  const hasCustomPdf = profile.resumePdfUrl.startsWith('/uploads/');
  const [viewMode, setViewMode] = useState<'formatted' | 'pdf'>(
    hasCustomPdf ? 'pdf' : 'formatted',
  );
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadPdfFromUrl('/api/resume/download', profile.resumeFilename || 'Resume.pdf');
      showToast('Resume PDF downloaded.', 'success');
    } catch {
      showToast('Unable to download resume PDF.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="bg-[#FFF6F0] py-10 sm:py-14 dark:bg-[#141016]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Portfolio
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasCustomPdf && (
              <div className="inline-flex rounded-full border border-[#EAD0D6] bg-white p-1 dark:border-[#372832] dark:bg-[#1E1720]">
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'pdf'
                      ? 'bg-[#FBE2E6] text-[#9E3554] dark:bg-[#301E28] dark:text-[#F09EB6]'
                      : 'text-[#5C5458] hover:text-[#1D1B1E] dark:text-[#B8ADB3]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Uploaded PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('formatted')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'formatted'
                      ? 'bg-[#FBE2E6] text-[#9E3554] dark:bg-[#301E28] dark:text-[#F09EB6]'
                      : 'text-[#5C5458] hover:text-[#1D1B1E] dark:text-[#B8ADB3]'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Formatted CV</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#EAD0D6] bg-white px-4 py-2 text-xs font-semibold text-[#1D1B1E] hover:border-[#CC5A7A] dark:border-[#372832] dark:bg-[#1E1720] dark:text-[#F5EFF2]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#CC5A7A] to-[#B74366] px-5 py-2 text-xs font-semibold text-white hover:brightness-105 disabled:opacity-60 dark:from-[#E57A98] dark:to-[#CC5A7A] dark:text-[#141016]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {downloading ? 'Downloading...' : 'Download PDF'}
            </button>
          </div>
        </div>

        {viewMode === 'pdf' && hasCustomPdf ? (
          <div className="mb-8 overflow-hidden rounded-2xl border border-[#F0DCDF] bg-white shadow-xs dark:border-[#2B2129] dark:bg-[#19141C]">
            <div className="flex items-center justify-between border-b border-[#F0DCDF] px-5 py-3 text-xs text-[#5C5458] dark:border-[#2B2129] dark:text-[#B8ADB3]">
              <span>
                PDF Document: <strong className="text-[#1D1B1E] dark:text-[#F5EFF2]">{profile.resumeFilename}</strong>
              </span>
              <button
                type="button"
                onClick={handleDownload}
                className="font-semibold text-[#CC5A7A] hover:underline dark:text-[#E57A98]"
              >
                Save Copy
              </button>
            </div>
            <object
              data="/api/resume/download?inline=1#view=FitH"
              type="application/pdf"
              aria-label={`${profile.fullName} PDF Resume`}
              className="h-[75vh] w-full bg-[#F8F3F5] dark:bg-[#120E14]"
            >
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-[#1D1B1E] dark:text-[#F5EFF2]">
                  {profile.resumeFilename}
                </p>
                <p className="mt-1 text-xs text-[#5C5458] dark:text-[#B8ADB3]">
                  Inline PDF preview is unavailable in this browser. Download the PDF file or switch to Formatted CV.
                </p>
              </div>
            </object>
          </div>
        ) : (
          <ResumeDocumentSheet
            profile={profile}
            experiences={experiences}
            education={education}
            socialLinks={socialLinks}
          />
        )}
      </div>
    </main>
  );
}
