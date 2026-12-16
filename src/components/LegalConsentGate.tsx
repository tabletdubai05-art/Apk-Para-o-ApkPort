import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  FileText,
  Gamepad2,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  PRIVACY_VERSION,
  TERMS_VERSION,
  type LegalDocumentType,
} from '../config/legal';
import { usePreferences } from '../context/PreferencesContext';
import { canSubmitLegalConsent } from '../services/legalConsent';
import { LegalDocumentView } from './LegalDocumentView';

interface LegalConsentGateProps {
  isReconsent?: boolean;
  previousTermsVersion?: string | null;
  previousPrivacyVersion?: string | null;
  onAccept: (timestamps: {
    termsAcceptedAt: string;
    privacyAcknowledgedAt: string;
  }) => Promise<void> | void;
}

export function LegalConsentGate({
  isReconsent = false,
  previousTermsVersion = null,
  previousPrivacyVersion = null,
  onAccept,
}: LegalConsentGateProps) {
  const { t } = usePreferences();

  const [viewingDocument, setViewingDocument] =
    useState<LegalDocumentType | null>(null);
  const [termsChecked, setTermsChecked] = useState(false);
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [termsCheckedAt, setTermsCheckedAt] = useState<string | null>(null);
  const [privacyCheckedAt, setPrivacyCheckedAt] = useState<string | null>(null);
  const [declinedNoticeVisible, setDeclinedNoticeVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);

  const canContinue = canSubmitLegalConsent(termsChecked, privacyChecked);

  const handleToggleTerms = (checked: boolean) => {
    setTermsChecked(checked);
    setTermsCheckedAt(checked ? new Date().toISOString() : null);
    if (checked && privacyChecked) {
      setDeclinedNoticeVisible(false);
    }
  };

  const handleTogglePrivacy = (checked: boolean) => {
    setPrivacyChecked(checked);
    setPrivacyCheckedAt(checked ? new Date().toISOString() : null);
    if (checked && termsChecked) {
      setDeclinedNoticeVisible(false);
    }
  };

  const handleContinue = async () => {
    if (!canContinue || submitting) return;
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      await onAccept({
        termsAcceptedAt: termsCheckedAt ?? nowIso,
        privacyAcknowledgedAt: privacyCheckedAt ?? nowIso,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (viewingDocument) {
    return (
      <LegalDocumentView
        documentType={viewingDocument}
        onBack={() => setViewingDocument(null)}
        primaryActionLabel={t.legal.backToConsent}
        onPrimaryAction={() => setViewingDocument(null)}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-consent-heading"
      className="min-h-screen bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#140C24] text-[#111827] dark:text-white pt-safe pb-safe flex flex-col justify-center"
    >
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="w-full max-w-md mx-auto px-5 py-8 sm:py-10 space-y-6"
      >
        {/* Brand & Header */}
        <header className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl overflow-hidden bg-[#1D1135] border border-[#392466]/60 shadow-lg shadow-[#7C3AED]/20 flex items-center justify-center">
            {!iconFailed ? (
              <img
                src="/icon.png"
                alt="DroidPort Store"
                onError={() => setIconFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Gamepad2 className="w-8 h-8 text-[#C084FC]" aria-hidden="true" />
            )}
          </div>

          <p className="text-sm font-bold tracking-tight text-[#111827] dark:text-white">
            DroidPort Store
          </p>

          {isReconsent && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6366F1]/12 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 border border-[#6366F1]/30 purple:border-[#A855F7]/40 text-[#4F46E5] dark:text-[#C7D2FE] purple:text-[#E9D5FF] text-xs font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.legal.gateReconsentBadge}</span>
            </div>
          )}

          <h1
            id="legal-consent-heading"
            className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#111827] dark:text-white leading-tight pt-0.5"
          >
            {isReconsent ? t.legal.gateReconsentTitle : t.legal.gateTitle}
          </h1>

          <p className="text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#DDD6FE] leading-relaxed max-w-[36ch] mx-auto">
            {isReconsent ? t.legal.gateReconsentDesc : t.legal.gateDescription}
          </p>

          {isReconsent && (previousTermsVersion || previousPrivacyVersion) && (
            <div className="rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] px-3.5 py-2.5 text-[11px] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] space-y-1 font-mono-nums">
              <p>
                {t.legal.gatePreviousVersion} {t.legal.termsTitle} v
                {previousTermsVersion ?? '—'} • {t.legal.privacyTitle} v
                {previousPrivacyVersion ?? '—'}
              </p>
              <p className="text-[#111827] dark:text-white font-semibold">
                {t.legal.gateCurrentVersion} {t.legal.termsTitle} v
                {TERMS_VERSION} • {t.legal.privacyTitle} v{PRIVACY_VERSION}
              </p>
            </div>
          )}
        </header>

        {/* Accessible Legal Document Cards */}
        <section aria-label={t.legal.sectionTitle} className="space-y-3">
          <button
            type="button"
            onClick={() => setViewingDocument('terms')}
            className="w-full text-left rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#7C3AED]/60 dark:hover:border-[#8B5CF6]/70 purple:hover:border-[#C084FC]/70 p-4 sm:p-5 space-y-2.5 shadow-sm transition-all active:scale-[0.995] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white tracking-tight">
                {t.legal.termsTitle}
              </h2>
              <FileText
                className="w-5 h-5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] purple:group-hover:text-[#D8B4FE] transition-colors shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
              {t.legal.termsCardDesc}
            </p>
            <span className="pt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-white group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors">
              <span>{t.legal.readDocument}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewingDocument('privacy')}
            className="w-full text-left rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#7C3AED]/60 dark:hover:border-[#8B5CF6]/70 purple:hover:border-[#C084FC]/70 p-4 sm:p-5 space-y-2.5 shadow-sm transition-all active:scale-[0.995] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white tracking-tight">
                {t.legal.privacyTitle}
              </h2>
              <ShieldCheck
                className="w-5 h-5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA] purple:group-hover:text-[#D8B4FE] transition-colors shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
              {t.legal.privacyCardDesc}
            </p>
            <span className="pt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-white group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors">
              <span>{t.legal.readDocument}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </button>
        </section>

        <div className="border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]" />

        {/* Two Independent Checkboxes (Unchecked by Default) */}
        <section className="space-y-1.5">
          <label className="min-h-[44px] flex items-center gap-3 py-1.5 cursor-pointer select-none">
            <span className="relative flex items-center justify-center shrink-0">
              <input
                type="checkbox"
                checked={termsChecked}
                onChange={(e) => handleToggleTerms(e.target.checked)}
                className="sr-only peer"
              />
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#7C3AED] dark:peer-focus-visible:ring-offset-[#0F0E13] ${
                  termsChecked
                    ? 'bg-[#7C3AED] border-[#7C3AED] purple:bg-[#9333EA] purple:border-[#A855F7] text-white'
                    : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border-[#9CA3AF] dark:border-[#4B4663] purple:border-[#5B3D9E]'
                }`}
              >
                {termsChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
            </span>
            <span className="text-sm text-[#111827] dark:text-[#F3F4F6] purple:text-[#F5F3FF] leading-snug">
              {t.legal.checkboxTerms}
            </span>
          </label>

          <label className="min-h-[44px] flex items-center gap-3 py-1.5 cursor-pointer select-none">
            <span className="relative flex items-center justify-center shrink-0">
              <input
                type="checkbox"
                checked={privacyChecked}
                onChange={(e) => handleTogglePrivacy(e.target.checked)}
                className="sr-only peer"
              />
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#7C3AED] dark:peer-focus-visible:ring-offset-[#0F0E13] ${
                  privacyChecked
                    ? 'bg-[#7C3AED] border-[#7C3AED] purple:bg-[#9333EA] purple:border-[#A855F7] text-white'
                    : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border-[#9CA3AF] dark:border-[#4B4663] purple:border-[#5B3D9E]'
                }`}
              >
                {privacyChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
            </span>
            <span className="text-sm text-[#111827] dark:text-[#F3F4F6] purple:text-[#F5F3FF] leading-snug">
              {t.legal.checkboxPrivacy}
            </span>
          </label>
        </section>

        {declinedNoticeVisible && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-3 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                {t.legal.declineNoticeTitle}
              </p>
              <p className="text-xs text-rose-600 dark:text-rose-300/90 leading-relaxed">
                {t.legal.declineNoticeBody}
              </p>
            </div>
          </div>
        )}

        {/* Primary Continue Button + Non-Bypassing Decline */}
        <footer className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={!canContinue || submitting}
            onClick={() => void handleContinue()}
            className={`w-full min-h-[50px] px-5 rounded-2xl text-sm sm:text-base font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#7C3AED] dark:focus-visible:ring-offset-[#0F0E13] ${
              canContinue && !submitting
                ? 'bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA] hover:from-[#5B21B6] hover:to-[#7E22CE] text-white shadow-lg shadow-[#7C3AED]/30 active:scale-[0.99]'
                : 'bg-[#E2E4EC] dark:bg-[#2A2738] purple:bg-[#2D1B54] text-[#6B7280] dark:text-[#6B7280] purple:text-[#8B7AB8] cursor-not-allowed'
            }`}
          >
            {submitting ? t.legal.savingAction : t.legal.continueAction}
          </button>

          <button
            type="button"
            onClick={() => setDeclinedNoticeVisible(true)}
            className="w-full min-h-[38px] rounded-xl text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white transition-colors"
          >
            {t.legal.declineAction}
          </button>
        </footer>
      </motion.main>
    </div>
  );
}
