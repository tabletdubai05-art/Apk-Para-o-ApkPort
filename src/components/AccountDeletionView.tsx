import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Info,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  DELETE_CONFIRMATION_WORDS,
  isDeletionConfirmationValid,
  resolveLegalContactConfig,
  type LegalDocumentType,
} from '../config/legal';
import { usePreferences } from '../context/PreferencesContext';
import {
  communitySupabase,
  isNativeApp,
  PENDING_ACCOUNT_DELETE_KEY,
  PENDING_REPORT_GAME_KEY,
  signInCommunityWithGoogle,
} from '../lib/communitySupabase';
import {
  isSessionRecentlyAuthenticated,
  requestRealAccountDeletion,
  type AccountDeletionErrorCode,
} from '../services/legalConsent';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { LegalContactCard } from './LegalDocumentView';

interface AccountDeletionViewProps {
  user: User | null;
  recentReauthAt?: number | null;
  onBack: () => void;
  onOpenDocument: (doc: LegalDocumentType) => void;
  onAccountDeleted: (deletedUserId: string) => Promise<void> | void;
  onReturnHome: () => void;
}

function getUserDisplayName(user: User): string {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fullName =
    (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta?.name === 'string' && meta.name.trim());
  if (fullName) return fullName;
  if (user.email) return user.email.split('@')[0];
  return 'Usuário';
}

function getUserAvatarUrl(user: User): string | null {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const raw =
    (typeof meta?.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta?.picture === 'string' && meta.picture.trim());
  return sanitizeImageUrl(raw);
}

