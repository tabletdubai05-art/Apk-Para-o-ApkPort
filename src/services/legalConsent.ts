import type { User } from '@supabase/supabase-js';
import {
  CANONICAL_DELETE_CONFIRMATION,
  isDeletionConfirmationValid,
  PRIVACY_VERSION,
  REAUTH_MAX_AGE_MS,
  TERMS_VERSION,
} from '../config/legal';
import type { AppLanguage } from '../i18n/translations';
import { communitySupabase } from '../lib/communitySupabase';

export const LEGAL_CONSENT_STORAGE_KEY = 'droidport_legal_consent_v1';
const RECENT_REAUTH_SESSION_KEY = 'droidport_recent_reauth_at_v1';

export type LegalConsentOrigin = 'first_use' | 'reconsent' | 'post_login_sync';

export interface LocalLegalConsentRecord {
  termsVersion: string;
  privacyVersion: string;
  termsAccepted: boolean;
  termsAcceptedAt: string;
  privacyAcknowledged: boolean;
  privacyAcknowledgedAt: string;
  acceptedAt: string;
  appVersion: string;
  /** ID do usuário autenticado quando aceito logado; `null` para visitantes (nunca inventado). */
  userId: string | null;
  /** IDs de usuários já confirmadamente sincronizados para este par exato de versões. */
  syncedUserIds?: string[];
}

export interface RemoteLegalConsentRow {
  id: string;
  user_id: string | null;
  termos_versao: string;
  privacidade_versao: string;
  termos_aceitos: boolean;
  termos_aceitos_em: string;
  privacidade_ciente: boolean;
  privacidade_ciente_em: string;
  app_versao: string | null;
  origem: string | null;
  aceito_em: string;
}

export interface SyncLegalConsentResult {
  synced: boolean;
  alreadyRecorded?: boolean;
  schemaMissing?: boolean;
  errorMessage?: string;
}

export type AccountDeletionErrorCode =
  | 'unauthenticated'
  | 'invalid_confirmation'
  | 'not_deployed'
  | 'network'
  | 'server_error';

export interface AccountDeletionResult {
  deleted: boolean;
  deletedAt?: string;
  summary?: Record<string, number>;
  errorCode?: AccountDeletionErrorCode;
  errorMessage?: string;
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && parsed > 0;
}

function sanitizeVersion(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 40);
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeOptionalUserId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 128);
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Permite prosseguir apenas quando ambas as caixas independentes estiverem marcadas.
 */
export function canSubmitLegalConsent(
  termsChecked: boolean,
  privacyChecked: boolean
): boolean {
  return termsChecked === true && privacyChecked === true;
}

/**
 * Verifica se um registro de aceite cobre exatamente as versões atuais exigidas
 * com ambas as confirmações independentes válidas.
 */
export function isLegalConsentCurrent(
  record: LocalLegalConsentRecord | null,
  requiredTermsVersion = TERMS_VERSION,
  requiredPrivacyVersion = PRIVACY_VERSION
): boolean {
  if (!record) return false;
  if (record.termsAccepted !== true || record.privacyAcknowledged !== true) {
    return false;
  }
  if (
    record.termsVersion !== requiredTermsVersion ||
    record.privacyVersion !== requiredPrivacyVersion
  ) {
    return false;
  }
  return (
    isValidIsoTimestamp(record.termsAcceptedAt) &&
    isValidIsoTimestamp(record.privacyAcknowledgedAt) &&
    isValidIsoTimestamp(record.acceptedAt)
  );
}

/**
 * Indica se já existe um aceite válido de versão anterior (cenário de atualização relevante).
 */
export function hasAcceptedPriorLegalVersion(
  record: LocalLegalConsentRecord | null,
  requiredTermsVersion = TERMS_VERSION,
  requiredPrivacyVersion = PRIVACY_VERSION
): boolean {
  if (!record) return false;
  if (record.termsAccepted !== true || record.privacyAcknowledged !== true) {
    return false;
  }
  if (
    !sanitizeVersion(record.termsVersion) ||
    !sanitizeVersion(record.privacyVersion)
  ) {
    return false;
  }
  return (
    record.termsVersion !== requiredTermsVersion ||
    record.privacyVersion !== requiredPrivacyVersion
  );
}

