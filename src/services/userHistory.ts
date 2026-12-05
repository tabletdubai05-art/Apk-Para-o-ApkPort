import { communitySupabase } from '../lib/communitySupabase';
import type {
  DownloadHistoryEntry,
  DownloadMethod,
  DownloadMode,
  DownloadStatus,
  DownloadTask,
  HistoryItemKind,
  HistoryPeriodFilter,
  HistoryTimeGroup,
  ViewHistoryEntry,
} from '../types/game';
import {
  dedupeInFlight,
  formatFriendlySupabaseError,
  withRetryOnTransientError,
} from '../utils/supabaseResilience';
import {
  sanitizeDirectDownloadUrl,
  sanitizeImageUrl,
  sanitizeP2PTorrentUrl,
} from '../utils/urlSecurity';

export const HISTORY_PAGE_SIZE = 30;
export const MAX_LOCAL_VIEW_HISTORY = 120;
const VIEW_HISTORY_STORAGE_PREFIX = 'droidport_view_history_v1_';

export class MissingHistorySchemaError extends Error {
  constructor(message?: string) {
    super(
      message ||
        'As tabelas de histórico pessoal ainda não foram aplicadas no Supabase.'
    );
    this.name = 'MissingHistorySchemaError';
  }
}

export function isMissingHistoryTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as Record<string, unknown>;
  const code = typeof rec.code === 'string' ? rec.code : '';
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('usuario_historico_') &&
      (msg.includes('does not exist') || msg.includes('schema cache')))
  );
}

export function getViewHistoryStorageKey(userId?: string | null): string {
  const cleanId = typeof userId === 'string' ? userId.trim() : '';
  return `${VIEW_HISTORY_STORAGE_PREFIX}${cleanId ? `u_${cleanId}` : 'guest'}`;
}

export function sanitizeHistoryText(
  raw: unknown,
  maxLength = 200
): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeCloudCapaUrl(rawUrl: unknown): string | null {
  const safe = sanitizeImageUrl(rawUrl);
  if (!safe || safe.length > 2048) return null;
  return safe;
}

function getLocalDayBoundaries(now = new Date()): {
  startOfToday: number;
  startOfYesterday: number;
  startOfWeekWindow: number;
} {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfToday = today.getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  return {
    startOfToday,
    startOfYesterday: startOfToday - dayMs,
    startOfWeekWindow: startOfToday - 6 * dayMs,
  };
}

export function getHistoryTimeGroup(
  timestamp: number,
  now = new Date()
): HistoryTimeGroup {
  if (!timestamp || Number.isNaN(timestamp)) return 'antigos';
  const { startOfToday, startOfYesterday, startOfWeekWindow } =
    getLocalDayBoundaries(now);
  if (timestamp >= startOfToday) return 'hoje';
  if (timestamp >= startOfYesterday) return 'ontem';
  if (timestamp >= startOfWeekWindow) return 'semana';
  return 'antigos';
}

export function matchesHistoryPeriodFilter(
  timestamp: number,
  filter: HistoryPeriodFilter,
  now = new Date()
): boolean {
  if (filter === 'todos') return true;
  if (!timestamp || Number.isNaN(timestamp)) return false;
  const { startOfToday, startOfWeekWindow } = getLocalDayBoundaries(now);
  if (filter === 'hoje') {
    return timestamp >= startOfToday;
  }
  return timestamp >= startOfWeekWindow;
}

export function sortAndDedupeViewHistory(
  entries: ViewHistoryEntry[],
  limit = MAX_LOCAL_VIEW_HISTORY
): ViewHistoryEntry[] {
  const byKey = new Map<string, ViewHistoryEntry>();
  for (const item of entries) {
    const cleanId = sanitizeHistoryText(item.itemId, 120);
    const cleanTitle = sanitizeHistoryText(item.titulo, 200);
    if (!cleanId || !cleanTitle) continue;
    const itemType: HistoryItemKind = item.itemType === 'app' ? 'app' : 'jogo';
    const key = `${itemType}::${cleanId}`;
    const existing = byKey.get(key);
    const viewedAt = Number.isFinite(item.viewedAt) ? item.viewedAt : 0;

    if (!existing || viewedAt >= existing.viewedAt) {
      byKey.set(key, {
        id: item.id || key,
        itemType,
        itemId: cleanId,
        titulo: cleanTitle,
        capaUrl: sanitizeImageUrl(item.capaUrl) || null,
        categoria: sanitizeHistoryText(item.categoria, 140) || null,
        viewedAt,
      });
    }
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.viewedAt - a.viewedAt)
    .slice(0, limit);
}