export function AccountDeletionView({
  user,
  recentReauthAt,
  onBack,
  onOpenDocument,
  onAccountDeleted,
  onReturnHome,
}: AccountDeletionViewProps) {
  const { language, t } = usePreferences();
  const contact = useMemo(() => resolveLegalContactConfig(), []);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [understood, setUnderstood] = useState(false);
  const [confirmationInput, setConfirmationInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteErrorCode, setDeleteErrorCode] =
    useState<AccountDeletionErrorCode | null>(null);
  const [deletedInfo, setDeletedInfo] = useState<{
    deletedAt: string;
    summary?: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    setAvatarFailed(false);
    setAuthLoading(false);
    setAuthError(null);
  }, [user?.id, user?.last_sign_in_at]);

  const expectedWord = DELETE_CONFIRMATION_WORDS[language];
  const isConfirmationValid = isDeletionConfirmationValid(
    confirmationInput,
    language
  );
  const isRecentlyAuthenticated =
    recentReauthAt !== undefined
      ? isSessionRecentlyAuthenticated(user, recentReauthAt)
      : isSessionRecentlyAuthenticated(user);
  const canConfirmDeletion = Boolean(
    user &&
      isRecentlyAuthenticated &&
      understood &&
      isConfirmationValid &&
      !deleting
  );

  const handleGoogleAuth = async (reauthenticate: boolean) => {
    setAuthLoading(true);
    setAuthError(null);
    setDeleteErrorCode(null);
    try {
      try {
        localStorage.removeItem(PENDING_REPORT_GAME_KEY);
        localStorage.setItem(PENDING_ACCOUNT_DELETE_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      await signInCommunityWithGoogle(
        reauthenticate ? { prompt: 'select_account' } : undefined
      );
      if (isNativeApp()) {
        setAuthLoading(false);
      }
    } catch (err) {
      setAuthLoading(false);
      try {
        localStorage.removeItem(PENDING_ACCOUNT_DELETE_KEY);
      } catch {
        // Ignore
      }
      setAuthError(
        err instanceof Error ? err.message : t.legal.deleteErrorUnauthenticated
      );
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setDeleteErrorCode(null);
    await communitySupabase.auth.signOut();
  };

  const handleConfirmDelete = async () => {
    if (!user || !canConfirmDeletion) return;
    setDeleting(true);
    setDeleteErrorCode(null);
    const targetUserId = user.id;

    try {
      const result = await requestRealAccountDeletion(
        confirmationInput,
        language
      );

      if (!result.deleted || !result.deletedAt) {
        setDeleteErrorCode(result.errorCode ?? 'server_error');
        return;
      }

      await onAccountDeleted(targetUserId);
      setDeletedInfo({
        deletedAt: result.deletedAt,
        summary: result.summary,
      });
    } finally {
      setDeleting(false);
    }
  };

  const getFriendlyDeleteError = (code: AccountDeletionErrorCode): string => {
    switch (code) {
      case 'not_deployed':
        return t.legal.deleteErrorNotDeployed;
      case 'unauthenticated':
        return t.legal.deleteErrorUnauthenticated;
      case 'invalid_confirmation':
        return t.legal.deleteErrorInvalidConfirmation;
      case 'network':
        return t.legal.deleteErrorNetwork;
      default:
        return t.legal.deleteErrorGeneric;
    }
  };

  const formatTimestamp = (iso: string): string => {
    const parsed = Date.parse(iso);
    if (!Number.isFinite(parsed)) return iso;
    try {
      return new Intl.DateTimeFormat(language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(parsed));
    } catch {
      return iso;
    }
  };

  const displayName = user ? getUserDisplayName(user) : '';
  const avatarUrl = user ? getUserAvatarUrl(user) : null;
  const userInitial = (displayName.trim()[0] || 'G').toUpperCase();

  return (
    <div className="min-h-screen bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#140C24] text-[#111827] dark:text-white pb-16">
      <header className="sticky top-0 z-30 bg-[#F4F5F9]/92 dark:bg-[#0F0E13]/92 purple:bg-[#140C24]/92 backdrop-blur-md border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] pt-safe">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          <button
            type="button"
            onClick={deletedInfo ? onReturnHome : onBack}
            aria-label={t.legal.back}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#111827] dark:text-white hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white truncate">
            {t.legal.deleteAccountTitle}
          </h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {deletedInfo ? (
          <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-emerald-500/35 p-6 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-[#111827] dark:text-white">
                {t.legal.deleteSuccessTitle}
              </h2>
              <p className="text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#DDD6FE] leading-relaxed max-w-md mx-auto">
                {t.legal.deleteSuccessDesc}
              </p>
              <p className="text-xs font-mono-nums text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] pt-1">
                {t.legal.deleteSuccessAtLabel}:{' '}
                {formatTimestamp(deletedInfo.deletedAt)}
              </p>
            </div>

            {deletedInfo.summary && (
              <div className="rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 text-left space-y-2 max-w-md mx-auto">
                <p className="text-xs font-bold text-[#111827] dark:text-white">
                  {t.legal.deleteSummaryTitle}
                </p>
                <dl className="grid grid-cols-1 gap-1.5 text-xs">
                  {(
                    [
                      [
                        t.legal.deleteSummaryViews,
                        deletedInfo.summary.viewsDeleted,
                      ],
                      [
                        t.legal.deleteSummaryDownloads,
                        deletedInfo.summary.downloadsDeleted,
                      ],
                      [
                        t.legal.deleteSummaryCollections,
                        deletedInfo.summary.collectionsDeleted,
                      ],
                      [
                        t.legal.deleteSummaryReports,
                        deletedInfo.summary.reportsDeleted,
                      ],
                      [
                        t.legal.deleteSummaryConsentsAnonymized,
                        deletedInfo.summary.consentsAnonymized,
                      ],
                    ] as const
                  )
                    .filter(([, count]) => typeof count === 'number')
                    .map(([label, count]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-2 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]"
                      >
                        <dt>{label}</dt>
                        <dd className="font-mono-nums font-bold text-[#111827] dark:text-white">
                          {count}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            )}

            <button
              type="button"
              onClick={onReturnHome}
              className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] text-white text-sm font-bold shadow-md transition-all"
            >
              {t.legal.deleteSuccessReturnBtn}
            </button>
          </section>
        ) : (
          <>
            {/* Intro */}
            <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-rose-500/25 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-500/12 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-lg font-extrabold text-[#111827] dark:text-white tracking-tight">
                    {t.legal.deleteScreenHeading}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#DDD6FE] leading-relaxed">
                    {t.legal.deleteScreenDesc}
                  </p>
                </div>
              </div>
            </section>

            {/* Signed-in account vs guest state */}
            {!user ? (
              <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 sm:p-5 space-y-3.5">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                    {t.legal.deleteGuestTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                    {t.legal.deleteGuestDesc}
                  </p>
                  <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed pt-1">
                    {t.legal.deleteGuestLocalHint}
                  </p>
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="text-xs text-rose-600 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleGoogleAuth(false)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-white hover:bg-[#E8EAF2] dark:hover:bg-gray-100 border border-[#E2E4EC] dark:border-transparent disabled:opacity-60 text-[#111827] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {authLoading
                      ? t.settings.redirecting
                      : t.legal.deleteGuestSignInBtn}
                  </span>
                </button>
              </section>
            ) : (
              <>
                <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                      {t.legal.deleteAccountLabel}
                    </p>
                    {isRecentlyAuthenticated && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{t.legal.deleteReauthVerified}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {avatarUrl && !avatarFailed ? (
                        <img
                          src={avatarUrl}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="w-11 h-11 rounded-full object-cover border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] text-white font-bold text-sm flex items-center justify-center shrink-0">
                          {userInitial}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                          {displayName}
                        </p>
                        {user.email && (
                          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] truncate">
                            {user.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="min-h-[40px] px-3 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-rose-500 inline-flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.legal.deleteSwitchAccount}</span>
                    </button>
                  </div>
                </section>

                {/* What gets removed */}
                <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] divide-y divide-[#E2E4EC] dark:divide-[#2A2738] purple:divide-[#392466]">
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        {t.legal.deleteRemovedTitle}
                      </h3>
                    </div>
                    <ul className="space-y-2">
                      {t.legal.deleteRemovedItems.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#374151] dark:text-[#D1D5DB] purple:text-[#EDE9FE] leading-relaxed"
                        >
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2">
                    <div className="flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE] shrink-0" />
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        {t.legal.deleteRetainedTitle}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                      {t.legal.deleteRetainedBody}
                    </p>
                    <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                      {t.legal.deleteRetainedLocalBody}
                    </p>
                  </div>
                </section>

                {/* Reauthentication step when session is older than 15 minutes */}
                {!isRecentlyAuthenticated && (
                  <section className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 sm:p-5 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                          {t.legal.deleteReauthTitle}
                        </h3>
                        <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
                          {t.legal.deleteReauthDesc}
                        </p>
                      </div>
                    </div>

                    {authError && (
                      <p
                        role="alert"
                        className="text-xs text-rose-600 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2"
                      >
                        {authError}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => void handleGoogleAuth(true)}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      {authLoading
                        ? t.settings.redirecting
                        : t.legal.deleteReauthBtn}
                    </button>
                  </section>
                )}

                {/* Explicit Confirmation Form */}
                <section className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-rose-500/30 p-4 sm:p-5 space-y-4">
                  <label className="min-h-[44px] flex items-start gap-3 cursor-pointer select-none">
                    <span className="relative flex items-center justify-center shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        checked={understood}
                        onChange={(e) => setUnderstood(e.target.checked)}
                        className="sr-only peer"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-rose-500 ${
                          understood
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#9CA3AF] dark:border-[#4B4663] purple:border-[#5B3D9E]'
                        }`}
                      >
                        {understood && (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        )}
                      </span>
                    </span>
                    <span className="text-xs sm:text-sm text-[#111827] dark:text-[#F3F4F6] purple:text-[#F5F3FF] leading-relaxed">
                      {t.legal.deleteConfirmCheckbox}
                    </span>
                  </label>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="delete-account-confirmation-input"
                      className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] purple:text-[#DDD6FE]"
                    >
                      {t.legal.deleteConfirmInputLabel}{' '}
                      <span className="inline-block font-mono-nums font-bold px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/25">
                        {expectedWord}
                      </span>
                    </label>
                    <input
                      id="delete-account-confirmation-input"
                      type="text"
                      value={confirmationInput}
                      onChange={(e) => {
                        setConfirmationInput(e.target.value);
                        if (deleteErrorCode === 'invalid_confirmation') {
                          setDeleteErrorCode(null);
                        }
                      }}
                      placeholder={t.legal.deleteConfirmInputPlaceholder}
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] focus:outline-none focus:border-rose-500 text-sm font-mono-nums text-[#111827] dark:text-white placeholder:text-[#9CA3AF]"
                    />
                  </div>

                  {deleteErrorCode && (
                    <div
                      role="alert"
                      className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3.5 py-3 space-y-1"
                    >
                      <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                        {t.legal.deleteErrorTitle}
                      </p>
                      <p className="text-xs text-rose-600 dark:text-rose-300/90 leading-relaxed">
                        {getFriendlyDeleteError(deleteErrorCode)}
                      </p>
                      <p className="text-xs text-rose-600 dark:text-rose-300/90 leading-relaxed">
                        {t.legal.deleteErrorContactHint}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!canConfirmDeletion}
                    onClick={() => void handleConfirmDelete()}
                    className="w-full min-h-[48px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-[#E2E4EC] dark:disabled:bg-[#2A2738] purple:disabled:bg-[#2D1B54] disabled:text-[#6B7280] dark:disabled:text-[#6B7280] purple:disabled:text-[#8B7AB8] disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-rose-600/20 disabled:shadow-none transition-all"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>
                      {deleting
                        ? t.legal.deleteSubmittingBtn
                        : t.legal.deleteSubmitBtn}
                    </span>
                  </button>
                </section>
              </>
            )}

            {/* Centralized Privacy Contact Card */}
            <LegalContactCard
              contact={contact}
              emailSubject={
                user?.email
                  ? `DroidPort Store — Exclusão de conta (${user.email})`
                  : 'DroidPort Store — Exclusão de conta'
              }
            />

            {/* Quick Links to Legal Documents */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
              <button
                type="button"
                onClick={() => onOpenDocument('terms')}
                className="min-h-[36px] hover:text-[#6366F1] dark:hover:text-[#A5B4FC] purple:hover:text-[#E9D5FF] underline-offset-4 hover:underline transition-colors"
              >
                {t.legal.viewTermsOfUse}
              </button>
              <button
                type="button"
                onClick={() => onOpenDocument('privacy')}
                className="min-h-[36px] hover:text-[#6366F1] dark:hover:text-[#A5B4FC] purple:hover:text-[#E9D5FF] underline-offset-4 hover:underline transition-colors"
              >
                {t.legal.viewPrivacyPolicy}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