export function parseLocalLegalConsent(
  raw: string | null
): LocalLegalConsentRecord | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const rec = parsed as Record<string, unknown>;

    const termsVersion = sanitizeVersion(rec.termsVersion);
    const privacyVersion = sanitizeVersion(rec.privacyVersion);
    const appVersion = sanitizeVersion(rec.appVersion) ?? 'unknown';

    if (!termsVersion || !privacyVersion) return null;
    if (rec.termsAccepted !== true || rec.privacyAcknowledged !== true) {
      return null;
    }
    if (
      !isValidIsoTimestamp(rec.termsAcceptedAt) ||
      !isValidIsoTimestamp(rec.privacyAcknowledgedAt) ||
      !isValidIsoTimestamp(rec.acceptedAt)
    ) {
      return null;
    }

    const syncedUserIds = Array.isArray(rec.syncedUserIds)
      ? Array.from(
          new Set(
            rec.syncedUserIds
              .map((entry) => sanitizeOptionalUserId(entry))
              .filter((entry): entry is string => entry !== null)
          )
        )
      : [];

    return {
      termsVersion,
      privacyVersion,
      termsAccepted: true,
      termsAcceptedAt: rec.termsAcceptedAt,
      privacyAcknowledged: true,
      privacyAcknowledgedAt: rec.privacyAcknowledgedAt,
      acceptedAt: rec.acceptedAt,
      appVersion,
      userId: sanitizeOptionalUserId(rec.userId),
      syncedUserIds,
    };
  } catch {
    return null;
  }
}

export function buildLocalLegalConsentRecord(params: {
  termsAccepted: boolean;
  privacyAcknowledged: boolean;
  termsAcceptedAt?: string | null;
  privacyAcknowledgedAt?: string | null;
  appVersion: string;
  userId?: string | null;
  nowIso?: string;
  termsVersion?: string;
  privacyVersion?: string;
}): LocalLegalConsentRecord {
  if (!canSubmitLegalConsent(params.termsAccepted, params.privacyAcknowledged)) {
    throw new Error(
      'É necessário aceitar os Termos de Uso e confirmar ciência da Política de Privacidade.'
    );
  }

  const nowIso = isValidIsoTimestamp(params.nowIso)
    ? params.nowIso
    : new Date().toISOString();
  const termsAcceptedAt = isValidIsoTimestamp(params.termsAcceptedAt)
    ? params.termsAcceptedAt
    : nowIso;
  const privacyAcknowledgedAt = isValidIsoTimestamp(params.privacyAcknowledgedAt)
    ? params.privacyAcknowledgedAt
    : nowIso;
  const cleanUserId = sanitizeOptionalUserId(params.userId);

  return {
    termsVersion: sanitizeVersion(params.termsVersion) ?? TERMS_VERSION,
    privacyVersion: sanitizeVersion(params.privacyVersion) ?? PRIVACY_VERSION,
    termsAccepted: true,
    termsAcceptedAt,
    privacyAcknowledged: true,
    privacyAcknowledgedAt,
    acceptedAt: nowIso,
    appVersion: sanitizeVersion(params.appVersion) ?? 'unknown',
    userId: cleanUserId,
    syncedUserIds: [],
  };
}

export function loadLocalLegalConsent(): LocalLegalConsentRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseLocalLegalConsent(
      window.localStorage.getItem(LEGAL_CONSENT_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function saveLocalLegalConsent(record: LocalLegalConsentRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LEGAL_CONSENT_STORAGE_KEY,
      JSON.stringify(record)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function markConsentSyncedForUser(
  record: LocalLegalConsentRecord,
  userId: string
): LocalLegalConsentRecord {
  const cleanId = sanitizeOptionalUserId(userId);
  if (!cleanId) return record;
  const existing = Array.isArray(record.syncedUserIds)
    ? record.syncedUserIds
    : [];
  if (existing.includes(cleanId)) return record;
  return {
    ...record,
    syncedUserIds: [...existing, cleanId],
  };
}

export function isMissingLegalConsentTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as Record<string, unknown>;
  const code = typeof rec.code === 'string' ? rec.code : '';
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('usuario_aceites_legais') &&
      (msg.includes('does not exist') || msg.includes('schema cache')))
  );
}

export async function fetchLatestRemoteLegalConsent(
  userId: string
): Promise<RemoteLegalConsentRow | null> {
  const cleanUserId = sanitizeOptionalUserId(userId);
  if (!cleanUserId) return null;

  const { data, error } = await communitySupabase
    .from('usuario_aceites_legais')
    .select(
      'id, user_id, termos_versao, privacidade_versao, termos_aceitos, termos_aceitos_em, privacidade_ciente, privacidade_ciente_em, app_versao, origem, aceito_em'
    )
    .eq('user_id', cleanUserId)
    .order('aceito_em', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isMissingLegalConsentTableError(error)) {
      return null;
    }
    throw error;
  }

  return (data as RemoteLegalConsentRow | null) ?? null;
}