export function upsertLocalViewHistory(
  current: ViewHistoryEntry[],
  incoming: Omit<ViewHistoryEntry, 'id'> & { id?: string }
): ViewHistoryEntry[] {
  const cleanId = sanitizeHistoryText(incoming.itemId, 120);
  const cleanTitle = sanitizeHistoryText(incoming.titulo, 200);
  if (!cleanId || !cleanTitle) return current;

  const itemType: HistoryItemKind = incoming.itemType === 'app' ? 'app' : 'jogo';
  const key = `${itemType}::${cleanId}`;
  const normalized: ViewHistoryEntry = {
    id: incoming.id || key,
    itemType,
    itemId: cleanId,
    titulo: cleanTitle,
    capaUrl: sanitizeImageUrl(incoming.capaUrl) || null,
    categoria: sanitizeHistoryText(incoming.categoria, 140) || null,
    viewedAt: Number.isFinite(incoming.viewedAt) ? incoming.viewedAt : Date.now(),
  };

  return sortAndDedupeViewHistory([
    normalized,
    ...current.filter(
      (item) => !(item.itemType === itemType && item.itemId === cleanId)
    ),
  ]);
}

export function loadLocalViewHistory(userId?: string | null): ViewHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getViewHistoryStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const normalized: ViewHistoryEntry[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== 'object') continue;
      const rec = row as Record<string, unknown>;
      const itemId = sanitizeHistoryText(rec.itemId, 120);
      const titulo = sanitizeHistoryText(rec.titulo, 200);
      const viewedAt =
        typeof rec.viewedAt === 'number' && Number.isFinite(rec.viewedAt)
          ? rec.viewedAt
          : 0;
      if (!itemId || !titulo || viewedAt <= 0) continue;
      const itemType: HistoryItemKind = rec.itemType === 'app' ? 'app' : 'jogo';
      normalized.push({
        id:
          typeof rec.id === 'string' && rec.id.trim()
            ? rec.id
            : `${itemType}::${itemId}`,
        itemType,
        itemId,
        titulo,
        capaUrl: sanitizeImageUrl(rec.capaUrl) || null,
        categoria: sanitizeHistoryText(rec.categoria, 140) || null,
        viewedAt,
      });
    }
    return sortAndDedupeViewHistory(normalized);
  } catch {
    return [];
  }
}

