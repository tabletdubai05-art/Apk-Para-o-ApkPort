import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import type { NativeAdFeed } from '@capacitor-community/admob';
import { createClient, type User } from '@supabase/supabase-js';
import {
  ArrowDownUp,
  ArrowLeft,
  Check,
  ChevronDown,
  Gamepad2,
  Heart,
  History,
  Home,
  Layers,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import {
  detectAppLinkType,
  GridAppCard,
  ListAppCard,
  openAppLinkExternally,
} from './components/AppCard';
import { AccountDeletionView } from './components/AccountDeletionView';
import { AppDetailsView } from './components/AppDetailsView';
import {
  GridCollectionCard,
  ListCollectionCard,
} from './components/CollectionCard';
import {
  FeaturedCard,
  GridGameCard,
  ListGameCard,
} from './components/GameCard';
import { GameDetailsView } from './components/GameDetailsView';
import { HistoryView } from './components/HistoryView';
import { LegalConsentGate } from './components/LegalConsentGate';
import { LegalDocumentView } from './components/LegalDocumentView';
import { NativeAdCard } from './components/NativeAdCard';
import { SaveToCollectionModal } from './components/SaveToCollectionModal';
import { SettingsView } from './components/SettingsView';
import { UpdateModal, type AppUpdateInfo } from './components/UpdateModal';
import { UserCollectionsSection } from './components/UserCollectionsSection';
import type { LegalViewType } from './config/legal';
import { usePreferences } from './context/PreferencesContext';
import {
  createManagedNativeAdFeed,
  destroyManagedNativeAdFeed,
  NATIVE_ADS_ENABLED,
  shouldRenderNativeAdAfterIndex,
} from './services/admobNative';
import {
  communitySupabase,
  handleOAuthCallbackUrl,
  isNativeApp,
  NATIVE_OAUTH_REDIRECT_URL,
  PENDING_ACCOUNT_DELETE_KEY,
  PENDING_REPORT_GAME_KEY,
} from './lib/communitySupabase';
import {
  buildLocalLegalConsentRecord,
  clearRecentReauth,
  fetchLatestRemoteLegalConsent,
  getRecentReauthAt,
  hasAcceptedPriorLegalVersion,
  isLegalConsentCurrent,
  loadLocalLegalConsent,
  markConsentSyncedForUser,
  recordRecentReauth,
  remoteConsentToLocalRecord,
  saveLocalLegalConsent,
  syncLegalConsentToCloud,
  type LocalLegalConsentRecord,
} from './services/legalConsent';
import {
  openP2PIntent,
  restartCleanDownload,
} from './services/downloadEngine';
import {
  addGameToUserCollection,
  buildResolvedUserCollections,
  createUserCollection,
  deleteUserCollection,
  fetchUserCollectionsData,
  MissingCollectionsSchemaError,
  PENDING_COLLECTIONS_TAB_KEY,
  removeGameFromUserCollection,
  renameUserCollection,
  updateUserCollectionCover,
} from './services/userCollections';
import {
  clearCloudHistory,
  clearLocalViewHistory,
  deleteCloudDownloadHistoryItem,
  deleteCloudViewHistoryItem,
  fetchDownloadHistoryPage,
  fetchViewHistoryPage,
  HISTORY_PAGE_SIZE,
  loadLocalViewHistory,
  mergeDownloadHistoryEntries,
  MissingHistorySchemaError,
  saveLocalViewHistory,
  sortAndDedupeViewHistory,
  upsertCloudDownloadHistory,
  upsertCloudViewHistory,
  upsertLocalViewHistory,
} from './services/userHistory';
import type {
  AppItem,
  CategoriaColecao,
  CategoriaJogoVinculo,
  DownloadHistoryEntry,
  DownloadMethod,
  DownloadTask,
  Jogo,
  JogoArquivo,
  SortOption,
  TabId,
  UsuarioColecao,
  UsuarioColecaoJogo,
  ViewHistoryEntry,
  ViewMode,
} from './types/game';
import {
  clearAllDownloadCache,
  deleteDownloadTask,
  loadAllDownloadTasks,
  saveDownloadTask,
} from './utils/downloadDb';
import {
  buildDownloadTaskId,
  buildP2PDownloadTaskId,
  extractFileNameFromUrl,
  parseCategories,
  parseSizeToBytes,
  sanitizeFolderName,
} from './utils/formatters';
import {
  getRealInstalledAppVersion,
  isGameCompatibleWithInstalledVersion,
  isRemoteVersionGreater,
} from './utils/versioning';
import { APP_VERSION } from './version';

export { APP_VERSION };
export const VERSAO_APP = APP_VERSION;

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed.toLowerCase().startsWith('http')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeDiscordUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let trimmed = value.trim();
  if (!trimmed) return null;
  if (/^(?:www\.)?discord\.(?:gg|com)\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

function extractDiscordUrlFromRow(row: unknown): string | null {
  if (!row || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  const preferredKeys = [
    'link',
    'url',
    'discord',
    'link_discord',
    'discord_url',
    'convite',
    'invite',
  ];
  for (const key of preferredKeys) {
    const normalized = normalizeDiscordUrl(record[key]);
    if (normalized) {
      return normalized;
    }
  }
  for (const value of Object.values(record)) {
    const normalized = normalizeDiscordUrl(value);
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

const SUPABASE_URL = 'https://mfwzkzywxvbbonsshjgh.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1md3prenl3eHZiYm9uc3NoamdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1MjIyMTgsImV4cCI6MjExMDA5ODIxOH0.GC7FJFhSVjKaKJsackBMjLXIf4eLUnY8H2J3kDBbi6M';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const FAVORITES_STORAGE_KEY = 'droidport_favorites_v1';
const VIEW_MODE_STORAGE_KEY = 'droidport_view_mode_v1';
const INSTALLED_VERSION_STORAGE_KEY = 'droidport_installed_version_v1';

export default function App() {
  const { t, autoCheckUpdates, resolvedTheme } = usePreferences();

  const sortLabels: Record<SortOption, string> = {
    recentes: t.catalog.sortRecent,
    nome: t.catalog.sortName,
    tamanho: t.catalog.sortSize,
  };

  const [installedAppVersion, setInstalledAppVersion] =
    useState<string>(APP_VERSION);
  const [rawJogos, setRawJogos] = useState<Jogo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const jogos = useMemo(
    () =>
      rawJogos.filter((jogo) =>
        isGameCompatibleWithInstalledVersion(
          installedAppVersion,
          jogo.versao_minima
        )
      ),
    [rawJogos, installedAppVersion]
  );

  const [categorias, setCategorias] = useState<CategoriaColecao[]>([]);
  const [categoriaVinculos, setCategoriaVinculos] = useState<
    CategoriaJogoVinculo[]
  >([]);
  const [categoriasLoading, setCategoriasLoading] = useState<boolean>(true);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(
    null
  );
  const [collectionSearchQuery, setCollectionSearchQuery] = useState<string>('');

  const [apps, setApps] = useState<AppItem[]>([]);
  const [appsLoading, setAppsLoading] = useState<boolean>(true);
  const [appsSearchQuery, setAppsSearchQuery] = useState<string>('');
  const [selectedAppCategory, setSelectedAppCategory] =
    useState<string>('Todas');
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [selectedGame, setSelectedGame] = useState<Jogo | null>(null);
  const [nativeAdFeed, setNativeAdFeed] = useState<NativeAdFeed | null>(null);

  // Aceite legal obrigatório (Termos de Uso e Política de Privacidade) e telas jurídicas
  const [legalConsent, setLegalConsent] =
    useState<LocalLegalConsentRecord | null>(() => loadLocalLegalConsent());
  const [activeLegalView, setActiveLegalView] = useState<LegalViewType | null>(
    null
  );
  const [legalReturnView, setLegalReturnView] = useState<LegalViewType | null>(
    null
  );
  const [recentReauthAt, setRecentReauthAt] = useState<number | null>(() =>
    getRecentReauthAt()
  );
  const pendingConsentOriginRef = useRef<'first_use' | 'reconsent' | null>(null);
  const hasAcceptedCurrentLegal = useMemo(
    () => isLegalConsentCurrent(legalConsent),
    [legalConsent]
  );
  const isLegalReconsent = useMemo(
    () => hasAcceptedPriorLegalVersion(legalConsent),
    [legalConsent]
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [sortOption, setSortOption] = useState<SortOption>('recentes');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return saved === 'grade' ? 'grade' : 'lista';
    } catch {
      return 'lista';
    }
  });

  const [openDropdown, setOpenDropdown] = useState<'categoria' | 'ordenar' | null>(
    null
  );
  const filterBarRef = useRef<HTMLDivElement>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  });

  const [downloads, setDownloads] = useState<Record<string, DownloadTask>>({});

  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(
    null
  );
  const [discordUrl, setDiscordUrl] = useState<string | null>(null);
  const [discordLoadError, setDiscordLoadError] = useState(false);
  const [communityUser, setCommunityUser] = useState<User | null>(null);
  const [communityLoggedIn, setCommunityLoggedIn] = useState(false);
  const [autoOpenReportGameId, setAutoOpenReportGameId] = useState<string | null>(
    null
  );

  // Minhas Coleções (Coleções Personalizadas do usuário autenticado)
  const [userCollections, setUserCollections] = useState<UsuarioColecao[]>([]);
  const [userCollectionItems, setUserCollectionItems] = useState<
    UsuarioColecaoJogo[]
  >([]);
  const [loadingUserCollections, setLoadingUserCollections] = useState(false);
  const [userCollectionsError, setUserCollectionsError] = useState<
    string | null
  >(null);
  const [userCollectionsSchemaMissing, setUserCollectionsSchemaMissing] =
    useState(false);
  const [selectedUserCollectionId, setSelectedUserCollectionId] = useState<
    string | null
  >(null);
  const [showSaveToCollectionModal, setShowSaveToCollectionModal] =
    useState(false);

  // Histórico pessoal (Visualizações + Downloads por usuário)
  const [viewHistory, setViewHistory] = useState<ViewHistoryEntry[]>(() =>
    loadLocalViewHistory(null)
  );
  const [cloudDownloadHistory, setCloudDownloadHistory] = useState<
    DownloadHistoryEntry[]
  >([]);
  const [loadingHistoryViews, setLoadingHistoryViews] = useState(false);
  const [loadingHistoryDownloads, setLoadingHistoryDownloads] = useState(false);
  const [loadingMoreViews, setLoadingMoreViews] = useState(false);
  const [loadingMoreDownloads, setLoadingMoreDownloads] = useState(false);
  const [hasMoreHistoryViews, setHasMoreHistoryViews] = useState(false);
  const [hasMoreHistoryDownloads, setHasMoreHistoryDownloads] = useState(false);
  const [historySyncError, setHistorySyncError] = useState<string | null>(null);
  const historySchemaMissingRef = useRef(false);
  const historyLoadedForUserRef = useRef<string | null>(null);
  const lastRecordedViewRef = useRef<{ key: string; at: number } | null>(null);
  const cloudViewsOffsetRef = useRef(0);
  const cloudDownloadsOffsetRef = useRef(0);
  const pendingViewSyncRef = useRef<Map<string, Omit<ViewHistoryEntry, 'id'>>>(
    new Map()
  );
  const pendingDownloadSyncRef = useRef<Map<string, DownloadTask>>(new Map());

  // Lê a versão real instalada no aparelho (PackageInfo.versionName no Android / APP_VERSION na web)
  useEffect(() => {
    let active = true;
    void getRealInstalledAppVersion().then((realVer) => {
      if (active) {
        setInstalledAppVersion(realVer);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      selectedGame &&
      !isGameCompatibleWithInstalledVersion(
        installedAppVersion,
        selectedGame.versao_minima
      )
    ) {
      setSelectedGame(null);
    }
  }, [installedAppVersion, selectedGame]);

  // Track second Supabase auth state & Capacitor deep-link callback (droidport://login-callback)
  useEffect(() => {
    let active = true;
    let urlListenerHandle: { remove: () => Promise<void> } | null = null;

    const processNativeCallback = async (url: string) => {
      if (!url.startsWith(NATIVE_OAUTH_REDIRECT_URL)) return;
      try {
        await handleOAuthCallbackUrl(url);
      } catch {
        // Ignore malformed/expired callback URL
      } finally {
        try {
          await Browser.close();
        } catch {
          // Ignore if browser tab is already closed
        }
      }
    };

    if (isNativeApp()) {
      CapacitorApp.getLaunchUrl()
        .then((launch) => {
          if (active && launch?.url) {
            void processNativeCallback(launch.url);
          }
        })
        .catch(() => {
          // Ignore
        });

      CapacitorApp.addListener('appUrlOpen', (event) => {
        if (!active || !event?.url) return;
        void processNativeCallback(event.url);
      })
        .then((handle) => {
          if (!active) {
            void handle.remove();
          } else {
            urlListenerHandle = handle;
          }
        })
        .catch(() => {
          // Ignore
        });
    } else if (typeof window !== 'undefined') {
      const hasOAuthParams =
        window.location.search.includes('code=') ||
        window.location.hash.includes('access_token=') ||
        window.location.hash.includes('error=');

      if (hasOAuthParams) {
        communitySupabase.auth.getSession().finally(() => {
          if (!active) return;
          window.history.replaceState(
            {},
            document.title,
            window.location.origin + window.location.pathname
          );
        });
      }
    }

    communitySupabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setCommunityUser(sessionUser);
      setCommunityLoggedIn(Boolean(sessionUser));
    });

    const { data: authListener } = communitySupabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        const sessionUser = session?.user ?? null;
        setCommunityUser(sessionUser);
        setCommunityLoggedIn(Boolean(sessionUser));
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      if (urlListenerHandle) {
        void urlListenerHandle.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (!communityLoggedIn) return;
    try {
      if (localStorage.getItem(PENDING_ACCOUNT_DELETE_KEY) === '1') {
        localStorage.removeItem(PENDING_ACCOUNT_DELETE_KEY);
        const nowMs = Date.now();
        recordRecentReauth(nowMs);
        setRecentReauthAt(nowMs);
        setSelectedGame(null);
        setSelectedApp(null);
        setActiveTab('configuracoes');
        setLegalReturnView(null);
        setActiveLegalView('delete-account');
        return;
      }
      if (localStorage.getItem(PENDING_COLLECTIONS_TAB_KEY) === '1') {
        localStorage.removeItem(PENDING_COLLECTIONS_TAB_KEY);
        setActiveTab('favoritos');
      }
    } catch {
      // Ignore storage errors
    }
  }, [communityLoggedIn, communityUser?.last_sign_in_at]);

  // Sincroniza aceite legal no Supabase secundário quando há usuário autenticado
  useEffect(() => {
    const userId = communityUser?.id;
    if (!userId) return;
    let active = true;

    if (hasAcceptedCurrentLegal && legalConsent) {
      if (legalConsent.syncedUserIds?.includes(userId)) {
        pendingConsentOriginRef.current = null;
        return;
      }
      const origem =
        pendingConsentOriginRef.current ??
        (legalConsent.userId === userId ? 'first_use' : 'post_login_sync');
      void syncLegalConsentToCloud({
        userId,
        record: legalConsent,
        origem,
      }).then((res) => {
        if (!active || !res.synced) return;
        pendingConsentOriginRef.current = null;
        setLegalConsent((prev) => {
          if (!prev || !isLegalConsentCurrent(prev)) return prev;
          if (prev.syncedUserIds?.includes(userId)) return prev;
          const updated = markConsentSyncedForUser(prev, userId);
          saveLocalLegalConsent(updated);
          return updated;
        });
      });
      return () => {
        active = false;
      };
    }

    // Se o usuário já aceitou exatamente as versões atuais em outro dispositivo com esta conta, restaura localmente
    void fetchLatestRemoteLegalConsent(userId)
      .then((row) => {
        if (!active || !row) return;
        const localFromRemote = remoteConsentToLocalRecord(row);
        if (localFromRemote && isLegalConsentCurrent(localFromRemote)) {
          saveLocalLegalConsent(localFromRemote);
          setLegalConsent(localFromRemote);
        }
      })
      .catch(() => {
        // Ignora erro transitório/offline: mantém a tela de aceite até confirmação
      });

    return () => {
      active = false;
    };
  }, [communityUser?.id, hasAcceptedCurrentLegal, legalConsent]);

  const handleAcceptLegalConsent = useCallback(
    ({
      termsAcceptedAt,
      privacyAcknowledgedAt,
    }: {
      termsAcceptedAt: string;
      privacyAcknowledgedAt: string;
    }) => {
      const userId = communityUser?.id ?? null;
      pendingConsentOriginRef.current = isLegalReconsent
        ? 'reconsent'
        : 'first_use';
      const record = buildLocalLegalConsentRecord({
        termsAccepted: true,
        privacyAcknowledged: true,
        termsAcceptedAt,
        privacyAcknowledgedAt,
        appVersion: installedAppVersion,
        userId,
      });

      saveLocalLegalConsent(record);
      setLegalConsent(record);
    },
    [communityUser?.id, installedAppVersion, isLegalReconsent]
  );

  const handleAccountDeletedCleanup = useCallback(
    async (deletedUserId: string) => {
      pendingViewSyncRef.current.clear();
      pendingDownloadSyncRef.current.clear();
      historyLoadedForUserRef.current = null;
      cloudViewsOffsetRef.current = 0;
      cloudDownloadsOffsetRef.current = 0;

      clearLocalViewHistory(deletedUserId);
      clearRecentReauth();
      setRecentReauthAt(null);

      try {
        localStorage.removeItem(PENDING_ACCOUNT_DELETE_KEY);
        localStorage.removeItem(PENDING_REPORT_GAME_KEY);
        localStorage.removeItem(PENDING_COLLECTIONS_TAB_KEY);
      } catch {
        // Ignore storage errors
      }

      await clearAllDownloadCache();
      setDownloads({});
      setCloudDownloadHistory([]);
      setViewHistory(loadLocalViewHistory(null));
      setHasMoreHistoryViews(false);
      setHasMoreHistoryDownloads(false);
      setHistorySyncError(null);
      setUserCollections([]);
      setUserCollectionItems([]);
      setSelectedUserCollectionId(null);
      setUserCollectionsError(null);

      try {
        await communitySupabase.auth.signOut({ scope: 'local' });
      } catch {
        // A conta já foi removida no servidor; ignora erro ao encerrar sessão local
      }

      setCommunityUser(null);
      setCommunityLoggedIn(false);
    },
    []
  );

  useEffect(() => {
    if (!communityLoggedIn || jogos.length === 0) return;

    try {
      const pendingGameId = localStorage.getItem(PENDING_REPORT_GAME_KEY);
      if (!pendingGameId) return;

      const matched = jogos.find((j) => String(j.id) === pendingGameId);
      localStorage.removeItem(PENDING_REPORT_GAME_KEY);

      if (matched) {
        setSelectedGame(matched);
        setAutoOpenReportGameId(String(matched.id));
      }
    } catch {
      // Ignore storage errors
    }
  }, [communityLoggedIn, jogos]);

  const updateCheckInFlightRef = useRef<
    Promise<'up-to-date' | 'update-available' | 'error'> | null
  >(null);

  const checkForUpdatesNow = useCallback(
    async (
      showPromptIfAvailable = true
    ): Promise<'up-to-date' | 'update-available' | 'error'> => {
      if (updateCheckInFlightRef.current) {
        return updateCheckInFlightRef.current;
      }

      const runCheck = async (): Promise<
        'up-to-date' | 'update-available' | 'error'
      > => {
        try {
          const currentInstalledVersion = await getRealInstalledAppVersion();

          const { data, error: configError } = await supabase
            .from('config')
            .select('*')
            .limit(1);

          if (configError) return 'error';
          if (!data || data.length === 0) return 'up-to-date';

          const row = data[0] as {
            id?: string | number | null;
            versao_atual?: string | number | null;
            link_apk?: string | null;
            discord?: string | null;
            link_discord?: string | null;
            discord_url?: string | null;
          };

          const configDiscord =
            (isValidHttpUrl(row.discord) && row.discord.trim()) ||
            (isValidHttpUrl(row.link_discord) && row.link_discord.trim()) ||
            (isValidHttpUrl(row.discord_url) && row.discord_url.trim()) ||
            null;
          if (configDiscord) {
            setDiscordUrl((prev) => prev || configDiscord);
          }

          const configLinkApk = isValidHttpUrl(row.link_apk)
            ? row.link_apk.trim()
            : null;

          const rawRemoteVersion = row.versao_atual;
          const versaoAtual =
            typeof rawRemoteVersion === 'string'
              ? rawRemoteVersion.trim()
              : rawRemoteVersion !== null && rawRemoteVersion !== undefined
              ? String(rawRemoteVersion).trim()
              : '';

          const ensurePendingAcceptanceRow = async (
            targetVersion: string,
            apkUrl: string | null
          ) => {
            const cleanTarget = targetVersion.trim();
            if (!cleanTarget) return;

            try {
              const { data: existing, error: existingErr } = await supabase
                .from('aceitar')
                .select('id, versao')
                .eq('versao', cleanTarget)
                .limit(1);

              if (existingErr) {
                console.warn(
                  '[DroidPort Update] Erro ao consultar tabela aceitar:',
                  existingErr.message
                );
                return;
              }

              if (!existing || existing.length === 0) {
                const { error: insertErr } = await supabase
                  .from('aceitar')
                  .insert({
                    versao: cleanTarget,
                    link_apk: apkUrl,
                    aceito: false,
                  });

                if (insertErr && insertErr.code !== '23505') {
                  console.warn(
                    '[DroidPort Update] Não foi possível criar solicitação na tabela aceitar:',
                    insertErr.message
                  );
                }
              }
            } catch {
              // Tabela `aceitar` ainda não criada ou protegida por RLS/GRANT
            }
          };

          // Se a versão instalada for MAIOR que a versão salva no Supabase,
          // sincroniza a tabela `config` e garante a solicitação pendente na tabela `aceitar`.
          if (
            !versaoAtual ||
            isRemoteVersionGreater(currentInstalledVersion, versaoAtual)
          ) {
            try {
              const updateBuilder = supabase
                .from('config')
                .update({ versao_atual: currentInstalledVersion });

              let updateRes;
              if (row.id !== undefined && row.id !== null) {
                updateRes = await updateBuilder.eq('id', row.id);
              } else if (
                rawRemoteVersion !== undefined &&
                rawRemoteVersion !== null
              ) {
                updateRes = await updateBuilder.eq(
                  'versao_atual',
                  rawRemoteVersion
                );
              } else if (typeof row.link_apk === 'string' && row.link_apk) {
                updateRes = await updateBuilder.eq('link_apk', row.link_apk);
              }

              if (updateRes?.error) {
                console.warn(
                  '[DroidPort Update] Sem permissão para atualizar config.versao_atual:',
                  updateRes.error.message
                );
              }
            } catch {
              // Ignora silenciosamente caso RLS/GRANT bloqueie escrita anônima
            }

            await ensurePendingAcceptanceRow(
              currentInstalledVersion,
              configLinkApk
            );

            try {
              localStorage.setItem(
                INSTALLED_VERSION_STORAGE_KEY,
                currentInstalledVersion
              );
            } catch {
              // Ignore storage errors
            }
          }

          // Consulta a tabela `public.aceitar` para saber se a atualização já foi aceita pelo Admin
          // e obter a log diretamente da coluna `release_notes` da mesma linha da versão aprovada
          const { data: aceitarRows, error: aceitarError } = await supabase
            .from('aceitar')
            .select('*')
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .limit(25);

          if (!aceitarError) {
            const parsedRequests = (aceitarRows ?? [])
              .map((entry) => {
                const rec = entry as Record<string, unknown>;
                const rawVer = rec.versao ?? rec.versao_atual;
                const ver =
                  typeof rawVer === 'string'
                    ? rawVer.trim()
                    : rawVer !== null && rawVer !== undefined
                    ? String(rawVer).trim()
                    : '';
                const rawAceito = rec.aceito ?? rec.aprovado;
                const isAccepted =
                  rawAceito === true ||
                  rawAceito === 'true' ||
                  rec.status === 'aceito';
                const linkApk = isValidHttpUrl(rec.link_apk)
                  ? rec.link_apk.trim()
                  : configLinkApk;
                const rawNotes =
                  rec.release_notes ?? rec.notes ?? rec.log ?? rec.changelog;
                const releaseNotes =
                  typeof rawNotes === 'string' && rawNotes.trim()
                    ? rawNotes.trim()
                    : undefined;

                return {
                  versao: ver,
                  aceito: isAccepted,
                  linkApk,
                  releaseNotes,
                };
              })
              .filter((item) => Boolean(item.versao));

            // Só libera o modal de atualização se houver uma versão MAIOR já marcada como aceito = true
            const approvedUpdate = parsedRequests.find(
              (item) =>
                item.aceito &&
                isRemoteVersionGreater(item.versao, currentInstalledVersion) &&
                Boolean(item.linkApk)
            );

            if (approvedUpdate && approvedUpdate.linkApk) {
              if (showPromptIfAvailable) {
                setAvailableUpdate({
                  versaoAtual: approvedUpdate.versao,
                  linkApk: approvedUpdate.linkApk,
                  releaseNotes: approvedUpdate.releaseNotes,
                });
              }
              return 'update-available';
            }

            // Se a tabela `config` já tiver uma versão maior ainda sem solicitação em `aceitar`,
            // cria a solicitação pendente (`aceito: false`) para aparecer no app Admin.
            if (
              versaoAtual &&
              isRemoteVersionGreater(versaoAtual, currentInstalledVersion)
            ) {
              const alreadyListed = parsedRequests.some(
                (item) => item.versao === versaoAtual
              );
              if (!alreadyListed) {
                await ensurePendingAcceptanceRow(versaoAtual, configLinkApk);
              }
            }

            return 'up-to-date';
          }

          // Fallback caso a tabela `aceitar` ainda não tenha sido criada no Supabase
          if (
            versaoAtual &&
            isRemoteVersionGreater(versaoAtual, currentInstalledVersion) &&
            configLinkApk
          ) {
            if (showPromptIfAvailable) {
              setAvailableUpdate({
                versaoAtual,
                linkApk: configLinkApk,
              });
            }
            return 'update-available';
          }

          return 'up-to-date';
        } catch {
          return 'error';
        } finally {
          updateCheckInFlightRef.current = null;
        }
      };

      const promise = runCheck();
      updateCheckInFlightRef.current = promise;
      return promise;
    },
    []
  );

  // Sincroniza versão no Supabase ao iniciar e verifica se há atualização disponível (após o aceite legal)
  useEffect(() => {
    if (!hasAcceptedCurrentLegal) return;
    void checkForUpdatesNow(autoCheckUpdates && isNativeApp());
  }, [autoCheckUpdates, checkForUpdatesNow, hasAcceptedCurrentLegal]);

  const handleUpdateNow = useCallback(async () => {
    if (!availableUpdate) return;
    const { versaoAtual, linkApk } = availableUpdate;
    try {
      localStorage.setItem(INSTALLED_VERSION_STORAGE_KEY, versaoAtual);
    } catch {
      // Ignore storage quota errors
    }
    setAvailableUpdate(null);
    if (!linkApk) return;
    try {
      await Browser.open({ url: linkApk });
    } catch {
      window.open(linkApk, '_system');
    }
  }, [availableUpdate]);

  // Fetch games from Supabase table `jogos`
  const fetchJogos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: supabaseError } = await supabase
        .from('jogos')
        .select('*');

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      const loadedJogos = (data as Jogo[]) || [];
      setRawJogos(loadedJogos);

      for (const item of loadedJogos) {
        if (isValidHttpUrl(item.discord)) {
          setDiscordUrl((prev) => prev || item.discord!.trim());
          break;
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o catálogo de jogos.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchJogos();
  }, [fetchJogos]);

  // Fetch custom collections (`public.categorias` + `public.categoria_jogos`) from Supabase
  const fetchCategorias = useCallback(async () => {
    setCategoriasLoading(true);
    try {
      let catData: CategoriaColecao[] = [];
      const catOrdered = await supabase
        .from('categorias')
        .select('*')
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false });

      if (!catOrdered.error) {
        catData = (catOrdered.data as CategoriaColecao[]) || [];
      } else {
        const catFallback = await supabase.from('categorias').select('*');
        if (!catFallback.error) {
          catData = (catFallback.data as CategoriaColecao[]) || [];
        }
      }

      let linksData: CategoriaJogoVinculo[] = [];
      const linksOrdered = await supabase
        .from('categoria_jogos')
        .select('*')
        .order('ordem', { ascending: true })
        .order('id', { ascending: true });

      if (!linksOrdered.error) {
        linksData = (linksOrdered.data as CategoriaJogoVinculo[]) || [];
      } else {
        const linksFallback = await supabase
          .from('categoria_jogos')
          .select('*');
        if (!linksFallback.error) {
          linksData = (linksFallback.data as CategoriaJogoVinculo[]) || [];
        }
      }

      setCategorias(catData);
      setCategoriaVinculos(linksData);
    } catch {
      // Tabelas `categorias` / `categoria_jogos` ainda não criadas ou vazias
    } finally {
      setCategoriasLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategorias();
  }, [fetchCategorias]);

  useEffect(() => {
    if (activeTab === 'categoria') {
      void fetchCategorias();
    }
  }, [activeTab, fetchCategorias]);

  // Fetch apps catalog (`public.apps`) from Supabase
  const fetchApps = useCallback(async () => {
    setAppsLoading(true);
    try {
      let appsData: AppItem[] = [];
      const appsOrdered = await supabase
        .from('apps')
        .select('*')
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false });

      if (!appsOrdered.error) {
        appsData = (appsOrdered.data as AppItem[]) || [];
      } else {
        const appsFallback = await supabase.from('apps').select('*');
        if (!appsFallback.error) {
          appsData = (appsFallback.data as AppItem[]) || [];
        }
      }

      setApps(appsData.filter((item) => Boolean(item.nome && item.link_url)));
    } catch {
      // Tabela `apps` ainda não criada ou vazia
    } finally {
      setAppsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApps();
  }, [fetchApps]);

  useEffect(() => {
    if (activeTab === 'apps') {
      void fetchApps();
    }
  }, [activeTab, fetchApps]);

  // Fetch official Discord invite link (most recent row) from Supabase `public.discord` table
  const fetchDiscordLink = useCallback(async () => {
    try {
      let rows: unknown[] | null = null;
      let queryError: unknown = null;

      const orderedRes = await supabase
        .from('discord')
        .select('id, created_at, link')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(5);

      if (!orderedRes.error) {
        rows = orderedRes.data;
      } else {
        const fallbackRes = await supabase
          .from('discord')
          .select('*')
          .limit(10);
        rows = fallbackRes.data;
        queryError = fallbackRes.error;
      }

      if (queryError) {
        setDiscordLoadError(true);
        return;
      }

      setDiscordLoadError(false);

      if (!rows || rows.length === 0) {
        return;
      }

      for (const row of rows) {
        const found = extractDiscordUrlFromRow(row);
        if (found) {
          setDiscordUrl(found);
          return;
        }
      }
    } catch {
      setDiscordLoadError(true);
    }
  }, []);

  useEffect(() => {
    void fetchDiscordLink();
  }, [fetchDiscordLink]);

  useEffect(() => {
    if (activeTab === 'configuracoes') {
      void fetchDiscordLink();
    }
  }, [activeTab, fetchDiscordLink]);

  // Restore persisted downloads from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadAllDownloadTasks().then((savedTasks) => {
      if (!active || savedTasks.length === 0) return;

      const restored: Record<string, DownloadTask> = {};
      for (const task of savedTasks) {
        const normalizedStatus =
          task.status === 'downloading' ||
          task.status === 'starting' ||
          task.status === 'paused'
            ? 'completed'
            : task.status;

        const updatedTask: DownloadTask = {
          ...task,
          status: normalizedStatus,
          speedBytesPerSec: 0,
          peers: 0,
          initiatedAt: task.initiatedAt ?? task.updatedAt,
        };
        restored[task.taskId] = updatedTask;

        if (normalizedStatus !== task.status) {
          void saveDownloadTask(updatedTask);
        }
      }
      setDownloads(restored);
    });

    return () => {
      active = false;
    };
  }, []);

  // Persist favorites to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota issues
    }
  }, [favorites]);

  // Persist view mode
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore
    }
  }, [viewMode]);

  // Close filter dropdowns when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        filterBarRef.current &&
        !filterBarRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleFavorite = useCallback((gameId: string) => {
    setFavorites((prev) =>
      prev.includes(gameId)
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId]
    );
  }, []);

  const syncDownloadTaskToCloud = useCallback(
    (task: DownloadTask) => {
      const uid = communityUser?.id;
      if (!uid) return;
      if (historySchemaMissingRef.current) {
        pendingDownloadSyncRef.current.set(task.taskId, task);
        return;
      }
      void upsertCloudDownloadHistory(uid, task)
        .then((saved) => {
          pendingDownloadSyncRef.current.delete(task.taskId);
          if (!saved) return;
          setCloudDownloadHistory((prev) => [
            saved,
            ...prev.filter((item) => item.taskId !== saved.taskId),
          ]);
        })
        .catch((err) => {
          pendingDownloadSyncRef.current.set(task.taskId, task);
          if (err instanceof MissingHistorySchemaError) {
            historySchemaMissingRef.current = true;
          }
        });
    },
    [communityUser?.id]
  );

  const handleTaskUpdate = useCallback(
    (task: DownloadTask) => {
      const taggedTask: DownloadTask = {
        ...task,
        userId: task.userId ?? communityUser?.id ?? null,
      };
      setDownloads((prev) => ({
        ...prev,
        [taggedTask.taskId]: taggedTask,
      }));
      syncDownloadTaskToCloud(taggedTask);
    },
    [communityUser?.id, syncDownloadTaskToCloud]
  );

  const createFileTask = useCallback(
    (jogo: Jogo, arquivo: JogoArquivo, index: number): DownloadTask => {
      const gameId = String(jogo.id);
      const taskId = buildDownloadTaskId(gameId, arquivo, index);
      const fallbackBase = sanitizeFolderName(jogo.titulo);
      const fileName = extractFileNameFromUrl(
        arquivo.url || arquivo.torrent_url,
        fallbackBase
      );
      const tamanho = arquivo.tamanho || jogo.tamanho;
      const now = Date.now() + index;

      return {
        taskId,
        gameId,
        titulo: jogo.titulo,
        arquivoNome: arquivo.nome,
        capa_url: jogo.capa_url,
        versao: jogo.versao,
        tamanho,
        torrent_url: arquivo.torrent_url ?? null,
        webseed_url: arquivo.url || null,
        status: 'starting',
        mode: 'system-browser',
        method: 'direct',
        progress: 0,
        downloadedBytes: 0,
        totalBytes: parseSizeToBytes(tamanho),
        speedBytesPerSec: 0,
        peers: 0,
        fileName,
        savedPath: undefined,
        errorMessage: undefined,
        initiatedAt: now,
        updatedAt: now,
        userId: communityUser?.id ?? null,
      };
    },
    [communityUser?.id]
  );

  const createP2PTask = useCallback(
    (jogo: Jogo, arquivo: JogoArquivo, index: number): DownloadTask => {
      const gameId = String(jogo.id);
      const taskId = buildP2PDownloadTaskId(gameId, arquivo, index);
      const fallbackBase = sanitizeFolderName(jogo.titulo);
      const fileName = extractFileNameFromUrl(
        arquivo.torrent_url || arquivo.url,
        fallbackBase
      );
      const tamanho = arquivo.tamanho || jogo.tamanho;
      const now = Date.now() + index;

      return {
        taskId,
        gameId,
        titulo: jogo.titulo,
        arquivoNome: arquivo.nome,
        capa_url: jogo.capa_url,
        versao: jogo.versao,
        tamanho,
        torrent_url: arquivo.torrent_url ?? null,
        webseed_url: arquivo.url || null,
        status: 'completed',
        mode: 'p2p-intent',
        method: 'p2p',
        progress: 0,
        downloadedBytes: 0,
        totalBytes: parseSizeToBytes(tamanho),
        speedBytesPerSec: 0,
        peers: 0,
        fileName,
        savedPath: undefined,
        errorMessage: undefined,
        initiatedAt: now,
        updatedAt: now,
        userId: communityUser?.id ?? null,
      };
    },
    [communityUser?.id]
  );

  const handleStartFileDownload = useCallback(
    (jogo: Jogo, arquivo: JogoArquivo, index: number) => {
      if (String(arquivo.tipo ?? '').trim().toLowerCase() === 'link') return;
      const task = createFileTask(jogo, arquivo, index);

      setDownloads((prev) => ({
        ...prev,
        [task.taskId]: task,
      }));
      void saveDownloadTask(task);
      syncDownloadTaskToCloud(task);

      void restartCleanDownload(task, handleTaskUpdate);
    },
    [createFileTask, handleTaskUpdate, syncDownloadTaskToCloud]
  );

  const handleStartP2PDownload = useCallback(
    (jogo: Jogo, arquivo: JogoArquivo, index: number) => {
      if (String(arquivo.tipo ?? '').trim().toLowerCase() === 'link') return;
      const torrentUrl = arquivo.torrent_url?.trim();
      if (!torrentUrl) return;

      const opened = openP2PIntent(torrentUrl);

      const baseTask = createP2PTask(jogo, arquivo, index);
      const task: DownloadTask = opened
        ? baseTask
        : {
            ...baseTask,
            status: 'error',
            errorMessage: 'Não foi possível abrir o link P2P com segurança.',
          };

      setDownloads((prev) => ({
        ...prev,
        [task.taskId]: task,
      }));
      void saveDownloadTask(task);
      syncDownloadTaskToCloud(task);
    },
    [createP2PTask, syncDownloadTaskToCloud]
  );

  const handleDownloadAll = useCallback(
    (jogo: Jogo, arquivos: JogoArquivo[]) => {
      const normalArquivos = arquivos.filter(
        (item) => String(item.tipo ?? '').trim().toLowerCase() !== 'link'
      );
      if (normalArquivos.length === 0) return;

      const tasks = normalArquivos.map((arquivo, idx) =>
        createFileTask(jogo, arquivo, idx)
      );

      setDownloads((prev) => {
        const next = { ...prev };
        for (const t of tasks) {
          next[t.taskId] = t;
        }
        return next;
      });

      for (const task of tasks) {
        void saveDownloadTask(task);
        syncDownloadTaskToCloud(task);
        void restartCleanDownload(task, handleTaskUpdate);
      }
    },
    [createFileTask, handleTaskUpdate, syncDownloadTaskToCloud]
  );

  const handleRetryDownload = useCallback(
    (task: DownloadTask, methodOverride?: DownloadMethod) => {
      const targetMethod: DownloadMethod =
        methodOverride ??
        (task.method === 'p2p' || task.mode === 'p2p-intent' ? 'p2p' : 'direct');

      if (targetMethod === 'p2p') {
        const torrentUrl = task.torrent_url?.trim();
        if (!torrentUrl) return;

        const opened = openP2PIntent(torrentUrl);

        const now = Date.now();
        const updatedTask: DownloadTask = {
          ...task,
          status: opened ? 'completed' : 'error',
          mode: 'p2p-intent',
          method: 'p2p',
          errorMessage: opened
            ? undefined
            : 'Não foi possível abrir o link P2P com segurança.',
          initiatedAt: now,
          updatedAt: now,
          userId: communityUser?.id ?? task.userId ?? null,
        };
        setDownloads((prev) => ({
          ...prev,
          [updatedTask.taskId]: updatedTask,
        }));
        void saveDownloadTask(updatedTask);
        syncDownloadTaskToCloud(updatedTask);
        return;
      }

      const now = Date.now();
      const directTask: DownloadTask = {
        ...task,
        status: 'starting',
        mode: 'system-browser',
        method: 'direct',
        errorMessage: undefined,
        initiatedAt: now,
        updatedAt: now,
        userId: communityUser?.id ?? task.userId ?? null,
      };
      setDownloads((prev) => ({
        ...prev,
        [directTask.taskId]: directTask,
      }));
      void saveDownloadTask(directTask);
      syncDownloadTaskToCloud(directTask);
      void restartCleanDownload(directTask, handleTaskUpdate);
    },
    [communityUser?.id, handleTaskUpdate, syncDownloadTaskToCloud]
  );

  const handleRemoveFinished = useCallback(
    async (taskId: string) => {
      pendingDownloadSyncRef.current.delete(taskId);
      await deleteDownloadTask(taskId);
      setDownloads((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
      setCloudDownloadHistory((prev) =>
        prev.filter((item) => item.taskId !== taskId)
      );
      if (communityUser?.id && !historySchemaMissingRef.current) {
        try {
          await deleteCloudDownloadHistoryItem(communityUser.id, taskId);
        } catch (err) {
          if (err instanceof MissingHistorySchemaError) {
            historySchemaMissingRef.current = true;
          }
          setHistorySyncError(
            err instanceof Error
              ? err.message
              : 'Não foi possível remover o registro na nuvem.'
          );
        }
      }
    },
    [communityUser?.id]
  );

  const handleClearCache = useCallback(async () => {
    pendingDownloadSyncRef.current.clear();
    await clearAllDownloadCache();
    setDownloads({});
    setCloudDownloadHistory([]);
    cloudDownloadsOffsetRef.current = 0;
    if (communityUser?.id && !historySchemaMissingRef.current) {
      try {
        await clearCloudHistory(communityUser.id, 'downloads');
      } catch {
        // Non-fatal if offline or migration pending
      }
    }
  }, [communityUser?.id]);

  const handleClearFavorites = useCallback(() => {
    setFavorites([]);
    try {
      localStorage.removeItem(FAVORITES_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  // Build unique list of categories by splitting `categoria` by comma
  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    for (const jogo of jogos) {
      for (const cat of parseCategories(jogo.categoria)) {
        set.add(cat);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [jogos]);

  // Featured games (destaque === true) filtered by search query if active
  const featuredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jogos.filter((j) => {
      if (j.destaque !== true) return false;
      if (!q) return true;
      return (
        j.titulo.toLowerCase().includes(q) ||
        j.categoria.toLowerCase().includes(q)
      );
    });
  }, [jogos, searchQuery]);

  // Filtered and sorted catalog
  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = jogos.filter((jogo) => {
      const matchesSearch =
        !q ||
        jogo.titulo.toLowerCase().includes(q) ||
        jogo.categoria.toLowerCase().includes(q) ||
        (jogo.descricao && jogo.descricao.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (selectedCategory !== 'Todas') {
        const cats = parseCategories(jogo.categoria);
        if (!cats.includes(selectedCategory)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (sortOption === 'nome') {
      sorted.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
    } else if (sortOption === 'tamanho') {
      sorted.sort(
        (a, b) => parseSizeToBytes(b.tamanho) - parseSizeToBytes(a.tamanho)
      );
    } else {
      // Mais recentes: sort by created_at desc if available, else id desc
      sorted.sort((a, b) => {
        if (a.created_at && b.created_at) {
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        }
        return Number(b.id) - Number(a.id);
      });
    }

    return sorted;
  }, [jogos, searchQuery, selectedCategory, sortOption]);

  const favoriteGames = useMemo(() => {
    return jogos.filter((j) => favorites.includes(String(j.id)));
  }, [jogos, favorites]);

  const jogosById = useMemo(() => {
    const map = new Map<string, Jogo>();
    for (const jogo of jogos) {
      map.set(String(jogo.id), jogo);
    }
    return map;
  }, [jogos]);

  const resolvedCollections = useMemo(() => {
    const linksByCat = new Map<string, CategoriaJogoVinculo[]>();
    for (const link of categoriaVinculos) {
      const catKey = String(link.categoria_id);
      const list = linksByCat.get(catKey) || [];
      list.push(link);
      linksByCat.set(catKey, list);
    }

    return categorias.map((categoria) => {
      const catKey = String(categoria.id);
      const links = [...(linksByCat.get(catKey) || [])].sort(
        (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)
      );

      const games: Jogo[] = [];
      const seenIds = new Set<string>();

      for (const link of links) {
        const gameId = String(link.jogo_id);
        if (seenIds.has(gameId)) continue;
        const matched = jogosById.get(gameId);
        if (matched) {
          seenIds.add(gameId);
          games.push(matched);
        }
      }

      if (Array.isArray(categoria.jogos_ids)) {
        for (const rawId of categoria.jogos_ids) {
          const gameId = String(rawId);
          if (seenIds.has(gameId)) continue;
          const matched = jogosById.get(gameId);
          if (matched) {
            seenIds.add(gameId);
            games.push(matched);
          }
        }
      }

      return {
        categoria,
        games,
      };
    });
  }, [categorias, categoriaVinculos, jogosById]);

  const filteredCollections = useMemo(() => {
    const q = collectionSearchQuery.trim().toLowerCase();
    if (!q) return resolvedCollections;

    return resolvedCollections.filter(({ categoria, games }) => {
      if (categoria.nome.toLowerCase().includes(q)) return true;
      if (categoria.descricao && categoria.descricao.toLowerCase().includes(q)) {
        return true;
      }
      return games.some((g) => g.titulo.toLowerCase().includes(q));
    });
  }, [resolvedCollections, collectionSearchQuery]);

  const selectedCollection = useMemo(() => {
    if (!selectedCollectionId) return null;
    return (
      resolvedCollections.find(
        (c) => String(c.categoria.id) === selectedCollectionId
      ) || null
    );
  }, [resolvedCollections, selectedCollectionId]);

  const refreshUserCollections = useCallback(async () => {
    if (!communityUser?.id) {
      setUserCollections([]);
      setUserCollectionItems([]);
      setUserCollectionsError(null);
      setUserCollectionsSchemaMissing(false);
      setSelectedUserCollectionId(null);
      return;
    }

    setLoadingUserCollections(true);
    setUserCollectionsError(null);
    try {
      const result = await fetchUserCollectionsData(communityUser.id);
      setUserCollections(result.collections);
      setUserCollectionItems(result.items);
      setUserCollectionsSchemaMissing(false);
    } catch (err) {
      if (err instanceof MissingCollectionsSchemaError) {
        setUserCollectionsSchemaMissing(true);
        setUserCollectionsError(null);
      } else {
        setUserCollectionsError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar suas coleções.'
        );
      }
    } finally {
      setLoadingUserCollections(false);
    }
  }, [communityUser?.id]);

  useEffect(() => {
    void refreshUserCollections();
  }, [refreshUserCollections]);

  const resolvedUserCollections = useMemo(
    () =>
      buildResolvedUserCollections(
        userCollections,
        userCollectionItems,
        jogosById
      ),
    [userCollections, userCollectionItems, jogosById]
  );

  // Recarrega histórico local isolado por conta sempre que o usuário mudar
  useEffect(() => {
    const uid = communityUser?.id ?? null;
    historySchemaMissingRef.current = false;
    historyLoadedForUserRef.current = null;
    cloudViewsOffsetRef.current = 0;
    cloudDownloadsOffsetRef.current = 0;
    pendingViewSyncRef.current.clear();
    pendingDownloadSyncRef.current.clear();
    setHistorySyncError(null);
    setHasMoreHistoryViews(false);
    setHasMoreHistoryDownloads(false);
    setCloudDownloadHistory([]);
    setViewHistory(loadLocalViewHistory(uid));
  }, [communityUser?.id]);

  const loadCloudHistoryInitial = useCallback(
    async (force = false) => {
      const uid = communityUser?.id;
      if (!uid) return;
      if (!force && historyLoadedForUserRef.current === uid) return;

      const fetchStartedAt = Date.now();
      setLoadingHistoryViews(true);
      setLoadingHistoryDownloads(true);
      setHistorySyncError(null);

      try {
        // Flush any views/downloads queued offline or before session hydration
        const pendingViews = Array.from(pendingViewSyncRef.current.entries());
        const flushedViews: ViewHistoryEntry[] = [];
        for (const [key, item] of pendingViews) {
          const saved = await upsertCloudViewHistory(uid, item);
          pendingViewSyncRef.current.delete(key);
          if (saved) flushedViews.push(saved);
        }

        const pendingDownloads = Array.from(
          pendingDownloadSyncRef.current.entries()
        );
        const flushedDownloads: DownloadHistoryEntry[] = [];
        for (const [taskId, task] of pendingDownloads) {
          const saved = await upsertCloudDownloadHistory(uid, task);
          pendingDownloadSyncRef.current.delete(taskId);
          if (saved) flushedDownloads.push(saved);
        }

        const [viewsRes, downloadsRes] = await Promise.all([
          fetchViewHistoryPage(uid, 0, HISTORY_PAGE_SIZE),
          fetchDownloadHistoryPage(uid, 0, HISTORY_PAGE_SIZE),
        ]);

        historyLoadedForUserRef.current = uid;
        historySchemaMissingRef.current = false;
        cloudViewsOffsetRef.current = viewsRes.entries.length;
        cloudDownloadsOffsetRef.current = downloadsRes.entries.length;

        setViewHistory((prevLocal) => {
          const inFlightLocal = prevLocal.filter(
            (item) => item.viewedAt >= fetchStartedAt
          );
          const merged = sortAndDedupeViewHistory([
            ...inFlightLocal,
            ...flushedViews,
            ...viewsRes.entries,
          ]);
          saveLocalViewHistory(uid, merged);
          return merged;
        });
        setHasMoreHistoryViews(viewsRes.hasMore);

        const cloudDownloadMap = new Map<string, DownloadHistoryEntry>();
        for (const item of [...flushedDownloads, ...downloadsRes.entries]) {
          if (!cloudDownloadMap.has(item.taskId)) {
            cloudDownloadMap.set(item.taskId, item);
          }
        }
        setCloudDownloadHistory(
          Array.from(cloudDownloadMap.values()).sort(
            (a, b) => b.downloadedAt - a.downloadedAt
          )
        );
        setHasMoreHistoryDownloads(downloadsRes.hasMore);
      } catch (err) {
        if (err instanceof MissingHistorySchemaError) {
          historySchemaMissingRef.current = true;
          setHistorySyncError(err.message);
        } else {
          setHistorySyncError(
            err instanceof Error
              ? err.message
              : 'Não foi possível sincronizar o histórico.'
          );
        }
      } finally {
        setLoadingHistoryViews(false);
        setLoadingHistoryDownloads(false);
      }
    },
    [communityUser?.id]
  );

  // Carrega histórico na nuvem apenas ao abrir a aba Histórico (evita consultas desnecessárias)
  useEffect(() => {
    if (activeTab === 'historico' && communityUser?.id) {
      void loadCloudHistoryInitial(false);
    }
  }, [activeTab, communityUser?.id, loadCloudHistoryInitial]);

  const handleLoadMoreHistoryViews = useCallback(async () => {
    const uid = communityUser?.id;
    if (!uid || loadingMoreViews || !hasMoreHistoryViews) return;
    setLoadingMoreViews(true);
    try {
      const res = await fetchViewHistoryPage(
        uid,
        cloudViewsOffsetRef.current,
        HISTORY_PAGE_SIZE
      );
      cloudViewsOffsetRef.current += res.entries.length;
      setViewHistory((prev) => {
        const merged = sortAndDedupeViewHistory([...prev, ...res.entries]);
        saveLocalViewHistory(uid, merged);
        return merged;
      });
      setHasMoreHistoryViews(res.hasMore);
    } catch (err) {
      setHistorySyncError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar mais visualizações.'
      );
    } finally {
      setLoadingMoreViews(false);
    }
  }, [communityUser?.id, hasMoreHistoryViews, loadingMoreViews]);

  const handleLoadMoreHistoryDownloads = useCallback(async () => {
    const uid = communityUser?.id;
    if (!uid || loadingMoreDownloads || !hasMoreHistoryDownloads) return;
    setLoadingMoreDownloads(true);
    try {
      const res = await fetchDownloadHistoryPage(
        uid,
        cloudDownloadsOffsetRef.current,
        HISTORY_PAGE_SIZE
      );
      cloudDownloadsOffsetRef.current += res.entries.length;
      setCloudDownloadHistory((prev) => {
        const existingIds = new Set(prev.map((item) => item.taskId));
        const next = [...prev];
        for (const entry of res.entries) {
          if (!existingIds.has(entry.taskId)) {
            next.push(entry);
          }
        }
        return next;
      });
      setHasMoreHistoryDownloads(res.hasMore);
    } catch (err) {
      setHistorySyncError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar mais downloads.'
      );
    } finally {
      setLoadingMoreDownloads(false);
    }
  }, [communityUser?.id, hasMoreHistoryDownloads, loadingMoreDownloads]);

  const recordItemView = useCallback(
    (entry: Omit<ViewHistoryEntry, 'id' | 'viewedAt'>) => {
      const now = Date.now();
      const dedupeKey = `${entry.itemType}::${entry.itemId}`;
      const last = lastRecordedViewRef.current;
      if (last && last.key === dedupeKey && now - last.at < 1200) {
        return;
      }
      lastRecordedViewRef.current = { key: dedupeKey, at: now };

      const uid = communityUser?.id ?? null;
      const viewPayload: Omit<ViewHistoryEntry, 'id'> = {
        ...entry,
        viewedAt: now,
      };

      setViewHistory((prev) => {
        const updated = upsertLocalViewHistory(prev, viewPayload);
        saveLocalViewHistory(uid, updated);
        return updated;
      });

      if (uid) {
        if (historySchemaMissingRef.current) {
          pendingViewSyncRef.current.set(dedupeKey, viewPayload);
          return;
        }
        void upsertCloudViewHistory(uid, viewPayload)
          .then(() => {
            pendingViewSyncRef.current.delete(dedupeKey);
          })
          .catch((err) => {
            pendingViewSyncRef.current.set(dedupeKey, viewPayload);
            if (err instanceof MissingHistorySchemaError) {
              historySchemaMissingRef.current = true;
            }
          });
      }
    },
    [communityUser?.id]
  );

  // Registra visualização ao abrir página de um Jogo
  useEffect(() => {
    if (!selectedGame) return;
    recordItemView({
      itemType: 'jogo',
      itemId: String(selectedGame.id),
      titulo: selectedGame.titulo,
      capaUrl: selectedGame.capa_url,
      categoria: selectedGame.categoria,
    });
  }, [selectedGame, recordItemView]);

  // Registra visualização ao abrir página de um Aplicativo
  useEffect(() => {
    if (!selectedApp) return;
    recordItemView({
      itemType: 'app',
      itemId: String(selectedApp.id),
      titulo: selectedApp.nome,
      capaUrl: selectedApp.icone_url || null,
      categoria: selectedApp.categoria || null,
    });
  }, [selectedApp, recordItemView]);

  const handleOpenViewedItem = useCallback(
    (entry: ViewHistoryEntry): boolean => {
      if (entry.itemType === 'jogo') {
        const found = jogosById.get(entry.itemId);
        if (!found) return false;
        setSelectedGame(found);
        return true;
      }
      const foundApp = apps.find((a) => String(a.id) === entry.itemId);
      if (!foundApp) return false;
      setSelectedApp(foundApp);
      return true;
    },
    [apps, jogosById]
  );

  const handleOpenHistoryGameById = useCallback(
    (gameId: string): boolean => {
      const found = jogosById.get(String(gameId));
      if (!found) return false;
      setSelectedGame(found);
      return true;
    },
    [jogosById]
  );

  const handleRemoveViewEntry = useCallback(
    async (entry: ViewHistoryEntry) => {
      const uid = communityUser?.id ?? null;
      const dedupeKey = `${entry.itemType}::${entry.itemId}`;
      pendingViewSyncRef.current.delete(dedupeKey);
      setViewHistory((prev) => {
        const next = prev.filter(
          (item) =>
            !(
              item.itemType === entry.itemType && item.itemId === entry.itemId
            )
        );
        saveLocalViewHistory(uid, next);
        return next;
      });
      if (uid && !historySchemaMissingRef.current) {
        try {
          await deleteCloudViewHistoryItem(uid, entry.itemType, entry.itemId);
        } catch (err) {
          if (err instanceof MissingHistorySchemaError) {
            historySchemaMissingRef.current = true;
          }
          setHistorySyncError(
            err instanceof Error
              ? err.message
              : 'Não foi possível remover o registro na nuvem.'
          );
        }
      }
    },
    [communityUser?.id]
  );

  const handleRemoveDownloadEntry = useCallback(
    async (entry: DownloadHistoryEntry) => {
      await handleRemoveFinished(entry.taskId);
    },
    [handleRemoveFinished]
  );

  const handleClearHistoryScope = useCallback(
    async (scope: 'visualizacoes' | 'downloads' | 'all') => {
      const uid = communityUser?.id ?? null;

      if (scope === 'visualizacoes' || scope === 'all') {
        pendingViewSyncRef.current.clear();
        setViewHistory([]);
        clearLocalViewHistory(uid);
        setHasMoreHistoryViews(false);
        cloudViewsOffsetRef.current = 0;
      }

      if (scope === 'downloads' || scope === 'all') {
        pendingDownloadSyncRef.current.clear();
        await clearAllDownloadCache();
        setDownloads({});
        setCloudDownloadHistory([]);
        setHasMoreHistoryDownloads(false);
        cloudDownloadsOffsetRef.current = 0;
      }

      if (uid && !historySchemaMissingRef.current) {
        try {
          await clearCloudHistory(uid, scope);
        } catch (err) {
          if (err instanceof MissingHistorySchemaError) {
            historySchemaMissingRef.current = true;
          }
          setHistorySyncError(
            err instanceof Error
              ? err.message
              : 'Não foi possível limpar o histórico na nuvem.'
          );
        }
      }
    },
    [communityUser?.id]
  );

  const handleCreateUserCollection = useCallback(
    async (
      name: string,
      initialGameIds: string[],
      coverGameId: string | null
    ) => {
      if (!communityUser?.id) return;
      const { collection, items } = await createUserCollection(
        communityUser.id,
        name,
        initialGameIds,
        coverGameId
      );
      setUserCollections((prev) => [collection, ...prev]);
      if (items.length > 0) {
        setUserCollectionItems((prev) => [...prev, ...items]);
      }
    },
    [communityUser?.id]
  );

  const handleRenameUserCollection = useCallback(
    async (collectionId: string, name: string) => {
      if (!communityUser?.id) return;
      const updated = await renameUserCollection(
        communityUser.id,
        collectionId,
        name
      );
      setUserCollections((prev) =>
        prev.map((c) => (c.id === collectionId ? updated : c))
      );
    },
    [communityUser?.id]
  );

  const handleUpdateUserCollectionCover = useCallback(
    async (collectionId: string, coverGameId: string | null) => {
      if (!communityUser?.id) return;
      const updated = await updateUserCollectionCover(
        communityUser.id,
        collectionId,
        coverGameId
      );
      setUserCollections((prev) =>
        prev.map((c) => (c.id === collectionId ? updated : c))
      );
    },
    [communityUser?.id]
  );

  const handleDeleteUserCollection = useCallback(
    async (collectionId: string) => {
      if (!communityUser?.id) return;
      await deleteUserCollection(communityUser.id, collectionId);
      setUserCollections((prev) => prev.filter((c) => c.id !== collectionId));
      setUserCollectionItems((prev) =>
        prev.filter((item) => item.colecao_id !== collectionId)
      );
      setSelectedUserCollectionId((prev) =>
        prev === collectionId ? null : prev
      );
    },
    [communityUser?.id]
  );

  const handleAddGameToUserCollection = useCallback(
    async (collectionId: string, gameId: string) => {
      if (!communityUser?.id) return;
      const created = await addGameToUserCollection(
        communityUser.id,
        collectionId,
        gameId
      );
      if (created) {
        setUserCollectionItems((prev) => [...prev, created]);
      }
    },
    [communityUser?.id]
  );

  const handleRemoveGameFromUserCollection = useCallback(
    async (
      collectionId: string,
      gameId: string,
      currentCoverGameId?: string | null
    ) => {
      if (!communityUser?.id) return;
      const updatedCol = await removeGameFromUserCollection(
        communityUser.id,
        collectionId,
        gameId,
        currentCoverGameId
      );
      setUserCollectionItems((prev) =>
        prev.filter(
          (item) =>
            !(item.colecao_id === collectionId && item.jogo_id === gameId)
        )
      );
      if (updatedCol) {
        setUserCollections((prev) =>
          prev.map((c) => (c.id === collectionId ? updatedCol : c))
        );
      }
    },
    [communityUser?.id]
  );

  const appCategories = useMemo(() => {
    const set = new Set<string>();
    for (const app of apps) {
      for (const cat of parseCategories(app.categoria)) {
        set.add(cat);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = appsSearchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      const matchesSearch =
        !q ||
        app.nome.toLowerCase().includes(q) ||
        (app.categoria && app.categoria.toLowerCase().includes(q)) ||
        (app.descricao && app.descricao.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (selectedAppCategory !== 'Todas') {
        const cats = parseCategories(app.categoria);
        if (!cats.includes(selectedAppCategory)) return false;
      }

      return true;
    });
  }, [apps, appsSearchQuery, selectedAppCategory]);

  const downloadList = useMemo(() => {
    return Object.values(downloads).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [downloads]);

  const mergedDownloadHistory = useMemo(() => {
    return mergeDownloadHistoryEntries(
      communityUser?.id ? cloudDownloadHistory : [],
      downloadList,
      communityUser?.id ?? null
    );
  }, [cloudDownloadHistory, communityUser?.id, downloadList]);

  const isAdFeedScreen =
    NATIVE_ADS_ENABLED &&
    hasAcceptedCurrentLegal &&
    activeLegalView === null &&
    !selectedGame &&
    !selectedApp &&
    (activeTab === 'inicio' ||
      activeTab === 'jogos' ||
      activeTab === 'categoria' ||
      activeTab === 'apps');

  const hasActiveAdOverlay = Boolean(
    !hasAcceptedCurrentLegal ||
      activeLegalView !== null ||
      availableUpdate ||
      openDropdown !== null
  );

  useEffect(() => {
    if (!isAdFeedScreen) {
      setNativeAdFeed(null);
      return;
    }

    let cancelled = false;
    let createdFeed: NativeAdFeed | null = null;

    void createManagedNativeAdFeed({
      feedId: `droidport-feed-${resolvedTheme}`,
      theme: resolvedTheme,
    }).then((feed) => {
      if (cancelled) {
        if (feed) {
          void destroyManagedNativeAdFeed(feed);
        }
        return;
      }
      createdFeed = feed;
      setNativeAdFeed(feed);
    });

    return () => {
      cancelled = true;
      setNativeAdFeed(null);
      if (createdFeed) {
        void destroyManagedNativeAdFeed(createdFeed);
      }
    };
  }, [isAdFeedScreen, resolvedTheme]);

  useEffect(() => {
    if (!nativeAdFeed) return;
    if (hasActiveAdOverlay) {
      void nativeAdFeed.pause().catch(() => undefined);
    } else {
      try {
        nativeAdFeed.resume();
      } catch {
        // Feed já destruído
      }
    }
  }, [nativeAdFeed, hasActiveAdOverlay]);

  useEffect(() => {
    if (!nativeAdFeed) return;
    void nativeAdFeed.invalidateLayout().catch(() => undefined);
  }, [
    nativeAdFeed,
    activeTab,
    viewMode,
    selectedCollectionId,
    searchQuery,
    selectedCategory,
    sortOption,
    collectionSearchQuery,
    appsSearchQuery,
    selectedAppCategory,
  ]);

  // Mandatory First-Use / Re-consent Legal Gate (cannot be bypassed)
  if (!hasAcceptedCurrentLegal) {
    return (
      <LegalConsentGate
        isReconsent={isLegalReconsent}
        previousTermsVersion={legalConsent?.termsVersion ?? null}
        previousPrivacyVersion={legalConsent?.privacyVersion ?? null}
        onAccept={handleAcceptLegalConsent}
      />
    );
  }

  // Legal Document Reader Overlay (Terms of Use / Privacy Policy)
  if (activeLegalView === 'terms' || activeLegalView === 'privacy') {
    return (
      <LegalDocumentView
        documentType={activeLegalView}
        onBack={() => {
          setActiveLegalView(legalReturnView);
          setLegalReturnView(null);
        }}
      />
    );
  }

  // Google Account Deletion Overlay
  if (activeLegalView === 'delete-account') {
    return (
      <AccountDeletionView
        user={communityUser}
        recentReauthAt={recentReauthAt}
        onBack={() => {
          setActiveLegalView(null);
          setLegalReturnView(null);
        }}
        onOpenDocument={(doc) => {
          setLegalReturnView('delete-account');
          setActiveLegalView(doc);
        }}
        onAccountDeleted={handleAccountDeletedCleanup}
        onReturnHome={() => {
          setActiveLegalView(null);
          setLegalReturnView(null);
          setSelectedGame(null);
          setSelectedApp(null);
          setActiveTab('inicio');
        }}
      />
    );
  }

  // App Details View Overlay
  if (selectedApp) {
    return (
      <>
        <AppDetailsView app={selectedApp} onBack={() => setSelectedApp(null)} />
        {availableUpdate && (
          <UpdateModal
            update={availableUpdate}
            onUpdateNow={handleUpdateNow}
            onDismiss={() => setAvailableUpdate(null)}
          />
        )}
      </>
    );
  }

  // Game Details View Overlay
  if (selectedGame) {
    const gameId = String(selectedGame.id);
    const isInAnyUserCollection = resolvedUserCollections.some((entry) =>
      entry.games.some((g) => String(g.id) === gameId)
    );
    return (
      <>
        <GameDetailsView
          jogo={selectedGame}
          isFavorite={favorites.includes(gameId)}
          isInAnyUserCollection={isInAnyUserCollection}
          downloads={downloads}
          autoOpenReportModal={autoOpenReportGameId === gameId}
          onConsumeAutoOpenReport={() => setAutoOpenReportGameId(null)}
          onBack={() => {
            setSelectedGame(null);
            setShowSaveToCollectionModal(false);
            setAutoOpenReportGameId(null);
          }}
          onToggleFavorite={toggleFavorite}
          onOpenSaveToCollection={() => setShowSaveToCollectionModal(true)}
          onStartFileDownload={handleStartFileDownload}
          onStartP2PDownload={handleStartP2PDownload}
          onDownloadAll={handleDownloadAll}
          onRetryDownload={handleRetryDownload}
        />
        {showSaveToCollectionModal && (
          <SaveToCollectionModal
            jogo={selectedGame}
            user={communityUser}
            resolvedCollections={resolvedUserCollections}
            schemaMissing={userCollectionsSchemaMissing}
            onClose={() => setShowSaveToCollectionModal(false)}
            onCreateCollectionWithGame={(name, gId) =>
              handleCreateUserCollection(name, [gId], gId)
            }
            onAddGame={handleAddGameToUserCollection}
            onRemoveGame={handleRemoveGameFromUserCollection}
          />
        )}
        {availableUpdate && (
          <UpdateModal
            update={availableUpdate}
            onUpdateNow={handleUpdateNow}
            onDismiss={() => setAvailableUpdate(null)}
          />
        )}
      </>
    );
  }

  const renderGameList = (
    items: Jogo[],
    emptyMessage: string,
    options?: { showAds?: boolean; adContext?: string }
  ) => {
    const showAds =
      NATIVE_ADS_ENABLED && Boolean(options?.showAds) && Boolean(nativeAdFeed);
    const adContext = options?.adContext ?? activeTab;

    if (loading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
            />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-6 text-center space-y-3">
          <p className="text-sm text-rose-500 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => void fetchJogos()}
            className="min-h-[44px] px-5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] purple:bg-[#9333EA] purple:hover:bg-[#7E22CE] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.catalog.reloadCatalog}</span>
          </button>
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-8 text-center space-y-2">
          <Gamepad2 className="w-8 h-8 text-[#6366F1]/70 purple:text-[#C084FC]/80 mx-auto" />
          <p className="text-sm font-medium text-[#111827] dark:text-white">
            {emptyMessage}
          </p>
          {(searchQuery || selectedCategory !== 'Todas') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Todas');
              }}
              className="mt-2 min-h-[44px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors"
            >
              {t.catalog.clearFilters}
            </button>
          )}
        </div>
      );
    }

    if (viewMode === 'grade') {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((jogo, index) => (
            <Fragment key={jogo.id}>
              <GridGameCard
                jogo={jogo}
                isFavorite={favorites.includes(String(jogo.id))}
                onToggleFavorite={toggleFavorite}
                onSelect={setSelectedGame}
              />
              {showAds &&
                shouldRenderNativeAdAfterIndex(index, items.length) && (
                  <NativeAdCard
                    feed={nativeAdFeed}
                    slotKey={`${adContext}-ad-${index}`}
                  />
                )}
            </Fragment>
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((jogo, index) => (
          <Fragment key={jogo.id}>
            <ListGameCard
              jogo={jogo}
              isFavorite={favorites.includes(String(jogo.id))}
              onToggleFavorite={toggleFavorite}
              onSelect={setSelectedGame}
            />
            {showAds &&
              shouldRenderNativeAdAfterIndex(index, items.length) && (
                <NativeAdCard
                  feed={nativeAdFeed}
                  slotKey={`${adContext}-ad-${index}`}
                />
              )}
          </Fragment>
        ))}
      </div>
    );
  };

  const renderSearchAndFilters = () => (
    <div className="space-y-4">
      {/* 1. Top Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.catalog.searchPlaceholder}
          aria-label={t.catalog.searchPlaceholder}
          className="w-full h-12 pl-12 pr-11 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpar busca"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  const renderFiltersSection = () => (
    <section ref={filterBarRef} className="space-y-2.5">
      <h2 className="text-base font-bold text-[#111827] dark:text-white">
        {t.catalog.filters}
      </h2>
      <div className="flex items-center gap-2.5 relative">
        {/* Categorias Dropdown */}
        <div className="relative flex-1 sm:flex-initial">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown((prev) =>
                prev === 'categoria' ? null : 'categoria'
              )
            }
            aria-expanded={openDropdown === 'categoria'}
            className={`w-full sm:w-auto min-h-[44px] px-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
              selectedCategory !== 'Todas'
                ? 'bg-[#6366F1]/12 dark:bg-[#6366F1]/15 purple:bg-[#9333EA]/25 border-[#6366F1]/60 purple:border-[#C084FC] text-[#4F46E5] dark:text-white'
                : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#111827] dark:text-white hover:border-[#6366F1]/40 purple:hover:border-[#A855F7]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <SlidersHorizontal className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
              <span className="truncate">
                {selectedCategory === 'Todas'
                  ? t.catalog.categories
                  : selectedCategory}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] shrink-0 transition-transform ${
                openDropdown === 'categoria' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openDropdown === 'categoria' && (
            <div className="absolute left-0 mt-2 w-56 max-h-64 overflow-y-auto rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-xl dark:shadow-2xl dark:shadow-black/60 z-30 p-1.5">
              {['Todas', ...uniqueCategories].map((cat) => {
                const isSelected = selectedCategory === cat;
                const displayLabel =
                  cat === 'Todas' ? t.catalog.allCategories : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setOpenDropdown(null);
                    }}
                    className={`w-full min-h-[40px] px-3 rounded-xl text-left text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#6366F1]/15 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 text-[#4F46E5] dark:text-white font-semibold'
                        : 'text-[#374151] dark:text-[#D1D5DB] purple:text-[#DDD6FE] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738]/60 purple:hover:bg-[#170E2B]'
                    }`}
                  >
                    <span className="truncate">{displayLabel}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Ordenar Dropdown */}
        <div className="relative flex-1 sm:flex-initial">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown((prev) => (prev === 'ordenar' ? null : 'ordenar'))
            }
            aria-expanded={openDropdown === 'ordenar'}
            className="w-full sm:w-auto min-h-[44px] px-4 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/40 purple:hover:border-[#A855F7]/60 text-xs sm:text-sm font-medium text-[#111827] dark:text-white flex items-center justify-between gap-2 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <ArrowDownUp className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
              <span className="truncate">{sortLabels[sortOption]}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] shrink-0 transition-transform ${
                openDropdown === 'ordenar' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openDropdown === 'ordenar' && (
            <div className="absolute right-0 sm:left-0 mt-2 w-52 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-xl dark:shadow-2xl dark:shadow-black/60 z-30 p-1.5">
              {(Object.keys(sortLabels) as SortOption[]).map((opt) => {
                const isSelected = sortOption === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setSortOption(opt);
                      setOpenDropdown(null);
                    }}
                    className={`w-full min-h-[40px] px-3 rounded-xl text-left text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#6366F1]/15 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 text-[#4F46E5] dark:text-white font-semibold'
                        : 'text-[#374151] dark:text-[#D1D5DB] purple:text-[#DDD6FE] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738]/60 purple:hover:bg-[#170E2B]'
                    }`}
                  >
                    <span>{sortLabels[opt]}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );

  const renderViewToggle = () => (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]">
      <button
        type="button"
        onClick={() => setViewMode('lista')}
        aria-label={t.catalog.listMode}
        title={t.catalog.listMode}
        className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors ${
          viewMode === 'lista'
            ? 'bg-[#6366F1] purple:bg-[#9333EA] text-white'
            : 'text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white'
        }`}
      >
        <List className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setViewMode('grade')}
        aria-label={t.catalog.gridMode}
        title={t.catalog.gridMode}
        className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors ${
          viewMode === 'grade'
            ? 'bg-[#6366F1] purple:bg-[#9333EA] text-white'
            : 'text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white'
        }`}
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#140C24] text-[#111827] dark:text-white pt-safe pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-6">
        {/* Top Brand Row */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.png"
              alt="DroidPort Store"
              className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]"
            />
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111827] dark:text-white truncate">
              DroidPort Store
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              void fetchJogos();
              void fetchCategorias();
              void fetchApps();
              if (communityUser?.id) {
                void refreshUserCollections();
              }
            }}
            aria-label={t.catalog.refreshCatalog}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                loading ||
                categoriasLoading ||
                appsLoading ||
                loadingUserCollections
                  ? 'animate-spin text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC]'
                  : ''
              }`}
            />
          </button>
        </header>

        {/* Tab: Início */}
        {activeTab === 'inicio' && (
          <div className="space-y-6">
            {renderSearchAndFilters()}

            {/* 2. Seção Destaques (X) */}
            {(loading || featuredGames.length > 0) && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                    {t.catalog.featured} ({featuredGames.length})
                  </h2>
                </div>

                {loading ? (
                  <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="shrink-0 w-[82vw] max-w-[330px] sm:w-[340px] h-[210px] rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
                    {featuredGames.map((jogo) => (
                      <FeaturedCard
                        key={jogo.id}
                        jogo={jogo}
                        isFavorite={favorites.includes(String(jogo.id))}
                        onToggleFavorite={toggleFavorite}
                        onSelect={setSelectedGame}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 3. Seção Filtros */}
            {renderFiltersSection()}

            {/* 4. Seção Todos os jogos (X) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                  {t.catalog.allGames} ({filteredGames.length})
                </h2>
                {renderViewToggle()}
              </div>

              {renderGameList(filteredGames, t.catalog.emptyFilter, {
                showAds: true,
                adContext: 'home',
              })}
            </section>
          </div>
        )}

        {/* Tab: Jogos (Catálogo Completo) */}
        {activeTab === 'jogos' && (
          <div className="space-y-6">
            {renderSearchAndFilters()}
            {renderFiltersSection()}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                  {t.catalog.allGames} ({filteredGames.length})
                </h2>
                {renderViewToggle()}
              </div>

              {renderGameList(filteredGames, t.catalog.emptyCatalog, {
                showAds: true,
                adContext: 'games',
              })}
            </section>
          </div>
        )}

        {/* Tab: Categoria (Franquias e Coleções configuráveis pelo Admin) */}
        {activeTab === 'categoria' && (
          <div className="space-y-6">
            {selectedCollection ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionId(null)}
                      aria-label={t.collections.backToCategories}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#111827] dark:text-white hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors shrink-0"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white truncate">
                        {selectedCollection.categoria.nome} (
                        {selectedCollection.games.length})
                      </h2>
                      {selectedCollection.categoria.descricao?.trim() && (
                        <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] line-clamp-1">
                          {selectedCollection.categoria.descricao.trim()}
                        </p>
                      )}
                    </div>
                  </div>
                  {renderViewToggle()}
                </div>

                {renderGameList(
                  selectedCollection.games,
                  t.collections.emptyGames,
                  {
                    showAds: true,
                    adContext: `cat-${selectedCollection.categoria.id}`,
                  }
                )}
              </section>
            ) : (
              <>
                <div className="relative">
                  <Search className="w-5 h-5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={collectionSearchQuery}
                    onChange={(e) => setCollectionSearchQuery(e.target.value)}
                    placeholder={t.collections.searchPlaceholder}
                    aria-label={t.collections.searchPlaceholder}
                    className="w-full h-12 pl-12 pr-11 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC] transition-colors"
                  />
                  {collectionSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCollectionSearchQuery('')}
                      aria-label="Limpar busca"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                      {t.collections.title} ({filteredCollections.length})
                    </h2>
                    {renderViewToggle()}
                  </div>

                  {categoriasLoading || loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-28 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : filteredCollections.length === 0 ? (
                    <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-8 text-center space-y-2">
                      <Layers className="w-8 h-8 text-[#6366F1]/70 purple:text-[#C084FC]/80 mx-auto" />
                      <p className="text-sm font-medium text-[#111827] dark:text-white">
                        {collectionSearchQuery.trim()
                          ? t.collections.emptyFilter
                          : t.collections.emptyTitle}
                      </p>
                      {collectionSearchQuery.trim() && (
                        <button
                          type="button"
                          onClick={() => setCollectionSearchQuery('')}
                          className="mt-2 min-h-[44px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors"
                        >
                          {t.catalog.clearFilters}
                        </button>
                      )}
                    </div>
                  ) : viewMode === 'grade' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {filteredCollections.map(({ categoria, games }, index) => (
                        <Fragment key={categoria.id}>
                          <GridCollectionCard
                            categoria={categoria}
                            games={games}
                            onSelect={setSelectedCollectionId}
                          />
                          {NATIVE_ADS_ENABLED &&
                            nativeAdFeed &&
                            shouldRenderNativeAdAfterIndex(
                              index,
                              filteredCollections.length
                            ) && (
                              <NativeAdCard
                                feed={nativeAdFeed}
                                slotKey={`categories-ad-${index}`}
                              />
                            )}
                        </Fragment>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredCollections.map(({ categoria, games }, index) => (
                        <Fragment key={categoria.id}>
                          <ListCollectionCard
                            categoria={categoria}
                            games={games}
                            onSelect={setSelectedCollectionId}
                          />
                          {NATIVE_ADS_ENABLED &&
                            nativeAdFeed &&
                            shouldRenderNativeAdAfterIndex(
                              index,
                              filteredCollections.length
                            ) && (
                              <NativeAdCard
                                feed={nativeAdFeed}
                                slotKey={`categories-ad-${index}`}
                              />
                            )}
                        </Fragment>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* Tab: Apps (Apps recomendados configuráveis pelo Admin) */}
        {activeTab === 'apps' && (
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-5 h-5 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={appsSearchQuery}
                onChange={(e) => setAppsSearchQuery(e.target.value)}
                placeholder={t.apps.searchPlaceholder}
                aria-label={t.apps.searchPlaceholder}
                className="w-full h-12 pl-12 pr-11 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC] transition-colors"
              />
              {appsSearchQuery && (
                <button
                  type="button"
                  onClick={() => setAppsSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {appCategories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {['Todas', ...appCategories].map((cat) => {
                  const isSelected = selectedAppCategory === cat;
                  const label = cat === 'Todas' ? t.catalog.allCategories : cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedAppCategory(cat)}
                      className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#6366F1] purple:bg-[#9333EA] border-[#6366F1] purple:border-[#A855F7] text-white'
                          : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#374151] dark:text-[#D1D5DB] purple:text-[#DDD6FE] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                  {t.apps.allApps} ({filteredApps.length})
                </h2>
                {renderViewToggle()}
              </div>

              {appsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-26 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredApps.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-8 text-center space-y-2">
                  <Smartphone className="w-8 h-8 text-[#6366F1]/70 purple:text-[#C084FC]/80 mx-auto" />
                  <p className="text-sm font-medium text-[#111827] dark:text-white">
                    {appsSearchQuery.trim() || selectedAppCategory !== 'Todas'
                      ? t.apps.emptyFilter
                      : t.apps.emptyTitle}
                  </p>
                  {(appsSearchQuery.trim() ||
                    selectedAppCategory !== 'Todas') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppsSearchQuery('');
                        setSelectedAppCategory('Todas');
                      }}
                      className="mt-2 min-h-[44px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors"
                    >
                      {t.catalog.clearFilters}
                    </button>
                  )}
                </div>
              ) : viewMode === 'grade' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filteredApps.map((app, index) => (
                    <Fragment key={app.id}>
                      <GridAppCard
                        app={app}
                        onSelect={setSelectedApp}
                        onQuickOpen={(item) => {
                          recordItemView({
                            itemType: 'app',
                            itemId: String(item.id),
                            titulo: item.nome,
                            capaUrl: item.icone_url || null,
                            categoria: item.categoria || null,
                          });
                          void openAppLinkExternally(
                            item.link_url,
                            detectAppLinkType(item)
                          );
                        }}
                      />
                      {NATIVE_ADS_ENABLED &&
                        nativeAdFeed &&
                        shouldRenderNativeAdAfterIndex(
                          index,
                          filteredApps.length
                        ) && (
                          <NativeAdCard
                            feed={nativeAdFeed}
                            slotKey={`apps-ad-${index}`}
                          />
                        )}
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredApps.map((app, index) => (
                    <Fragment key={app.id}>
                      <ListAppCard
                        app={app}
                        onSelect={setSelectedApp}
                        onQuickOpen={(item) => {
                          recordItemView({
                            itemType: 'app',
                            itemId: String(item.id),
                            titulo: item.nome,
                            capaUrl: item.icone_url || null,
                            categoria: item.categoria || null,
                          });
                          void openAppLinkExternally(
                            item.link_url,
                            detectAppLinkType(item)
                          );
                        }}
                      />
                      {NATIVE_ADS_ENABLED &&
                        nativeAdFeed &&
                        shouldRenderNativeAdAfterIndex(
                          index,
                          filteredApps.length
                        ) && (
                          <NativeAdCard
                            feed={nativeAdFeed}
                            slotKey={`apps-ad-${index}`}
                          />
                        )}
                    </Fragment>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab: Favoritos & Minhas Coleções */}
        {activeTab === 'favoritos' && (
          <div className="space-y-8">
            <UserCollectionsSection
              user={communityUser}
              allGames={jogos}
              resolvedCollections={resolvedUserCollections}
              favorites={favorites}
              viewMode={viewMode}
              loadingCollections={loadingUserCollections}
              collectionsError={userCollectionsError}
              schemaMissing={userCollectionsSchemaMissing}
              selectedCollectionId={selectedUserCollectionId}
              onSelectCollectionId={setSelectedUserCollectionId}
              onToggleFavorite={toggleFavorite}
              onSelectGame={setSelectedGame}
              onRefreshCollections={refreshUserCollections}
              onCreateCollection={handleCreateUserCollection}
              onRenameCollection={handleRenameUserCollection}
              onUpdateCover={handleUpdateUserCollectionCover}
              onDeleteCollection={handleDeleteUserCollection}
              onAddGame={handleAddGameToUserCollection}
              onRemoveGame={handleRemoveGameFromUserCollection}
              renderViewToggle={renderViewToggle}
            />

            {!(
              communityUser &&
              selectedUserCollectionId &&
              resolvedUserCollections.some(
                (entry) => entry.colecao.id === selectedUserCollectionId
              )
            ) && (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                    {t.catalog.favorites} ({favoriteGames.length})
                  </h2>
                  {renderViewToggle()}
                </div>

                {renderGameList(favoriteGames, t.catalog.emptyFavorites)}
              </section>
            )}
          </div>
        )}

        {/* Tab: Histórico */}
        {activeTab === 'historico' && (
          <HistoryView
            viewEntries={viewHistory}
            downloadEntries={mergedDownloadHistory}
            loadingViews={loadingHistoryViews}
            loadingDownloads={loadingHistoryDownloads}
            loadingMoreViews={loadingMoreViews}
            loadingMoreDownloads={loadingMoreDownloads}
            hasMoreViews={hasMoreHistoryViews}
            hasMoreDownloads={hasMoreHistoryDownloads}
            syncError={historySyncError}
            onRetrySync={() => void loadCloudHistoryInitial(true)}
            onLoadMoreViews={() => void handleLoadMoreHistoryViews()}
            onLoadMoreDownloads={() => void handleLoadMoreHistoryDownloads()}
            onOpenViewEntry={handleOpenViewedItem}
            onOpenGameById={handleOpenHistoryGameById}
            onRemoveViewEntry={handleRemoveViewEntry}
            onRemoveDownloadEntry={handleRemoveDownloadEntry}
            onRetryDownload={handleRetryDownload}
            onClearHistory={handleClearHistoryScope}
          />
        )}

        {/* Tab: Configurações */}
        {activeTab === 'configuracoes' && (
          <section className="space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
              {t.settings.title}
            </h2>
            <SettingsView
              appVersion={installedAppVersion}
              discordUrl={discordUrl}
              discordLoadError={discordLoadError}
              favoritesCount={favorites.length}
              downloadsCount={downloadList.length}
              onCheckUpdatesNow={() => checkForUpdatesNow(true)}
              onClearCache={handleClearCache}
              onClearFavorites={handleClearFavorites}
              onOpenLegalDocument={(doc) => {
                setLegalReturnView(null);
                setActiveLegalView(doc);
              }}
              onOpenAccountDeletion={() => {
                setLegalReturnView(null);
                setActiveLegalView('delete-account');
              }}
            />
          </section>
        )}
      </div>

      {availableUpdate && (
        <UpdateModal
          update={availableUpdate}
          onUpdateNow={handleUpdateNow}
          onDismiss={() => setAvailableUpdate(null)}
        />
      )}

      {/* 5. Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navegação principal"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#1B1924]/95 purple:bg-[#20143A]/95 backdrop-blur-md border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] pb-safe"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-7 items-center h-16 px-0.5">
          {(
            [
              { id: 'inicio', label: t.nav.inicio, icon: Home },
              { id: 'jogos', label: t.nav.jogos, icon: Gamepad2 },
              { id: 'categoria', label: t.nav.categoria, icon: Layers },
              { id: 'apps', label: t.nav.apps, icon: Smartphone },
              { id: 'favoritos', label: t.nav.favoritos, icon: Heart },
              { id: 'historico', label: t.nav.historico, icon: History },
              { id: 'configuracoes', label: t.nav.configuracoes, icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'categoria') {
                    setSelectedCollectionId(null);
                  }
                  if (item.id === 'favoritos') {
                    setSelectedUserCollectionId(null);
                  }
                  setActiveTab(item.id);
                }}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl px-0.5 transition-colors ${
                  isActive
                    ? 'text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC]'
                    : 'text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-[17px] h-[17px] sm:w-5 sm:h-5 ${
                      isActive && item.id === 'favoritos'
                        ? 'fill-[#6366F1] dark:fill-[#8B5CF6] purple:fill-[#C084FC]'
                        : ''
                    }`}
                  />
                </div>
                <span className="text-[9px] sm:text-[10px] font-medium tracking-tight whitespace-nowrap truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