export function remoteConsentToLocalRecord(
  row: RemoteLegalConsentRow
): LocalLegalConsentRecord | null {
  if (row.termos_aceitos !== true || row.privacidade_ciente !== true) {
    return null;
  }
  const cleanUserId = sanitizeOptionalUserId(row.user_id);
  if (
    !isValidIsoTimestamp(row.aceito_em) ||
    !sanitizeVersion(row.termos_versao) ||
    !sanitizeVersion(row.privacidade_versao)
  ) {
    return null;
  }
  return {
    termsVersion: row.termos_versao.trim(),
    privacyVersion: row.privacidade_versao.trim(),
    termsAccepted: true,
    termsAcceptedAt: isValidIsoTimestamp(row.termos_aceitos_em)
      ? row.termos_aceitos_em
      : row.aceito_em,
    privacyAcknowledged: true,
    privacyAcknowledgedAt: isValidIsoTimestamp(row.privacidade_ciente_em)
      ? row.privacidade_ciente_em
      : row.aceito_em,
    acceptedAt: row.aceito_em,
    appVersion: sanitizeVersion(row.app_versao) ?? 'unknown',
    userId: cleanUserId,
    syncedUserIds: cleanUserId ? [cleanUserId] : [],
  };
}

/**
 * Grava o aceite legal na tabela append-only `public.usuario_aceites_legais`
 * do Supabase secundário. Nunca sobrescreve versões anteriores e nunca inventa `user_id`.
 */
export async function syncLegalConsentToCloud(params: {
  userId: string;
  record: LocalLegalConsentRecord;
  origem: LegalConsentOrigin;
}): Promise<SyncLegalConsentResult> {
  const cleanUserId = sanitizeOptionalUserId(params.userId);
  if (!cleanUserId) {
    return { synced: false };
  }

  if (
    !params.record.termsAccepted ||
    !params.record.privacyAcknowledged ||
    !sanitizeVersion(params.record.termsVersion) ||
    !sanitizeVersion(params.record.privacyVersion)
  ) {
    return { synced: false };
  }

  if (params.record.syncedUserIds?.includes(cleanUserId)) {
    return { synced: true, alreadyRecorded: true };
  }

  try {
    const existing = await fetchLatestRemoteLegalConsent(cleanUserId);
    if (
      existing &&
      existing.termos_aceitos === true &&
      existing.privacidade_ciente === true &&
      existing.termos_versao === params.record.termsVersion &&
      existing.privacidade_versao === params.record.privacyVersion
    ) {
      return { synced: true, alreadyRecorded: true };
    }

    const { error } = await communitySupabase
      .from('usuario_aceites_legais')
      .insert({
        user_id: cleanUserId,
        termos_versao: params.record.termsVersion,
        privacidade_versao: params.record.privacyVersion,
        termos_aceitos: true,
        termos_aceitos_em: params.record.termsAcceptedAt,
        privacidade_ciente: true,
        privacidade_ciente_em: params.record.privacyAcknowledgedAt,
        app_versao: sanitizeVersion(params.record.appVersion),
        origem: params.origem,
      });

    if (error) {
      if (isMissingLegalConsentTableError(error)) {
        return { synced: false, schemaMissing: true };
      }
      // Conflito no índice único parcial indica que o mesmo par de versões já foi gravado
      if (error.code === '23505') {
        return { synced: true, alreadyRecorded: true };
      }
      return { synced: false, errorMessage: error.message };
    }

    return { synced: true };
  } catch (err) {
    if (isMissingLegalConsentTableError(err)) {
      return { synced: false, schemaMissing: true };
    }
    return {
      synced: false,
      errorMessage: err instanceof Error ? err.message : undefined,
    };
  }
}

export function recordRecentReauth(nowMs = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(RECENT_REAUTH_SESSION_KEY, String(nowMs));
  } catch {
    // Ignore sessionStorage errors
  }
}

export function getRecentReauthAt(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RECENT_REAUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function clearRecentReauth(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RECENT_REAUTH_SESSION_KEY);
  } catch {
    // Ignore sessionStorage errors
  }
}

