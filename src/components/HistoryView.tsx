import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  History,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { copyTextToClipboard } from '../services/downloadEngine';
import {
  getHistoryTimeGroup,
  getRecordedDownloadStatus,
  matchesHistoryPeriodFilter,
} from '../services/userHistory';
import type {
  DownloadHistoryEntry,
  DownloadMethod,
  DownloadTask,
  HistoryPeriodFilter,
  HistoryTab,
  HistoryTimeGroup,
  ViewHistoryEntry,
} from '../types/game';
import { formatHistoryDateTime } from '../utils/formatters';
import {
  sanitizeDirectDownloadUrl,
  sanitizeP2PTorrentUrl,
} from '../utils/urlSecurity';
import { GameCover } from './GameCover';

interface HistoryViewProps {
  viewEntries: ViewHistoryEntry[];
  downloadEntries: DownloadHistoryEntry[];
  loadingViews: boolean;
  loadingDownloads: boolean;
  loadingMoreViews: boolean;
  loadingMoreDownloads: boolean;
  hasMoreViews: boolean;
  hasMoreDownloads: boolean;
  syncError: string | null;
  onRetrySync: () => void;
  onLoadMoreViews: () => void;
  onLoadMoreDownloads: () => void;
  onOpenViewEntry: (entry: ViewHistoryEntry) => boolean;
  onOpenGameById: (gameId: string) => boolean;
  onRemoveViewEntry: (entry: ViewHistoryEntry) => Promise<void> | void;
  onRemoveDownloadEntry: (entry: DownloadHistoryEntry) => Promise<void> | void;
  onRetryDownload: (task: DownloadTask, method: DownloadMethod) => void;
  onClearHistory: (scope: 'visualizacoes' | 'downloads' | 'all') => Promise<void>;
}

const TIME_GROUP_ORDER: HistoryTimeGroup[] = [
  'hoje',
  'ontem',
  'semana',
  'antigos',
];