export function saveLocalViewHistory(
  userId: string | null | undefined,
  entries: ViewHistoryEntry[]
): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = sortAndDedupeViewHistory(entries);
    window.localStorage.setItem(
      getViewHistoryStorageKey(userId),
      JSON.stringify(cleaned)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalViewHistory(userId?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getViewHistoryStorageKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function downloadTaskToHistoryEntry(
  task: DownloadTask
): DownloadHistoryEntry {
  const method: DownloadMethod =
    task.method === 'p2p' || task.mode === 'p2p-intent' ? 'p2p' : 'direct';
  const downloadedAt = task.initiatedAt ?? task.updatedAt;

  return {
    id: task.taskId,
    taskId: task.taskId,
    itemType: 'jogo',
    itemId: String(task.gameId),
    titulo: sanitizeHistoryText(task.titulo, 200) || 'Jogo',
    capaUrl: sanitizeImageUrl(task.capa_url) || null,
    arquivoNome:
      sanitizeHistoryText(task.arquivoNome || task.fileName, 240) || 'Arquivo',
    fileName: sanitizeHistoryText(task.fileName, 240) || 'arquivo',
    versao: sanitizeHistoryText(task.versao, 60) || null,
    tamanho: sanitizeHistoryText(task.tamanho, 60) || null,
    method,
    mode: task.mode,
    status: task.status,
    errorMessage: sanitizeHistoryText(task.errorMessage, 240) || null,
    webseedUrl: sanitizeDirectDownloadUrl(task.webseed_url) || null,
    torrentUrl: sanitizeP2PTorrentUrl(task.torrent_url) || null,
    downloadedAt: Number.isFinite(downloadedAt) ? downloadedAt : Date.now(),
    sourceTask: task,
  };
}

export function mergeDownloadHistoryEntries(
  cloudEntries: DownloadHistoryEntry[],
  localTasks: DownloadTask[],
  activeUserId?: string | null
): DownloadHistoryEntry[] {
  const byTaskId = new Map<string, DownloadHistoryEntry>();

  for (const task of localTasks) {
    if (activeUserId !== undefined) {
      if (activeUserId) {
        if (task.userId && task.userId !== activeUserId) continue;
      } else if (task.userId) {
        continue;
      }
    }
    const localEntry = downloadTaskToHistoryEntry(task);
    byTaskId.set(localEntry.taskId, localEntry);
  }

  for (const cloud of cloudEntries) {
    const existing = byTaskId.get(cloud.taskId);
    if (!existing) {
      const rebuiltTask: DownloadTask | undefined =
        cloud.webseedUrl || cloud.torrentUrl
          ? {
              taskId: cloud.taskId,
              gameId: cloud.itemId,
              titulo: cloud.titulo,
              arquivoNome: cloud.arquivoNome,
              capa_url: cloud.capaUrl || '',
              versao: cloud.versao || '',
              tamanho: cloud.tamanho || '',
              torrent_url: cloud.torrentUrl ?? null,
              webseed_url: cloud.webseedUrl ?? null,
              status: cloud.status,
              mode: cloud.mode,
              method: cloud.method,
              progress: 0,
              downloadedBytes: 0,
              totalBytes: 0,
              speedBytesPerSec: 0,
              peers: 0,
              fileName: cloud.fileName || cloud.arquivoNome,
              errorMessage: cloud.errorMessage ?? undefined,
              initiatedAt: cloud.downloadedAt,
              updatedAt: cloud.downloadedAt,
            }
          : undefined;

      byTaskId.set(cloud.taskId, {
        ...cloud,
        sourceTask: rebuiltTask,
      });
    } else if (cloud.downloadedAt > existing.downloadedAt) {
      byTaskId.set(cloud.taskId, {
        ...cloud,
        sourceTask: existing.sourceTask,
      });
    }
  }

  return Array.from(byTaskId.values()).sort(
    (a, b) => b.downloadedAt - a.downloadedAt
  );
}

export type RecordedDownloadStatusKind =
  | 'error'
  | 'cancelled'
  | 'redirected_browser'
  | 'sent_p2p'
  | 'paused'
  | 'started'
  | 'none';

/**
 * Retorna exclusivamente o status real registrado pelo aplicativo.
 * Nunca inventa "Download concluído" para links enviados ao navegador do sistema ou LibreTorrent.
 */
export function getRecordedDownloadStatus(entry: DownloadHistoryEntry): {
  kind: RecordedDownloadStatusKind;
  errorMessage?: string | null;
} {
  if (entry.status === 'error') {
    return {
      kind: 'error',
      errorMessage: entry.errorMessage || null,
    };
  }
  if (entry.status === 'cancelled') {
    return { kind: 'cancelled' };
  }
  if (entry.mode === 'system-browser') {
    return { kind: 'redirected_browser' };
  }
  if (entry.mode === 'p2p-intent') {
    return { kind: 'sent_p2p' };
  }
  if (entry.status === 'paused') {
    return { kind: 'paused' };
  }
  if (entry.status === 'starting' || entry.status === 'downloading') {
    return { kind: 'started' };
  }
  return { kind: 'none' };
}

interface CloudViewRow {
  id: string;
  user_id: string;
  item_tipo: string;
  item_id: string;
  titulo: string;
  capa_url?: string | null;
  categoria?: string | null;
  visualizado_em: string;
}

interface CloudDownloadRow {
  id: string;
  user_id: string;
  task_id: string;
  item_tipo: string;
  item_id: string;
  titulo: string;
  capa_url?: string | null;
  arquivo_nome: string;
  file_name?: string | null;
  versao?: string | null;
  tamanho?: string | null;
  metodo: string;
  modo: string;
  status: string;
  error_message?: string | null;
  webseed_url?: string | null;
  torrent_url?: string | null;
  baixado_em: string;
}

function mapCloudViewRow(row: CloudViewRow): ViewHistoryEntry | null {
  const itemId = sanitizeHistoryText(row.item_id, 120);
  const titulo = sanitizeHistoryText(row.titulo, 200);
  const viewedAt = Date.parse(row.visualizado_em);
  if (!itemId || !titulo || Number.isNaN(viewedAt)) return null;

  return {
    id: row.id,
    itemType: row.item_tipo === 'app' ? 'app' : 'jogo',
    itemId,
    titulo,
    capaUrl: sanitizeImageUrl(row.capa_url) || null,
    categoria: sanitizeHistoryText(row.categoria, 140) || null,
    viewedAt,
  };
}

function mapCloudDownloadRow(row: CloudDownloadRow): DownloadHistoryEntry | null {
  const taskId = sanitizeHistoryText(row.task_id, 240);
  const itemId = sanitizeHistoryText(row.item_id, 120);
  const titulo = sanitizeHistoryText(row.titulo, 200);
  const downloadedAt = Date.parse(row.baixado_em);
  if (!taskId || !itemId || !titulo || Number.isNaN(downloadedAt)) return null;

  const method: DownloadMethod = row.metodo === 'p2p' ? 'p2p' : 'direct';
  const allowedModes: DownloadMode[] = [
    'webtorrent',
    'http-fallback',
    'system-browser',
    'p2p-intent',
  ];
  const mode: DownloadMode = allowedModes.includes(row.modo as DownloadMode)
    ? (row.modo as DownloadMode)
    : method === 'p2p'
    ? 'p2p-intent'
    : 'system-browser';

  const allowedStatuses: DownloadStatus[] = [
    'starting',
    'downloading',
    'paused',
    'completed',
    'error',
    'cancelled',
  ];
  const status: DownloadStatus = allowedStatuses.includes(
    row.status as DownloadStatus
  )
    ? (row.status as DownloadStatus)
    : 'completed';

  return {
    id: row.id,
    taskId,
    itemType: row.item_tipo === 'app' ? 'app' : 'jogo',
    itemId,
    titulo,
    capaUrl: sanitizeImageUrl(row.capa_url) || null,
    arquivoNome:
      sanitizeHistoryText(row.arquivo_nome, 240) ||
      sanitizeHistoryText(row.file_name, 240) ||
      'Arquivo',
    fileName: sanitizeHistoryText(row.file_name, 240) || 'arquivo',
    versao: sanitizeHistoryText(row.versao, 60) || null,
    tamanho: sanitizeHistoryText(row.tamanho, 60) || null,
    method,
    mode,
    status,
    errorMessage: sanitizeHistoryText(row.error_message, 240) || null,
    webseedUrl: sanitizeDirectDownloadUrl(row.webseed_url) || null,
    torrentUrl: sanitizeP2PTorrentUrl(row.torrent_url) || null,
    downloadedAt,
  };
}

export async function fetchViewHistoryPage(
  userId: string,
  offset = 0,
  pageSize = HISTORY_PAGE_SIZE
): Promise<{ entries: ViewHistoryEntry[]; hasMore: boolean }> {
  if (!userId) return { entries: [], hasMore: false };

  return dedupeInFlight(`history:views:${userId}:${offset}:${pageSize}`, () =>
    withRetryOnTransientError(async () => {
      const { data, error } = await communitySupabase
        .from('usuario_historico_visualizacoes')
        .select(
          'id, user_id, item_tipo, item_id, titulo, capa_url, categoria, visualizado_em'
        )
        .eq('user_id', userId)
        .order('visualizado_em', { ascending: false })
        .range(offset, offset + pageSize);

      if (error) {
        if (isMissingHistoryTableError(error)) {
          throw new MissingHistorySchemaError();
        }
        throw new Error(
          formatFriendlySupabaseError(
            error,
            'Não foi possível carregar o histórico de visualizações.'
          )
        );
      }

      const rows = (data as CloudViewRow[]) || [];
      const hasMore = rows.length > pageSize;
      const sliced = hasMore ? rows.slice(0, pageSize) : rows;
      const entries = sliced
        .map(mapCloudViewRow)
        .filter((item): item is ViewHistoryEntry => item !== null);

      return { entries, hasMore };
    })
  );
}

export async function fetchDownloadHistoryPage(
  userId: string,
  offset = 0,
  pageSize = HISTORY_PAGE_SIZE
): Promise<{ entries: DownloadHistoryEntry[]; hasMore: boolean }> {
  if (!userId) return { entries: [], hasMore: false };

  return dedupeInFlight(`history:downloads:${userId}:${offset}:${pageSize}`, () =>
    withRetryOnTransientError(async () => {
      const { data, error } = await communitySupabase
        .from('usuario_historico_downloads')
        .select(
          'id, user_id, task_id, item_tipo, item_id, titulo, capa_url, arquivo_nome, file_name, versao, tamanho, metodo, modo, status, error_message, webseed_url, torrent_url, baixado_em'
        )
        .eq('user_id', userId)
        .order('baixado_em', { ascending: false })
        .range(offset, offset + pageSize);

      if (error) {
        if (isMissingHistoryTableError(error)) {
          throw new MissingHistorySchemaError();
        }
        throw new Error(
          formatFriendlySupabaseError(
            error,
            'Não foi possível carregar o histórico de downloads.'
          )
        );
      }

      const rows = (data as CloudDownloadRow[]) || [];
      const hasMore = rows.length > pageSize;
      const sliced = hasMore ? rows.slice(0, pageSize) : rows;
      const entries = sliced
        .map(mapCloudDownloadRow)
        .filter((item): item is DownloadHistoryEntry => item !== null);

      return { entries, hasMore };
    })
  );
}

export async function upsertCloudViewHistory(
  userId: string,
  entry: Omit<ViewHistoryEntry, 'id'>
): Promise<ViewHistoryEntry | null> {
  if (!userId) return null;

  const cleanId = sanitizeHistoryText(entry.itemId, 120);
  const cleanTitle = sanitizeHistoryText(entry.titulo, 200);
  if (!cleanId || !cleanTitle) return null;

  return withRetryOnTransientError(async () => {
    const { data, error } = await communitySupabase
      .from('usuario_historico_visualizacoes')
      .upsert(
        {
          user_id: userId,
          item_tipo: entry.itemType === 'app' ? 'app' : 'jogo',
          item_id: cleanId,
          titulo: cleanTitle,
          capa_url: sanitizeCloudCapaUrl(entry.capaUrl),
          categoria: sanitizeHistoryText(entry.categoria, 140) || null,
          visualizado_em: new Date(entry.viewedAt || Date.now()).toISOString(),
        },
        { onConflict: 'user_id,item_tipo,item_id' }
      )
      .select(
        'id, user_id, item_tipo, item_id, titulo, capa_url, categoria, visualizado_em'
      )
      .single();

    if (error) {
      if (isMissingHistoryTableError(error)) {
        throw new MissingHistorySchemaError();
      }
      throw new Error(
        formatFriendlySupabaseError(
          error,
          'Não foi possível salvar visualização no histórico.'
        )
      );
    }

    return data ? mapCloudViewRow(data as CloudViewRow) : null;
  });
}

export async function upsertCloudDownloadHistory(
  userId: string,
  task: DownloadTask
): Promise<DownloadHistoryEntry | null> {
  if (!userId) return null;

  const entry = downloadTaskToHistoryEntry(task);
  const cleanTaskId = sanitizeHistoryText(entry.taskId, 240);
  const cleanItemId = sanitizeHistoryText(entry.itemId, 120);
  const cleanTitle = sanitizeHistoryText(entry.titulo, 200);
  const cleanArquivoNome =
    sanitizeHistoryText(entry.arquivoNome, 240) || 'Arquivo';
  if (!cleanTaskId || !cleanItemId || !cleanTitle) return null;

  return withRetryOnTransientError(async () => {
    const { data, error } = await communitySupabase
      .from('usuario_historico_downloads')
      .upsert(
        {
          user_id: userId,
          task_id: cleanTaskId,
          item_tipo: entry.itemType,
          item_id: cleanItemId,
          titulo: cleanTitle,
          capa_url: sanitizeCloudCapaUrl(entry.capaUrl),
          arquivo_nome: cleanArquivoNome,
          file_name: sanitizeHistoryText(entry.fileName, 240) || null,
          versao: entry.versao ?? null,
          tamanho: entry.tamanho ?? null,
          metodo: entry.method,
          modo: entry.mode,
          status: entry.status,
          error_message: entry.errorMessage ?? null,
          webseed_url: entry.webseedUrl ?? null,
          torrent_url: entry.torrentUrl ?? null,
          baixado_em: new Date(entry.downloadedAt).toISOString(),
        },
        { onConflict: 'user_id,task_id' }
      )
      .select(
        'id, user_id, task_id, item_tipo, item_id, titulo, capa_url, arquivo_nome, file_name, versao, tamanho, metodo, modo, status, error_message, webseed_url, torrent_url, baixado_em'
      )
      .single();

    if (error) {
      if (isMissingHistoryTableError(error)) {
        throw new MissingHistorySchemaError();
      }
      throw new Error(
        formatFriendlySupabaseError(
          error,
          'Não foi possível salvar download no histórico.'
        )
      );
    }

    return data ? mapCloudDownloadRow(data as CloudDownloadRow) : null;
  });
}

export async function deleteCloudViewHistoryItem(
  userId: string,
  itemType: HistoryItemKind,
  itemId: string
): Promise<void> {
  if (!userId) return;

  await withRetryOnTransientError(async () => {
    const { error } = await communitySupabase
      .from('usuario_historico_visualizacoes')
      .delete()
      .eq('user_id', userId)
      .eq('item_tipo', itemType)
      .eq('item_id', itemId);

    if (error) {
      if (isMissingHistoryTableError(error)) {
        throw new MissingHistorySchemaError();
      }
      throw new Error(
        formatFriendlySupabaseError(
          error,
          'Não foi possível remover o registro de visualização.'
        )
      );
    }
  });
}

export async function deleteCloudDownloadHistoryItem(
  userId: string,
  taskId: string
): Promise<void> {
  if (!userId) return;

  await withRetryOnTransientError(async () => {
    const { error } = await communitySupabase
      .from('usuario_historico_downloads')
      .delete()
      .eq('user_id', userId)
      .eq('task_id', taskId);

    if (error) {
      if (isMissingHistoryTableError(error)) {
        throw new MissingHistorySchemaError();
      }
      throw new Error(
        formatFriendlySupabaseError(
          error,
          'Não foi possível remover o registro de download.'
        )
      );
    }
  });
}

export async function clearCloudHistory(
  userId: string,
  scope: 'visualizacoes' | 'downloads' | 'all'
): Promise<void> {
  if (!userId) return;

  const ops: Promise<void>[] = [];

  if (scope === 'visualizacoes' || scope === 'all') {
    ops.push(
      withRetryOnTransientError(async () => {
        const { error } = await communitySupabase
          .from('usuario_historico_visualizacoes')
          .delete()
          .eq('user_id', userId);
        if (error) {
          if (isMissingHistoryTableError(error)) {
            throw new MissingHistorySchemaError();
          }
          throw new Error(
            formatFriendlySupabaseError(
              error,
              'Não foi possível limpar o histórico de visualizações.'
            )
          );
        }
      })
    );
  }

  if (scope === 'downloads' || scope === 'all') {
    ops.push(
      withRetryOnTransientError(async () => {
        const { error } = await communitySupabase
          .from('usuario_historico_downloads')
          .delete()
          .eq('user_id', userId);
        if (error) {
          if (isMissingHistoryTableError(error)) {
            throw new MissingHistorySchemaError();
          }
          throw new Error(
            formatFriendlySupabaseError(
              error,
              'Não foi possível limpar o histórico de downloads.'
            )
          );
        }
      })
    );
  }

  await Promise.all(ops);
}