export function isSessionRecentlyAuthenticated(
  user: Pick<User, 'last_sign_in_at'> | null,
  recentReauthAtMs: number | null = getRecentReauthAt(),
  nowMs = Date.now(),
  maxAgeMs = REAUTH_MAX_AGE_MS
): boolean {
  if (!user) return false;
  if (
    typeof recentReauthAtMs === 'number' &&
    Number.isFinite(recentReauthAtMs) &&
    recentReauthAtMs <= nowMs + 60_000 &&
    nowMs - recentReauthAtMs <= maxAgeMs
  ) {
    return true;
  }
  if (user.last_sign_in_at) {
    const signedInAt = Date.parse(user.last_sign_in_at);
    if (
      Number.isFinite(signedInAt) &&
      signedInAt <= nowMs + 60_000 &&
      nowMs - signedInAt <= maxAgeMs
    ) {
      return true;
    }
  }
  return false;
}

async function extractFunctionErrorDetail(
  err: unknown
): Promise<{ status: number | null; message: string }> {
  if (!err || typeof err !== 'object') {
    return { status: null, message: '' };
  }
  const rec = err as Record<string, unknown>;
  const baseMessage = typeof rec.message === 'string' ? rec.message : '';
  const context = rec.context;

  if (context && typeof context === 'object') {
    const ctx = context as Record<string, unknown>;
    const status = typeof ctx.status === 'number' ? ctx.status : null;
    if (typeof ctx.clone === 'function') {
      try {
        const cloned = (ctx.clone as () => Response)();
        const payload = (await cloned.json()) as Record<string, unknown> | null;
        if (payload && typeof payload.error === 'string' && payload.error.trim()) {
          return { status, message: payload.error.trim().slice(0, 280) };
        }
      } catch {
        // Response body não é JSON
      }
    }
    return { status, message: baseMessage };
  }

  return { status: null, message: baseMessage };
}

/**
 * Solicita a exclusão real e permanente da conta autenticada via Edge Function
 * `delete-user-account` no Supabase secundário.
 * NUNCA simula sucesso: só retorna `deleted: true` quando o servidor confirmar explicitamente.
 */
export async function requestRealAccountDeletion(
  confirmationInput: string,
  language: AppLanguage
): Promise<AccountDeletionResult> {
  if (!isDeletionConfirmationValid(confirmationInput, language)) {
    return {
      deleted: false,
      errorCode: 'invalid_confirmation',
    };
  }

  const { data: sessionData, error: sessionError } =
    await communitySupabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;

  if (sessionError || !accessToken) {
    return {
      deleted: false,
      errorCode: 'unauthenticated',
    };
  }

  try {
    const { data, error } = await communitySupabase.functions.invoke(
      'delete-user-account',
      {
        body: {
          confirmation: CANONICAL_DELETE_CONFIRMATION,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (error) {
      const { status, message } = await extractFunctionErrorDetail(error);
      const lower = message.toLowerCase();
      const errName =
        typeof (error as { name?: unknown }).name === 'string'
          ? (error as { name: string }).name
          : '';

      if (status === 401) {
        return { deleted: false, errorCode: 'unauthenticated', errorMessage: message };
      }
      if (status === 400) {
        return {
          deleted: false,
          errorCode: 'invalid_confirmation',
          errorMessage: message,
        };
      }
      if (
        status === 404 ||
        lower.includes('not found') ||
        lower.includes('requested function was not found')
      ) {
        return { deleted: false, errorCode: 'not_deployed', errorMessage: message };
      }
      if (
        errName === 'FunctionsFetchError' ||
        lower.includes('failed to fetch') ||
        lower.includes('failed to send a request') ||
        lower.includes('network')
      ) {
        return { deleted: false, errorCode: 'network', errorMessage: message };
      }
      return { deleted: false, errorCode: 'server_error', errorMessage: message };
    }

    if (
      data &&
      typeof data === 'object' &&
      (data as Record<string, unknown>).deleted === true &&
      typeof (data as Record<string, unknown>).deletedAt === 'string'
    ) {
      const payload = data as {
        deleted: true;
        deletedAt: string;
        summary?: Record<string, number>;
      };
      return {
        deleted: true,
        deletedAt: payload.deletedAt,
        summary:
          payload.summary && typeof payload.summary === 'object'
            ? payload.summary
            : undefined,
      };
    }

    return {
      deleted: false,
      errorCode: 'server_error',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    return {
      deleted: false,
      errorCode: message.toLowerCase().includes('fetch') ? 'network' : 'server_error',
      errorMessage: message || undefined,
    };
  }
}
