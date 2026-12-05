import { communitySupabase } from '../lib/communitySupabase';
import type {
  Jogo,
  ResolvedUserCollection,
  UsuarioColecao,
  UsuarioColecaoJogo,
} from '../types/game';
import {
  dedupeInFlight,
  formatFriendlySupabaseError,
  withRetryOnTransientError,
} from '../utils/supabaseResilience';
import { sanitizeImageUrl } from '../utils/urlSecurity';

export const MAX_USER_COLLECTION_NAME_LENGTH = 80;
export const PENDING_COLLECTIONS_TAB_KEY =
  'droidport_pending_collections_tab_v1';

export class MissingCollectionsSchemaError extends Error {
  constructor(message?: string) {
    super(
      message ||
        'As tabelas de coleções personalizadas ainda não foram aplicadas no Supabase.'
    );
    this.name = 'MissingCollectionsSchemaError';
  }
}

export function isMissingCollectionsTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as Record<string, unknown>;
  const code = typeof rec.code === 'string' ? rec.code : '';
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('usuario_colecoes') &&
      (msg.includes('does not exist') || msg.includes('schema cache'))
  );
}

export function sanitizeCollectionName(rawName: string): string {
  if (typeof rawName !== 'string') return '';
  return rawName
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_USER_COLLECTION_NAME_LENGTH);
}

export function resolveUserCollectionCover(
  collection: Pick<UsuarioColecao, 'capa_jogo_id'>,
  games: Jogo[]
): string {
  const chosenId = collection.capa_jogo_id?.trim();
  if (chosenId) {
    const preferred = games.find((g) => String(g.id) === chosenId);
    const preferredUrl = preferred
      ? sanitizeImageUrl(preferred.capa_url)
      : null;
    if (preferredUrl) {
      return preferredUrl;
    }
  }

  for (const game of games) {
    const candidate = sanitizeImageUrl(game.capa_url);
    if (candidate) {
      return candidate;
    }
  }

  return '';
}

export function buildResolvedUserCollections(
  collections: UsuarioColecao[],
  items: UsuarioColecaoJogo[],
  jogosById: Map<string, Jogo>
): ResolvedUserCollection[] {
  const itemsByCollection = new Map<string, UsuarioColecaoJogo[]>();
  for (const item of items) {
    const key = String(item.colecao_id);
    const list = itemsByCollection.get(key) || [];
    list.push(item);
    itemsByCollection.set(key, list);
  }

  return collections.map((colecao) => {
    const colItems = itemsByCollection.get(String(colecao.id)) || [];
    const games: Jogo[] = [];
    const seenGameIds = new Set<string>();

    for (const item of colItems) {
      const gameId = String(item.jogo_id);
      if (seenGameIds.has(gameId)) continue;
      const matched = jogosById.get(gameId);
      if (matched) {
        seenGameIds.add(gameId);
        games.push(matched);
      }
    }

    return {
      colecao,
      games,
      coverUrl: resolveUserCollectionCover(colecao, games),
    };
  });
}

