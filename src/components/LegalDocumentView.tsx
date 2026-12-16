import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  buildSafeMailtoHref,
  getLegalDocument,
  getPendingFieldLabel,
  resolveLegalContactConfig,
  type LegalContactConfig,
  type LegalDocumentType,
} from '../config/legal';
import { usePreferences } from '../context/PreferencesContext';

interface LegalContactCardProps {
  contact: LegalContactConfig;
  emailSubject?: string;
}

export function LegalContactCard({
  contact,
  emailSubject,
}: LegalContactCardProps) {
  const { t } = usePreferences();
  const [copied, setCopied] = useState(false);

  const mailtoHref = useMemo(
    () => buildSafeMailtoHref(contact.contactEmail, emailSubject),
    [contact.contactEmail, emailSubject]
  );

  const handleCopyEmail = async () => {
    if (!contact.contactEmail) return;
    try {
      await navigator.clipboard.writeText(contact.contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 sm:p-5 space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#6366F1]/12 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE] flex items-center justify-center shrink-0">
          <Mail className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-bold text-[#111827] dark:text-white">
            {t.legal.contactCardTitle}
          </h3>
          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
            {t.legal.contactCardDesc}
          </p>
        </div>
      </div>

      {contact.contactEmail && mailtoHref ? (
        <div className="rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-3.5 space-y-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
              {t.legal.contactEmailLabel}
            </p>
            <p className="text-sm font-bold text-[#111827] dark:text-white break-all mt-0.5">
              {contact.contactEmail}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={mailtoHref}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] purple:bg-[#9333EA] purple:hover:bg-[#7E22CE] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.legal.contactSendEmail}</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 text-[#111827] dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {t.legal.contactCopied}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]" />
                  <span>{t.legal.contactCopyEmail}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-3 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            {t.legal.contactPendingNotice}
          </p>
        </div>
      )}

      <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
        {t.legal.contactPurposes}
      </p>
    </section>
  );
}

interface LegalDocumentViewProps {
  documentType: LegalDocumentType;
  onBack: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function LegalDocumentView({
  documentType,
  onBack,
  primaryActionLabel,
  onPrimaryAction,
}: LegalDocumentViewProps) {
  const { language, t } = usePreferences();
  const contact = useMemo(() => resolveLegalContactConfig(), []);
  const doc = useMemo(
    () => getLegalDocument(documentType, language, contact),
    [documentType, language, contact]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [documentType]);

  const HeaderIcon = documentType === 'terms' ? FileText : ShieldCheck;

  return (
    <div className="min-h-screen bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#140C24] text-[#111827] dark:text-white pb-16">
      <header className="sticky top-0 z-30 bg-[#F4F5F9]/92 dark:bg-[#0F0E13]/92 purple:bg-[#140C24]/92 backdrop-blur-md border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.legal.back}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#111827] dark:text-white hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white truncate">
              {doc.title}
            </h1>
            <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] font-mono-nums truncate">
              {t.legal.versionPrefix}
              {doc.version} • {t.legal.updatedAtLabel} {doc.updatedAtDisplay}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#6366F1]/12 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE] flex items-center justify-center shrink-0">
            <HeaderIcon className="w-5 h-5" />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 sm:p-6 space-y-3">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            {doc.title}
          </h2>
          <p className="text-sm sm:text-[15px] text-[#374151] dark:text-[#D1D5DB] purple:text-[#EDE9FE] leading-relaxed">
            {doc.intro}
          </p>
          {doc.languageNotice && (
            <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] rounded-xl px-3.5 py-2.5">
              {doc.languageNotice}
            </p>
          )}
        </section>

        {contact.pendingFields.length > 0 && (
          <section className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  {t.legal.pendingConfigTitle}
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
                  {t.legal.pendingConfigBody}
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-xs text-amber-800 dark:text-amber-200/90">
                  {contact.pendingFields.map((field) => (
                    <li key={field}>{getPendingFieldLabel(field, language)}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        <article className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] divide-y divide-[#E2E4EC] dark:divide-[#2A2738] purple:divide-[#392466]">
          {doc.sections.map((section) => (
            <section key={section.heading} className="p-4 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-[#111827] dark:text-white tracking-tight">
                {section.heading}
              </h3>

              {section.paragraphs?.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-[15px] text-[#374151] dark:text-[#D1D5DB] purple:text-[#EDE9FE] leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}

              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2 pl-1">
                  {section.bullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#374151] dark:text-[#D1D5DB] purple:text-[#EDE9FE] leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#6366F1] dark:bg-[#8B5CF6] purple:bg-[#C084FC] mt-2 shrink-0"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.note && (
                <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] rounded-xl px-3.5 py-3 leading-relaxed">
                  {section.note}
                </p>
              )}
            </section>
          ))}
        </article>

        <LegalContactCard
          contact={contact}
          emailSubject={`DroidPort Store — ${doc.title}`}
        />

        {primaryActionLabel && onPrimaryAction && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="w-full min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA] hover:from-[#5B21B6] hover:to-[#7E22CE] text-white text-sm font-bold shadow-lg shadow-[#7C3AED]/25 active:scale-[0.99] transition-all"
            >
              {primaryActionLabel}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