export function HistoryView({
  viewEntries,
  downloadEntries,
  loadingViews,
  loadingDownloads,
  loadingMoreViews,
  loadingMoreDownloads,
  hasMoreViews,
  hasMoreDownloads,
  syncError,
  onRetrySync,
  onLoadMoreViews,
  onLoadMoreDownloads,
  onOpenViewEntry,
  onOpenGameById,
  onRemoveViewEntry,
  onRemoveDownloadEntry,
  onRetryDownload,
  onClearHistory,
}: HistoryViewProps) {
  const { t } = usePreferences();

  const [activeSubTab, setActiveSubTab] = useState<HistoryTab>('visualizacoes');
  const [periodFilter, setPeriodFilter] = useState<HistoryPeriodFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);
  const [unavailableHintId, setUnavailableHintId] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());

  const [showClearModal, setShowClearModal] = useState(false);
  const [clearingScope, setClearingScope] = useState<
    'visualizacoes' | 'downloads' | 'all' | null
  >(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredViews = useMemo(() => {
    return viewEntries.filter((item) => {
      if (!matchesHistoryPeriodFilter(item.viewedAt, periodFilter)) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.titulo.toLowerCase().includes(normalizedQuery) ||
        (item.categoria && item.categoria.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [viewEntries, periodFilter, normalizedQuery]);

  const groupedViews = useMemo(() => {
    const groups: Record<HistoryTimeGroup, ViewHistoryEntry[]> = {
      hoje: [],
      ontem: [],
      semana: [],
      antigos: [],
    };
    const now = new Date();
    for (const item of filteredViews) {
      const grp = getHistoryTimeGroup(item.viewedAt, now);
      groups[grp].push(item);
    }
    return TIME_GROUP_ORDER.map((group) => ({
      group,
      items: groups[group],
    })).filter((section) => section.items.length > 0);
  }, [filteredViews]);

  const filteredDownloads = useMemo(() => {
    return downloadEntries.filter((item) => {
      if (!matchesHistoryPeriodFilter(item.downloadedAt, periodFilter)) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.titulo.toLowerCase().includes(normalizedQuery) ||
        item.arquivoNome.toLowerCase().includes(normalizedQuery) ||
        (item.versao && item.versao.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [downloadEntries, periodFilter, normalizedQuery]);

  const groupLabels: Record<HistoryTimeGroup, string> = {
    hoje: t.history.groupToday,
    ontem: t.history.groupYesterday,
    semana: t.history.groupWeek,
    antigos: t.history.groupOlder,
  };

  const isLoadingCurrent =
    activeSubTab === 'visualizacoes' ? loadingViews : loadingDownloads;

  const totalCurrentTab =
    activeSubTab === 'visualizacoes'
      ? viewEntries.length
      : downloadEntries.length;

  const filteredCurrentCount =
    activeSubTab === 'visualizacoes'
      ? filteredViews.length
      : filteredDownloads.length;

  const totalAllRecords = viewEntries.length + downloadEntries.length;
  const hasAnyFilterActive =
    periodFilter !== 'todos' || normalizedQuery.length > 0;

  const handleCopyMagnet = async (torrentUrl: string, taskId: string) => {
    const ok = await copyTextToClipboard(torrentUrl);
    if (!ok) return;
    setCopiedTaskId(taskId);
    setTimeout(() => {
      setCopiedTaskId((prev) => (prev === taskId ? null : prev));
    }, 2000);
  };

  const handleTriggerOpenView = (entry: ViewHistoryEntry) => {
    const opened = onOpenViewEntry(entry);
    if (!opened) {
      setUnavailableHintId(entry.id);
      setTimeout(() => {
        setUnavailableHintId((prev) => (prev === entry.id ? null : prev));
      }, 2600);
    }
  };

  const handleRemoveView = async (entry: ViewHistoryEntry) => {
    const key = `v:${entry.itemType}:${entry.itemId}`;
    setRemovingIds((prev) => new Set(prev).add(key));
    try {
      await onRemoveViewEntry(entry);
    } finally {
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleRemoveDownload = async (entry: DownloadHistoryEntry) => {
    const key = `d:${entry.taskId}`;
    setRemovingIds((prev) => new Set(prev).add(key));
    try {
      await onRemoveDownloadEntry(entry);
    } finally {
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleConfirmClear = async (
    scope: 'visualizacoes' | 'downloads' | 'all'
  ) => {
    setClearingScope(scope);
    try {
      await onClearHistory(scope);
      setShowClearModal(false);
    } finally {
      setClearingScope(null);
    }
  };

  const resetFilters = () => {
    setPeriodFilter('todos');
    setSearchQuery('');
  };

  return (
    <section className="space-y-4">
      {/* Main container surface matching DroidPort Store dark/light/purple theme */}
      <div className="rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-4 sm:p-6 space-y-5">
        {/* 1. Header */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827] dark:text-white text-balance">
            {t.history.title}
          </h2>
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-center text-[#111827] dark:text-white shrink-0"
          >
            <History className="w-5 h-5" />
          </div>
        </div>

        {/* 2. Segmented Sub-tabs: Visualizações | Downloads */}
        <div
          role="tablist"
          aria-label={t.history.title}
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]"
        >
          {(
            [
              {
                id: 'visualizacoes',
                label: t.history.tabsViews,
                count: viewEntries.length,
              },
              {
                id: 'downloads',
                label: t.history.tabsDownloads,
                count: downloadEntries.length,
              },
            ] as const
          ).map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-white dark:bg-[#232030] purple:bg-[#2E1D52] text-[#111827] dark:text-white shadow-sm'
                    : 'text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`text-xs font-mono-nums ${
                      isActive
                        ? 'text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE]'
                        : 'text-[#525866]/80 dark:text-[#9CA3AF]/80 purple:text-[#C4B5FD]/80'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3. Search by name */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            aria-label={t.history.searchPlaceholder}
            className="w-full h-11 pl-10 pr-10 rounded-2xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 4. Recent Activity sub-header + Period Filters */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
            <span className="font-semibold tracking-wide">
              {t.history.recentActivity}
            </span>
            <span>{t.history.filterLabel}</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'todos', label: t.history.filterAll },
                { id: 'hoje', label: t.history.filterToday },
                { id: 'semana', label: t.history.filterWeek },
              ] as const
            ).map((opt) => {
              const isSelected = periodFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriodFilter(opt.id)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#6366F1]/14 dark:bg-[#2A2738] purple:bg-[#392466] text-[#4F46E5] dark:text-white border border-[#6366F1]/40 dark:border-[#3F3B54] purple:border-[#A855F7]/60'
                      : 'bg-transparent text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white hover:bg-[#F4F5F9] dark:hover:bg-[#0F0E13]/70 purple:hover:bg-[#170E2B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional non-blocking cloud sync error banner */}
        {syncError && (
          <div className="rounded-2xl bg-rose-500/8 border border-rose-500/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {t.history.syncErrorBanner}
            </p>
            <button
              type="button"
              onClick={onRetrySync}
              className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#0F0E13] border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-300 inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.history.retrySync}</span>
            </button>
          </div>
        )}

        {/* 5. Active Tab Content */}
        {isLoadingCurrent && totalCurrentTab === 0 ? (
          <div className="space-y-3 pt-1">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-22 rounded-2xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
              />
            ))}
          </div>
        ) : activeSubTab === 'visualizacoes' ? (
          filteredViews.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-center mx-auto text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#111827] dark:text-white">
                {hasAnyFilterActive
                  ? t.history.emptyFilteredTitle
                  : t.history.emptyViewsTitle}
              </h3>
              <p className="text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] max-w-sm mx-auto">
                {hasAnyFilterActive
                  ? t.history.emptyFilteredDescription
                  : t.history.emptyViewsDescription}
              </p>
              {hasAnyFilterActive && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 min-h-[42px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE] hover:border-[#6366F1]/50 transition-colors"
                >
                  {t.history.clearFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-5 pt-1">
              {groupedViews.map(({ group, items }) => (
                <div key={group} className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] px-0.5">
                    {groupLabels[group]}
                  </h3>

                  <div className="divide-y divide-[#E2E4EC] dark:divide-[#2A2738] purple:divide-[#392466]">
                    {items.map((entry) => {
                      const rowKey = `${entry.itemType}:${entry.itemId}`;
                      const isRemoving = removingIds.has(`v:${rowKey}`);
                      const formattedTime = formatHistoryDateTime(entry.viewedAt);
                      const typeLabel =
                        entry.itemType === 'app'
                          ? t.history.typeApp
                          : t.history.typeGame;

                      return (
                        <article
                          key={rowKey}
                          onClick={() => handleTriggerOpenView(entry)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleTriggerOpenView(entry);
                            }
                          }}
                          className={`group py-3 first:pt-1 last:pb-1 flex items-center gap-3.5 cursor-pointer transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] rounded-xl ${
                            isRemoving ? 'opacity-50 pointer-events-none' : ''
                          }`}
                        >
                          {/* Consistent Cover */}
                          <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl overflow-hidden bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
                            {entry.capaUrl ? (
                              <GameCover
                                src={entry.capaUrl}
                                alt={entry.titulo}
                                className="w-full h-full transition-transform duration-200 group-hover:scale-[1.03]"
                              />
                            ) : entry.itemType === 'app' ? (
                              <div className="w-full h-full flex items-center justify-center text-[#6366F1]/75 purple:text-[#C084FC]/85">
                                <Smartphone className="w-7 h-7" />
                              </div>
                            ) : (
                              <GameCover
                                src={null}
                                alt={entry.titulo}
                                className="w-full h-full"
                              />
                            )}
                          </div>

                          {/* Details */}
                          <div className="flex-1 min-w-0 space-y-1">
                            <h4 className="text-sm sm:text-base font-bold text-[#111827] dark:text-white leading-snug truncate group-hover:text-[#6366F1] dark:group-hover:text-[#A5B4FC] purple:group-hover:text-[#D8B4FE] transition-colors">
                              {entry.titulo}
                            </h4>

                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                              <span className="font-medium text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE]">
                                {typeLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-nums">
                                {formattedTime}
                              </span>
                            </div>

                            {unavailableHintId === entry.id && (
                              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                {t.history.unavailableInCatalog}
                              </p>
                            )}
                          </div>

                          {/* Individual remove + open chevron */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRemoveView(entry);
                              }}
                              aria-label={`${t.history.removeEntryLabel}: ${entry.titulo}`}
                              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-rose-500 hover:bg-[#F4F5F9] dark:hover:bg-[#0F0E13] purple:hover:bg-[#170E2B] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <span
                              aria-label={t.history.openItemLabel}
                              className="w-8 h-10 flex items-center justify-center text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] group-hover:translate-x-0.5 transition-transform"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}

              {hasMoreViews && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMoreViews}
                    onClick={onLoadMoreViews}
                    className="min-h-[42px] px-5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 text-xs font-semibold text-[#111827] dark:text-white disabled:opacity-60 transition-colors"
                  >
                    {loadingMoreViews ? t.history.loadingMore : t.history.loadMore}
                  </button>
                </div>
              )}
            </div>
          )
        ) : filteredDownloads.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-center mx-auto text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#111827] dark:text-white">
              {hasAnyFilterActive
                ? t.history.emptyFilteredTitle
                : t.history.emptyTitle}
            </h3>
            <p className="text-sm text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] max-w-sm mx-auto">
              {hasAnyFilterActive
                ? t.history.emptyFilteredDescription
                : t.history.emptyDescription}
            </p>
            {hasAnyFilterActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 min-h-[42px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#A5B4FC] purple:text-[#D8B4FE] hover:border-[#6366F1]/50 transition-colors"
              >
                {t.history.clearFilters}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="divide-y divide-[#E2E4EC] dark:divide-[#2A2738] purple:divide-[#392466]">
              {filteredDownloads.map((entry) => {
                const isRemoving = removingIds.has(`d:${entry.taskId}`);
                const startedAt = formatHistoryDateTime(entry.downloadedAt);
                const directUrl = sanitizeDirectDownloadUrl(entry.webseedUrl) || '';
                const torrentUrl = sanitizeP2PTorrentUrl(entry.torrentUrl) || '';
                const methodLabel =
                  entry.method === 'p2p' ? t.history.p2p : t.history.direct;
                const recordedStatus = getRecordedDownloadStatus(entry);

                const statusText =
                  recordedStatus.kind === 'error'
                    ? t.history.statusFailed
                    : recordedStatus.kind === 'cancelled'
                    ? t.history.statusCancelled
                    : recordedStatus.kind === 'redirected_browser'
                    ? t.history.statusRedirectedBrowser
                    : recordedStatus.kind === 'sent_p2p'
                    ? t.history.statusSentP2P
                    : recordedStatus.kind === 'paused'
                    ? t.history.statusPaused
                    : recordedStatus.kind === 'started'
                    ? t.history.statusStarted
                    : '';

                const fileMetaParts = [
                  entry.versao?.trim(),
                  entry.tamanho?.trim(),
                ].filter((p): p is string => Boolean(p));

                const retryTask: DownloadTask | undefined =
                  entry.sourceTask ||
                  (directUrl || torrentUrl
                    ? {
                        taskId: entry.taskId,
                        gameId: entry.itemId,
                        titulo: entry.titulo,
                        arquivoNome: entry.arquivoNome,
                        capa_url: entry.capaUrl || '',
                        versao: entry.versao || '',
                        tamanho: entry.tamanho || '',
                        torrent_url: torrentUrl || null,
                        webseed_url: directUrl || null,
                        status: entry.status,
                        mode: entry.mode,
                        method: entry.method,
                        progress: 0,
                        downloadedBytes: 0,
                        totalBytes: 0,
                        speedBytesPerSec: 0,
                        peers: 0,
                        fileName: entry.fileName || entry.arquivoNome,
                        initiatedAt: entry.downloadedAt,
                        updatedAt: entry.downloadedAt,
                      }
                    : undefined);

                return (
                  <article
                    key={entry.taskId}
                    className={`py-3.5 first:pt-1 last:pb-1 space-y-3 transition-opacity ${
                      isRemoving ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenGameById(entry.itemId)}
                        aria-label={`${t.history.openItemLabel}: ${entry.titulo}`}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                      >
                        <GameCover
                          src={entry.capaUrl}
                          alt={entry.titulo}
                          className="w-full h-full"
                        />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenGameById(entry.itemId)}
                              className="text-left max-w-full group"
                            >
                              <h4 className="text-sm sm:text-base font-bold text-[#111827] dark:text-white truncate group-hover:text-[#6366F1] dark:group-hover:text-[#A5B4FC] purple:group-hover:text-[#D8B4FE] transition-colors">
                                {entry.titulo}
                              </h4>
                            </button>
                            <p className="text-xs font-medium text-[#4F46E5] dark:text-[#A5B4FC] purple:text-[#D8B4FE] truncate">
                              {entry.arquivoNome}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleRemoveDownload(entry)}
                            aria-label={`${t.history.removeEntryLabel}: ${entry.arquivoNome}`}
                            className="min-w-[40px] min-h-[40px] -mt-1 -mr-1 flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-rose-500 hover:bg-[#F4F5F9] dark:hover:bg-[#0F0E13] purple:hover:bg-[#170E2B] transition-colors shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {fileMetaParts.length > 0 && (
                          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] font-mono-nums mt-0.5">
                            {fileMetaParts.join(' · ')}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] mt-1">
                          <span className="font-semibold text-[#111827] dark:text-[#E5E7EB]">
                            {methodLabel}
                          </span>
                          {startedAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-nums">{startedAt}</span>
                            </>
                          )}
                          {statusText && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  recordedStatus.kind === 'error'
                                    ? 'text-rose-500 dark:text-rose-400 font-medium'
                                    : ''
                                }
                              >
                                {statusText}
                              </span>
                            </>
                          )}
                        </div>

                        {recordedStatus.kind === 'error' &&
                          recordedStatus.errorMessage && (
                            <p className="text-[11px] text-rose-500 dark:text-rose-400 mt-1">
                              {recordedStatus.errorMessage}
                            </p>
                          )}
                      </div>
                    </div>

                    {retryTask && (directUrl || torrentUrl) && (
                      <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-[78px]">
                        {directUrl && (
                          <button
                            type="button"
                            onClick={() => onRetryDownload(retryTask, 'direct')}
                            className="min-h-[40px] px-3.5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 text-[#111827] dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.history.direct}</span>
                          </button>
                        )}

                        {torrentUrl && (
                          <button
                            type="button"
                            onClick={() => onRetryDownload(retryTask, 'p2p')}
                            className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] hover:from-[#5558E6] hover:to-[#7C4DFF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-[#6366F1]/25 purple:shadow-[#9333EA]/30 active:scale-[0.98] transition-all"
                          >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.history.p2p}</span>
                          </button>
                        )}

                        {torrentUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyMagnet(torrentUrl, entry.taskId)
                            }
                            className="min-h-[40px] px-3 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 text-xs font-semibold text-[#525866] dark:text-[#D1D5DB] purple:text-[#DDD6FE] hover:text-[#111827] dark:hover:text-white inline-flex items-center gap-1.5 transition-colors"
                          >
                            {copiedTaskId === entry.taskId ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {t.details.copied}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
                                <span>{t.history.copyMagnet}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {hasMoreDownloads && (
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  disabled={loadingMoreDownloads}
                  onClick={onLoadMoreDownloads}
                  className="min-h-[42px] px-5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 text-xs font-semibold text-[#111827] dark:text-white disabled:opacity-60 transition-colors"
                >
                  {loadingMoreDownloads
                    ? t.history.loadingMore
                    : t.history.loadMore}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 6. Footer action row: count + Limpar histórico */}
        <div className="pt-3 border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-between gap-3">
          <span className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] font-mono-nums">
            {filteredCurrentCount}{' '}
            {filteredCurrentCount === 1
              ? t.history.recordSingular
              : t.history.recordPlural}
          </span>

          {totalAllRecords > 0 && (
            <button
              type="button"
              onClick={() => setShowClearModal(true)}
              className="min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
            >
              {t.history.clearHistory}
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal before clearing history */}
      {showClearModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !clearingScope && setShowClearModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-history-modal-title"
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center text-rose-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="clear-history-modal-title"
                  className="text-base font-extrabold text-[#111827] dark:text-white"
                >
                  {t.history.clearModalTitle}
                </h3>
                <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                  {activeSubTab === 'visualizacoes' && downloadEntries.length > 0
                    ? t.history.clearModalDescViews
                    : activeSubTab === 'downloads' && viewEntries.length > 0
                    ? t.history.clearModalDescDownloads
                    : t.history.clearModalDescAll}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {totalCurrentTab > 0 &&
                viewEntries.length > 0 &&
                downloadEntries.length > 0 && (
                  <button
                    type="button"
                    disabled={Boolean(clearingScope)}
                    onClick={() => void handleConfirmClear(activeSubTab)}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-rose-500/40 text-xs font-bold text-[#111827] dark:text-white disabled:opacity-60 transition-colors"
                  >
                    {t.history.clearCurrentTabAction} (
                    {activeSubTab === 'visualizacoes'
                      ? t.history.tabsViews
                      : t.history.tabsDownloads}
                    )
                  </button>
                )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(clearingScope)}
                  onClick={() => setShowClearModal(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] disabled:opacity-60"
                >
                  {t.history.cancelAction}
                </button>
                <button
                  type="button"
                  disabled={Boolean(clearingScope)}
                  onClick={() => void handleConfirmClear('all')}
                  className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60 transition-colors"
                >
                  {t.history.clearAllAction}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