export async function fetchUserCollectionsData(userId: string): Promise<{
  collections: UsuarioColecao[];
  items: UsuarioColecaoJogo[];
}> {
  if (!userId) {
    return { collections: [], items: [] };
  }

  const key = `user_collections:${userId}`;

  return dedupeInFlight(key, () =>
    withRetryOnTransientError(async () => {
      const [colRes, itemsRes] = await Promise.all([
        communitySupabase
          .from('usuario_colecoes')
          .select('id, user_id, nome, capa_jogo_id, created_at, updated_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        communitySupabase
          .from('usuario_colecao_jogos')
          .select('id, colecao_id, user_id, jogo_id, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: true }),
      ]);

      if (colRes.error) {
        if (isMissingCollectionsTableError(colRes.error)) {
          throw new MissingCollectionsSchemaError();
        }
        throw new Error(
          formatFriendlySupabaseError(
            colRes.error,
            'Não foi possível carregar suas coleções.'
          )
        );
      }

      if (itemsRes.error) {
        if (isMissingCollectionsTableError(itemsRes.error)) {
          throw new MissingCollectionsSchemaError();
        }
        throw new Error(
          formatFriendlySupabaseError(
            itemsRes.error,
            'Não foi possível carregar os jogos das suas coleções.'
          )
        );
      }

      return {
        collections: (colRes.data as UsuarioColecao[]) || [],
        items: (itemsRes.data as UsuarioColecaoJogo[]) || [],
      };
    })
  );
}

export async function createUserCollection(
  userId: string,
  rawName: string,
  initialGameIds: string[] = [],
  capaJogoId?: string | null
): Promise<{
  collection: UsuarioColecao;
  items: UsuarioColecaoJogo[];
}> {
  const cleanName = sanitizeCollectionName(rawName);
  if (!cleanName) {
    throw new Error('Informe um nome válido para a coleção.');
  }

  const uniqueGameIds = Array.from(
    new Set(initialGameIds.map((id) => String(id).trim()).filter(Boolean))
  );
  const validCoverId =
    capaJogoId && uniqueGameIds.includes(String(capaJogoId).trim())
      ? String(capaJogoId).trim()
      : null;

  const { data: createdCollection, error: createError } = await communitySupabase
    .from('usuario_colecoes')
    .insert({
      user_id: userId,
      nome: cleanName,
      capa_jogo_id: validCoverId,
    })
    .select('id, user_id, nome, capa_jogo_id, created_at, updated_at')
    .single();

  if (createError || !createdCollection) {
    if (isMissingCollectionsTableError(createError)) {
      throw new MissingCollectionsSchemaError();
    }
    throw new Error(
      formatFriendlySupabaseError(
        createError,
        'Não foi possível criar a coleção.'
      )
    );
  }

  const collection = createdCollection as UsuarioColecao;
  if (uniqueGameIds.length === 0) {
    return { collection, items: [] };
  }

  const rowsToInsert = uniqueGameIds.map((gameId) => ({
    colecao_id: collection.id,
    user_id: userId,
    jogo_id: gameId,
  }));

  const { data: insertedItems, error: itemsError } = await communitySupabase
    .from('usuario_colecao_jogos')
    .insert(rowsToInsert)
    .select('id, colecao_id, user_id, jogo_id, created_at');

  if (itemsError) {
    throw new Error(
      formatFriendlySupabaseError(
        itemsError,
        'Coleção criada, mas não foi possível adicionar todos os jogos.'
      )
    );
  }

  return {
    collection,
    items: (insertedItems as UsuarioColecaoJogo[]) || [],
  };
}

export async function renameUserCollection(
  userId: string,
  collectionId: string,
  rawName: string
): Promise<UsuarioColecao> {
  const cleanName = sanitizeCollectionName(rawName);
  if (!cleanName) {
    throw new Error('Informe um nome válido para a coleção.');
  }

  const { data, error } = await communitySupabase
    .from('usuario_colecoes')
    .update({ nome: cleanName })
    .eq('id', collectionId)
    .eq('user_id', userId)
    .select('id, user_id, nome, capa_jogo_id, created_at, updated_at')
    .single();

  if (error || !data) {
    throw new Error(
      formatFriendlySupabaseError(
        error,
        'Não foi possível renomear a coleção.'
      )
    );
  }

  return data as UsuarioColecao;
}

export async function updateUserCollectionCover(
  userId: string,
  collectionId: string,
  capaJogoId: string | null
): Promise<UsuarioColecao> {
  const cleanCoverId = capaJogoId ? String(capaJogoId).trim() : null;

  const { data, error } = await communitySupabase
    .from('usuario_colecoes')
    .update({ capa_jogo_id: cleanCoverId })
    .eq('id', collectionId)
    .eq('user_id', userId)
    .select('id, user_id, nome, capa_jogo_id, created_at, updated_at')
    .single();

  if (error || !data) {
    throw new Error(
      formatFriendlySupabaseError(
        error,
        'Não foi possível atualizar a capa da coleção.'
      )
    );
  }

  return data as UsuarioColecao;
}

export async function deleteUserCollection(
  userId: string,
  collectionId: string
): Promise<void> {
  const { error } = await communitySupabase
    .from('usuario_colecoes')
    .delete()
    .eq('id', collectionId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(
      formatFriendlySupabaseError(
        error,
        'Não foi possível excluir a coleção.'
      )
    );
  }
}

export async function addGameToUserCollection(
  userId: string,
  collectionId: string,
  gameId: string
): Promise<UsuarioColecaoJogo | null> {
  const cleanGameId = String(gameId).trim();
  if (!cleanGameId) return null;

  const { data, error } = await communitySupabase
    .from('usuario_colecao_jogos')
    .insert({
      colecao_id: collectionId,
      user_id: userId,
      jogo_id: cleanGameId,
    })
    .select('id, colecao_id, user_id, jogo_id, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return null;
    }
    throw new Error(
      formatFriendlySupabaseError(
        error,
        'Não foi possível adicionar o jogo à coleção.'
      )
    );
  }

  return (data as UsuarioColecaoJogo) || null;
}

export async function removeGameFromUserCollection(
  userId: string,
  collectionId: string,
  gameId: string,
  currentCoverGameId?: string | null
): Promise<UsuarioColecao | null> {
  const cleanGameId = String(gameId).trim();
  if (!cleanGameId) return null;

  const { error } = await communitySupabase
    .from('usuario_colecao_jogos')
    .delete()
    .eq('colecao_id', collectionId)
    .eq('jogo_id', cleanGameId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(
      formatFriendlySupabaseError(
        error,
        'Não foi possível remover o jogo da coleção.'
      )
    );
  }

  if (currentCoverGameId && String(currentCoverGameId) === cleanGameId) {
    return updateUserCollectionCover(userId, collectionId, null);
  }

  return null;
}
