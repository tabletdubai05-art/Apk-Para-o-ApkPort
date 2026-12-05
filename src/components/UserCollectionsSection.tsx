import { type ReactNode, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  FolderHeart,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { isNativeApp, signInCommunityWithGoogle } from '../lib/communitySupabase';
import {
  MAX_USER_COLLECTION_NAME_LENGTH,
  PENDING_COLLECTIONS_TAB_KEY,
  sanitizeCollectionName,
} from '../services/userCollections';
import type {
  Jogo,
  ResolvedUserCollection,
  ViewMode,
} from '../types/game';
import { formatCategoriesDot } from '../utils/formatters';
import { GridGameCard, ListGameCard } from './GameCard';
import { GameCover } from './GameCover';

interface UserCollectionsSectionProps {
  user: User | null;
  allGames: Jogo[];
  resolvedCollections: ResolvedUserCollection[];
  favorites: string[];
  viewMode: ViewMode;
  loadingCollections: boolean;
  collectionsError: string | null;
  schemaMissing: boolean;
  selectedCollectionId: string | null;
  onSelectCollectionId: (id: string | null) => void;
  onToggleFavorite: (gameId: string) => void;
  onSelectGame: (jogo: Jogo) => void;
  onRefreshCollections: () => Promise<void>;
  onCreateCollection: (
    name: string,
    initialGameIds: string[],
    coverGameId: string | null
  ) => Promise<void>;
  onRenameCollection: (collectionId: string, name: string) => Promise<void>;
  onUpdateCover: (
    collectionId: string,
    coverGameId: string | null
  ) => Promise<void>;
  onDeleteCollection: (collectionId: string) => Promise<void>;
  onAddGame: (collectionId: string, gameId: string) => Promise<void>;
  onRemoveGame: (
    collectionId: string,
    gameId: string,
    currentCoverGameId?: string | null
  ) => Promise<void>;
  renderViewToggle: () => ReactNode;
}

export function UserCollectionsSection({
  user,
  allGames,
  resolvedCollections,
  favorites,
  viewMode,
  loadingCollections,
  collectionsError,
  schemaMissing,
  selectedCollectionId,
  onSelectCollectionId,
  onToggleFavorite,
  onSelectGame,
  onRefreshCollections,
  onCreateCollection,
  onRenameCollection,
  onUpdateCover,
  onDeleteCollection,
  onAddGame,
  onRemoveGame,
  renderViewToggle,
}: UserCollectionsSectionProps) {
  const { t } = usePreferences();

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Create collection modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createSelectedGameIds, setCreateSelectedGameIds] = useState<string[]>(
    []
  );
  const [createCoverGameId, setCreateCoverGameId] = useState<string | null>(
    null
  );
  const [createSearch, setCreateSearch] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Rename collection modal state
  const [renameTarget, setRenameTarget] =
    useState<ResolvedUserCollection | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameSubmitting, setRenameSubmitting] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);

  // Delete collection confirmation modal state
  const [deleteTarget, setDeleteTarget] =
    useState<ResolvedUserCollection | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Add games to open collection modal state
  const [showAddGamesModal, setShowAddGamesModal] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [mutatingGameIds, setMutatingGameIds] = useState<Set<string>>(
    new Set()
  );

  // Choose cover modal state
  const [coverTarget, setCoverTarget] =
    useState<ResolvedUserCollection | null>(null);
  const [coverSubmitting, setCoverSubmitting] = useState(false);

  // Inline action feedback error
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedCollection = useMemo(() => {
    if (!selectedCollectionId) return null;
    return (
      resolvedCollections.find(
        (entry) => String(entry.colecao.id) === selectedCollectionId
      ) || null
    );
  }, [resolvedCollections, selectedCollectionId]);

  const filteredCatalogGamesForCreate = useMemo(() => {
    const q = createSearch.trim().toLowerCase();
    if (!q) return allGames;
    return allGames.filter(
      (g) =>
        g.titulo.toLowerCase().includes(q) ||
        g.categoria.toLowerCase().includes(q)
    );
  }, [allGames, createSearch]);

  const filteredCatalogGamesForAdd = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return allGames;
    return allGames.filter(
      (g) =>
        g.titulo.toLowerCase().includes(q) ||
        g.categoria.toLowerCase().includes(q)
    );
  }, [allGames, catalogSearch]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      try {
        localStorage.setItem(PENDING_COLLECTIONS_TAB_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      await signInCommunityWithGoogle();
      if (isNativeApp()) {
        setAuthLoading(false);
      }
    } catch (err) {
      setAuthLoading(false);
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível iniciar o login com Google.'
      );
    }
  };

  const openCreateModal = () => {
    setCreateName('');
    setCreateSelectedGameIds([]);
    setCreateCoverGameId(null);
    setCreateSearch('');
    setCreateError(null);
    setShowCreateModal(true);
  };

  const toggleCreateGameId = (gameId: string) => {
    setCreateSelectedGameIds((prev) => {
      const exists = prev.includes(gameId);
      const next = exists
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId];
      if (exists && createCoverGameId === gameId) {
        setCreateCoverGameId(next[0] ?? null);
      } else if (!exists && !createCoverGameId) {
        setCreateCoverGameId(gameId);
      }
      return next;
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeCollectionName(createName);
    if (!cleanName) {
      setCreateError('Informe um nome para sua coleção.');
      return;
    }

    setCreateSubmitting(true);
    setCreateError(null);
    try {
      await onCreateCollection(
        cleanName,
        createSelectedGameIds,
        createCoverGameId
      );
      setShowCreateModal(false);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Não foi possível criar a coleção.'
      );
    } finally {
      setCreateSubmitting(false);
    }
  };

  const openRenameModal = (entry: ResolvedUserCollection) => {
    setRenameTarget(entry);
    setRenameValue(entry.colecao.nome);
    setRenameError(null);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const cleanName = sanitizeCollectionName(renameValue);
    if (!cleanName) {
      setRenameError('Informe um nome válido para a coleção.');
      return;
    }

    setRenameSubmitting(true);
    setRenameError(null);
    try {
      await onRenameCollection(renameTarget.colecao.id, cleanName);
      setRenameTarget(null);
    } catch (err) {
      setRenameError(
        err instanceof Error
          ? err.message
          : 'Não foi possível renomear a coleção.'
      );
    } finally {
      setRenameSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    setDeleteError(null);
    try {
      await onDeleteCollection(deleteTarget.colecao.id);
      if (selectedCollectionId === deleteTarget.colecao.id) {
        onSelectCollectionId(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir a coleção.'
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const handleToggleGameInOpenCollection = async (
    collection: ResolvedUserCollection,
    gameId: string,
    isCurrentlyIn: boolean
  ) => {
    setActionError(null);
    setMutatingGameIds((prev) => new Set(prev).add(gameId));
    try {
      if (isCurrentlyIn) {
        await onRemoveGame(
          collection.colecao.id,
          gameId,
          collection.colecao.capa_jogo_id
        );
      } else {
        await onAddGame(collection.colecao.id, gameId);
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar os jogos da coleção.'
      );
    } finally {
      setMutatingGameIds((prev) => {
        const next = new Set(prev);
        next.delete(gameId);
        return next;
      });
    }
  };

  const handleSelectCoverGame = async (coverGameId: string | null) => {
    if (!coverTarget) return;
    setCoverSubmitting(true);
    setActionError(null);
    try {
      await onUpdateCover(coverTarget.colecao.id, coverGameId);
      setCoverTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar a capa da coleção.'
      );
    } finally {
      setCoverSubmitting(false);
    }
  };

  // Detail View of an Opened User Collection
  if (user && selectedCollection) {
    const gamesInCollection = selectedCollection.games;
    const gameIdsInCollection = new Set(
      gamesInCollection.map((g) => String(g.id))
    );
    const countLabel = `${gamesInCollection.length} ${
      gamesInCollection.length === 1
        ? t.collections.gameSingular
        : t.collections.gamePlural
    }`;

    return (
      <section className="space-y-4">
        {/* Header with back arrow, thumbnail, title and view mode */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                onSelectCollectionId(null);
              }}
              aria-label={t.userCollections.backToFavorites}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#111827] dark:text-white hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
              {selectedCollection.coverUrl ? (
                <GameCover
                  src={selectedCollection.coverUrl}
                  alt={selectedCollection.colecao.nome}
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#6366F1]/70 purple:text-[#C084FC]/80">
                  <FolderHeart className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white truncate">
                {selectedCollection.colecao.nome}
              </h2>
              <p className="text-xs font-medium text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] font-mono-nums">
                {countLabel}
              </p>
            </div>
          </div>

          {renderViewToggle()}
        </div>

        {/* Collection management actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCatalogSearch('');
              setActionError(null);
              setShowAddGamesModal(true);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] hover:from-[#5558E6] hover:to-[#7C4DFF] purple:from-[#7E22CE] purple:to-[#C026D3] purple:hover:from-[#6B21A8] purple:hover:to-[#A21CAF] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-md shadow-[#6366F1]/25 purple:shadow-[#9333EA]/30 active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.userCollections.addGamesBtn}</span>
          </button>

          {gamesInCollection.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setCoverTarget(selectedCollection);
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
              <span>{t.userCollections.chooseCoverBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openRenameModal(selectedCollection)}
            className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
            <span>{t.userCollections.renameAction}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeleteTarget(selectedCollection);
            }}
            className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.userCollections.deleteAction}</span>
          </button>
        </div>

        {actionError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
            {actionError}
          </p>
        )}

        {/* Games list inside collection */}
        {gamesInCollection.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-8 text-center space-y-3">
            <FolderHeart className="w-8 h-8 text-[#6366F1]/70 purple:text-[#C084FC]/80 mx-auto" />
            <p className="text-sm font-medium text-[#111827] dark:text-white">
              {t.userCollections.emptyCollectionGames}
            </p>
            <button
              type="button"
              onClick={() => {
                setCatalogSearch('');
                setShowAddGamesModal(true);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.userCollections.addGamesBtn}</span>
            </button>
          </div>
        ) : viewMode === 'grade' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {gamesInCollection.map((jogo) => (
              <GridGameCard
                key={jogo.id}
                jogo={jogo}
                isFavorite={favorites.includes(String(jogo.id))}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectGame}
                removeFromCollectionLabel={t.userCollections.removeFromCollection}
                onRemoveFromCollection={(gId) =>
                  void handleToggleGameInOpenCollection(
                    selectedCollection,
                    gId,
                    true
                  )
                }
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {gamesInCollection.map((jogo) => (
              <ListGameCard
                key={jogo.id}
                jogo={jogo}
                isFavorite={favorites.includes(String(jogo.id))}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectGame}
                removeFromCollectionLabel={t.userCollections.removeFromCollection}
                onRemoveFromCollection={(gId) =>
                  void handleToggleGameInOpenCollection(
                    selectedCollection,
                    gId,
                    true
                  )
                }
              />
            ))}
          </div>
        )}

        {/* Modal: Add games from catalog */}
        {showAddGamesModal && (
          <div
            className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setShowAddGamesModal(false)}
          >
            <div
              className="w-full sm:max-w-lg max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-2xl overflow-hidden pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 sm:p-5 border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#111827] dark:text-white truncate">
                    {t.userCollections.addGamesTitle}
                  </h3>
                  <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] truncate">
                    {selectedCollection.colecao.nome}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddGamesModal(false)}
                  aria-label={t.userCollections.cancelAction}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:text-[#111827] dark:hover:text-white hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738] purple:hover:bg-[#170E2B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={t.userCollections.searchCatalogPlaceholder}
                    aria-label={t.userCollections.searchCatalogPlaceholder}
                    className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC]"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch('')}
                      aria-label="Limpar busca"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
                {filteredCatalogGamesForAdd.length === 0 ? (
                  <p className="text-xs text-center text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] py-8">
                    {t.userCollections.noCatalogMatches}
                  </p>
                ) : (
                  filteredCatalogGamesForAdd.map((jogo) => {
                    const gId = String(jogo.id);
                    const isAdded = gameIdsInCollection.has(gId);
                    const isBusy = mutatingGameIds.has(gId);

                    return (
                      <button
                        key={gId}
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleToggleGameInOpenCollection(
                            selectedCollection,
                            gId,
                            isAdded
                          )
                        }
                        className={`w-full p-2.5 rounded-2xl border flex items-center gap-3 text-left transition-colors disabled:opacity-60 ${
                          isAdded
                            ? 'bg-[#6366F1]/10 dark:bg-[#6366F1]/15 purple:bg-[#9333EA]/20 border-[#6366F1]/50 purple:border-[#C084FC]/60'
                            : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/40'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
                          <GameCover
                            src={jogo.capa_url}
                            alt={jogo.titulo}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                            {jogo.titulo}
                          </p>
                          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] truncate">
                            {formatCategoriesDot(jogo.categoria)}
                          </p>
                        </div>
                        <span
                          className={`min-w-[36px] min-h-[36px] px-2.5 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                            isAdded
                              ? 'bg-[#6366F1] purple:bg-[#9333EA] text-white'
                              : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]'
                          }`}
                        >
                          {isAdded ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="p-3 sm:p-4 border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]">
                <button
                  type="button"
                  onClick={() => setShowAddGamesModal(false)}
                  className="w-full min-h-[44px] rounded-xl bg-[#6366F1] hover:bg-[#5558E6] purple:bg-[#9333EA] purple:hover:bg-[#7E22CE] text-white text-sm font-bold transition-colors"
                >
                  {t.community.done}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Choose cover game */}
        {coverTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => !coverSubmitting && setCoverTarget(null)}
          >
            <div
              className="w-full sm:max-w-md max-h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-2xl overflow-hidden pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 sm:p-5 border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-between gap-3">
                <h3 className="text-base font-extrabold text-[#111827] dark:text-white truncate">
                  {t.userCollections.chooseCoverTitle}
                </h3>
                <button
                  type="button"
                  disabled={coverSubmitting}
                  onClick={() => setCoverTarget(null)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738] purple:hover:bg-[#170E2B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
                <button
                  type="button"
                  disabled={coverSubmitting}
                  onClick={() => void handleSelectCoverGame(null)}
                  className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                    !coverTarget.colecao.capa_jogo_id
                      ? 'bg-[#6366F1]/12 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 border-[#6366F1] purple:border-[#C084FC]'
                      : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-center text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111827] dark:text-white">
                        {t.userCollections.automaticCover}
                      </p>
                      <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] line-clamp-1">
                        {t.userCollections.automaticCoverDesc}
                      </p>
                    </div>
                  </div>
                  {!coverTarget.colecao.capa_jogo_id && (
                    <Check className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
                  )}
                </button>

                {coverTarget.games.map((jogo) => {
                  const gId = String(jogo.id);
                  const isSelected = coverTarget.colecao.capa_jogo_id === gId;

                  return (
                    <button
                      key={gId}
                      type="button"
                      disabled={coverSubmitting}
                      onClick={() => void handleSelectCoverGame(gId)}
                      className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#6366F1]/12 dark:bg-[#6366F1]/20 purple:bg-[#9333EA]/25 border-[#6366F1] purple:border-[#C084FC]'
                          : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
                          <GameCover
                            src={jogo.capa_url}
                            alt={jogo.titulo}
                            className="w-full h-full"
                          />
                        </div>
                        <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                          {jogo.titulo}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Rename & Delete Modals (shared below) */}
        {renameTarget && renderRenameModal()}
        {deleteTarget && renderDeleteModal()}
      </section>
    );
  }

  function renderRenameModal() {
    if (!renameTarget) return null;
    return (
      <div
        className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={() => !renameSubmitting && setRenameTarget(null)}
      >
        <form
          onSubmit={(e) => void handleRenameSubmit(e)}
          className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-5 space-y-4 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-[#111827] dark:text-white">
              {t.userCollections.renameTitle}
            </h3>
            <button
              type="button"
              disabled={renameSubmitting}
              onClick={() => setRenameTarget(null)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738] purple:hover:bg-[#170E2B]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
              {t.userCollections.nameLabel}
            </label>
            <input
              type="text"
              maxLength={MAX_USER_COLLECTION_NAME_LENGTH}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder={t.userCollections.namePlaceholder}
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC]"
            />
          </div>

          {renameError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
              {renameError}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={renameSubmitting}
              onClick={() => setRenameTarget(null)}
              className="flex-1 min-h-[44px] rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]"
            >
              {t.userCollections.cancelAction}
            </button>
            <button
              type="submit"
              disabled={renameSubmitting}
              className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] text-white text-xs font-bold disabled:opacity-60"
            >
              {t.userCollections.saveAction}
            </button>
          </div>
        </form>
      </div>
    );
  }

  function renderDeleteModal() {
    if (!deleteTarget) return null;
    return (
      <div
        className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={() => !deleteSubmitting && setDeleteTarget(null)}
      >
        <div
          className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-5 space-y-4 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="space-y-1.5">
            <h3 className="text-base font-extrabold text-[#111827] dark:text-white">
              {t.userCollections.deleteTitle}
            </h3>
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              “{deleteTarget.colecao.nome}”
            </p>
            <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
              {t.userCollections.deleteConfirm}{' '}
              {t.userCollections.deleteNotice}
            </p>
          </div>

          {deleteError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
              {deleteError}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleteSubmitting}
              onClick={() => setDeleteTarget(null)}
              className="flex-1 min-h-[44px] rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]"
            >
              {t.userCollections.cancelAction}
            </button>
            <button
              type="button"
              disabled={deleteSubmitting}
              onClick={() => void handleConfirmDelete()}
              className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60 transition-colors"
            >
              {t.userCollections.deleteAction}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main "Minhas Coleções" section inside Favorites Tab
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <FolderHeart className="w-5 h-5 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white truncate">
            {t.userCollections.sectionTitle}
            {user ? ` (${resolvedCollections.length})` : ''}
          </h2>
        </div>

        {user && !schemaMissing && (
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] hover:from-[#5558E6] hover:to-[#7C4DFF] purple:from-[#7E22CE] purple:to-[#C026D3] purple:hover:from-[#6B21A8] purple:hover:to-[#A21CAF] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shadow-[#6366F1]/25 purple:shadow-[#9333EA]/30 active:scale-[0.98] transition-all shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.userCollections.newCollection}</span>
          </button>
        )}
      </div>

      {!user ? (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-center text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] shrink-0">
              <FolderHeart className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                {t.userCollections.signInPromptTitle}
              </h3>
              <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                {t.userCollections.signInPromptDesc}
              </p>
            </div>
          </div>

          {authError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={() => void handleGoogleSignIn()}
            className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-white hover:bg-[#E8EAF2] dark:hover:bg-gray-100 border border-[#E2E4EC] dark:border-transparent disabled:opacity-60 text-[#111827] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>
              {authLoading ? t.settings.redirecting : t.userCollections.signInBtn}
            </span>
          </button>
        </div>
      ) : loadingCollections ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-26 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] animate-pulse"
            />
          ))}
        </div>
      ) : schemaMissing ? (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-amber-500/40 p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#111827] dark:text-white">
            {t.userCollections.schemaMissingTitle}
          </h3>
          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
            {t.userCollections.schemaMissingDesc}
          </p>
        </div>
      ) : collectionsError ? (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-5 text-center space-y-2.5">
          <p className="text-xs text-rose-500 dark:text-rose-400">
            {collectionsError}
          </p>
          <button
            type="button"
            onClick={() => void onRefreshCollections()}
            className="min-h-[40px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.community.retry}</span>
          </button>
        </div>
      ) : resolvedCollections.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] p-6 text-center space-y-3">
          <Layers className="w-8 h-8 text-[#6366F1]/70 purple:text-[#C084FC]/80 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#111827] dark:text-white">
              {t.userCollections.emptyCollectionsTitle}
            </p>
            <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] max-w-md mx-auto">
              {t.userCollections.emptyCollectionsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[42px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/60 inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t.userCollections.newCollection}</span>
          </button>
        </div>
      ) : viewMode === 'grade' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {resolvedCollections.map((entry) => {
            const countLabel = `${entry.games.length} ${
              entry.games.length === 1
                ? t.collections.gameSingular
                : t.collections.gamePlural
            }`;

            return (
              <article
                key={entry.colecao.id}
                onClick={() => onSelectCollectionId(entry.colecao.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCollectionId(entry.colecao.id);
                  }
                }}
                className="group flex flex-col rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] overflow-hidden cursor-pointer transition-colors duration-150 hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/65 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
              >
                <div className="relative aspect-[4/3] w-full bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] overflow-hidden">
                  {entry.coverUrl ? (
                    <GameCover
                      src={entry.coverUrl}
                      alt={entry.colecao.nome}
                      className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6366F1]/70 purple:text-[#C084FC]/80">
                      <FolderHeart className="w-8 h-8" />
                    </div>
                  )}
                </div>

                <div className="p-3 flex flex-col gap-1">
                  <h3 className="text-sm font-bold text-[#111827] dark:text-white leading-snug line-clamp-1 group-hover:text-[#6366F1] dark:group-hover:text-[#A5B4FC] purple:group-hover:text-[#D8B4FE] transition-colors">
                    {entry.colecao.nome}
                  </h3>
                  <p className="text-[11px] font-medium text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] font-mono-nums">
                    {countLabel}
                  </p>
                  <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] line-clamp-1">
                    {entry.games.length > 0
                      ? entry.games
                          .slice(0, 2)
                          .map((g) => g.titulo)
                          .join(' · ')
                      : t.userCollections.emptyCollectionGames}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {resolvedCollections.map((entry) => {
            const countLabel = `${entry.games.length} ${
              entry.games.length === 1
                ? t.collections.gameSingular
                : t.collections.gamePlural
            }`;
            const previewNames =
              entry.games.length > 0
                ? entry.games
                    .slice(0, 3)
                    .map((g) => g.titulo)
                    .join(' · ')
                : t.userCollections.emptyCollectionGames;

            return (
              <article
                key={entry.colecao.id}
                onClick={() => onSelectCollectionId(entry.colecao.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCollectionId(entry.colecao.id);
                  }
                }}
                className="group flex items-center gap-3.5 p-3 rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] cursor-pointer transition-colors duration-150 hover:border-[#6366F1]/50 purple:hover:border-[#A855F7]/65 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
              >
                <div className="relative w-22 h-22 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]">
                  {entry.coverUrl ? (
                    <GameCover
                      src={entry.coverUrl}
                      alt={entry.colecao.nome}
                      className="w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6366F1]/70 purple:text-[#C084FC]/80">
                      <FolderHeart className="w-7 h-7" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
                  <h3 className="text-base font-bold text-[#111827] dark:text-white leading-snug line-clamp-1 group-hover:text-[#6366F1] dark:group-hover:text-[#A5B4FC] purple:group-hover:text-[#D8B4FE] transition-colors">
                    {entry.colecao.nome}
                  </h3>
                  <p className="text-xs font-medium text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] font-mono-nums">
                    {countLabel}
                  </p>
                  <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] line-clamp-1">
                    {previewNames}
                  </p>
                </div>

                <ChevronRight className="w-5 h-5 text-[#9CA3AF] dark:text-[#6B7280] purple:text-[#C4B5FD]/70 group-hover:text-[#6366F1] purple:group-hover:text-[#C084FC] shrink-0 transition-colors" />
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Create Collection */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !createSubmitting && setShowCreateModal(false)}
        >
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-2xl overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-[#111827] dark:text-white">
                {t.userCollections.createTitle}
              </h3>
              <button
                type="button"
                disabled={createSubmitting}
                onClick={() => setShowCreateModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738] purple:hover:bg-[#170E2B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                  {t.userCollections.nameLabel}
                </label>
                <input
                  type="text"
                  maxLength={MAX_USER_COLLECTION_NAME_LENGTH}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder={t.userCollections.namePlaceholder}
                  autoFocus
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC]"
                />
              </div>

              {/* Quick suggestion chips */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                  {t.userCollections.suggestionsLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {t.userCollections.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setCreateName(suggestion)}
                      className={`min-h-[32px] px-3 rounded-lg border text-xs font-medium transition-colors ${
                        createName.trim() === suggestion
                          ? 'bg-[#6366F1]/15 purple:bg-[#9333EA]/25 border-[#6366F1] purple:border-[#C084FC] text-[#4F46E5] dark:text-white'
                          : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#374151] dark:text-[#D1D5DB] purple:text-[#DDD6FE] hover:border-[#6366F1]/40'
                      }`}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional initial games selector */}
              {allGames.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                      {t.userCollections.selectInitialGames}
                    </p>
                    {createSelectedGameIds.length > 0 && (
                      <span className="text-[11px] font-bold text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC] font-mono-nums">
                        {createSelectedGameIds.length}{' '}
                        {t.userCollections.selectedCount}
                      </span>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={createSearch}
                      onChange={(e) => setCreateSearch(e.target.value)}
                      placeholder={t.userCollections.searchCatalogPlaceholder}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC]"
                    />
                  </div>

                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                    {filteredCatalogGamesForCreate.map((jogo) => {
                      const gId = String(jogo.id);
                      const isSelected = createSelectedGameIds.includes(gId);
                      return (
                        <button
                          key={gId}
                          type="button"
                          onClick={() => toggleCreateGameId(gId)}
                          className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-[#6366F1]/10 dark:bg-[#6366F1]/15 purple:bg-[#9333EA]/20 border-[#6366F1]/50 purple:border-[#C084FC]/60'
                              : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466]'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-white dark:bg-[#1B1924]">
                            <GameCover
                              src={jogo.capa_url}
                              alt={jogo.titulo}
                              className="w-full h-full"
                            />
                          </div>
                          <span className="flex-1 min-w-0 text-xs font-semibold text-[#111827] dark:text-white truncate">
                            {jogo.titulo}
                          </span>
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#6366F1] purple:bg-[#9333EA] text-white'
                                : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {createError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                  {createError}
                </p>
              )}
            </div>

            <div className="p-4 border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center gap-2">
              <button
                type="button"
                disabled={createSubmitting}
                onClick={() => setShowCreateModal(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]"
              >
                {t.userCollections.cancelAction}
              </button>
              <button
                type="submit"
                disabled={createSubmitting}
                className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] text-white text-xs sm:text-sm font-bold disabled:opacity-60"
              >
                {t.userCollections.createAction}
              </button>
            </div>
          </form>
        </div>
      )}

      {renameTarget && renderRenameModal()}
      {deleteTarget && renderDeleteModal()}
    </section>
  );
}
