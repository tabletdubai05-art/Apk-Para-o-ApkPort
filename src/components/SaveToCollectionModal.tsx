import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Check, FolderHeart, Plus, X } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { isNativeApp, signInCommunityWithGoogle } from '../lib/communitySupabase';
import {
  MAX_USER_COLLECTION_NAME_LENGTH,
  sanitizeCollectionName,
} from '../services/userCollections';
import type { Jogo, ResolvedUserCollection } from '../types/game';
import { GameCover } from './GameCover';

interface SaveToCollectionModalProps {
  jogo: Jogo;
  user: User | null;
  resolvedCollections: ResolvedUserCollection[];
  schemaMissing: boolean;
  onClose: () => void;
  onCreateCollectionWithGame: (name: string, gameId: string) => Promise<void>;
  onAddGame: (collectionId: string, gameId: string) => Promise<void>;
  onRemoveGame: (
    collectionId: string,
    gameId: string,
    currentCoverGameId?: string | null
  ) => Promise<void>;
}

export function SaveToCollectionModal({
  jogo,
  user,
  resolvedCollections,
  schemaMissing,
  onClose,
  onCreateCollectionWithGame,
  onAddGame,
  onRemoveGame,
}: SaveToCollectionModalProps) {
  const { t } = usePreferences();
  const gameId = String(jogo.id);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [mutatingCollectionId, setMutatingCollectionId] = useState<
    string | null
  >(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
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

  const handleToggleCollection = async (
    entry: ResolvedUserCollection,
    isIncluded: boolean
  ) => {
    setErrorMsg(null);
    setMutatingCollectionId(entry.colecao.id);
    try {
      if (isIncluded) {
        await onRemoveGame(
          entry.colecao.id,
          gameId,
          entry.colecao.capa_jogo_id
        );
      } else {
        await onAddGame(entry.colecao.id, gameId);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar a coleção.'
      );
    } finally {
      setMutatingCollectionId(null);
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeCollectionName(newCollectionName);
    if (!cleanName) {
      setErrorMsg('Informe um nome para a nova coleção.');
      return;
    }

    setCreating(true);
    setErrorMsg(null);
    try {
      await onCreateCollectionWithGame(cleanName, gameId);
      setNewCollectionName('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível criar a coleção.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shadow-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#F0F1F6] dark:bg-[#14121B] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
              <GameCover
                src={jogo.capa_url}
                alt={jogo.titulo}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white truncate">
                {t.userCollections.saveToCollectionTitle}
              </h3>
              <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] truncate">
                {jogo.titulo}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.userCollections.cancelAction}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] hover:bg-[#F4F5F9] dark:hover:bg-[#2A2738] purple:hover:bg-[#170E2B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#111827] dark:text-white">
                {t.userCollections.signInPromptTitle}
              </p>
              <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] leading-relaxed">
                {t.userCollections.signInPromptDesc}
              </p>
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
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F5F9] dark:bg-white hover:bg-[#E8EAF2] dark:hover:bg-gray-100 border border-[#E2E4EC] dark:border-transparent disabled:opacity-60 text-[#111827] text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-colors"
            >
              <span>
                {authLoading
                  ? t.settings.redirecting
                  : t.userCollections.signInBtn}
              </span>
            </button>
          </div>
        ) : schemaMissing ? (
          <div className="p-5 space-y-1.5">
            <p className="text-sm font-bold text-[#111827] dark:text-white">
              {t.userCollections.schemaMissingTitle}
            </p>
            <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
              {t.userCollections.schemaMissingDesc}
            </p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <p className="text-xs text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] pb-1">
                {t.userCollections.saveToCollectionDesc}
              </p>

              {resolvedCollections.map((entry) => {
                const isIncluded = entry.games.some(
                  (g) => String(g.id) === gameId
                );
                const isBusy = mutatingCollectionId === entry.colecao.id;
                const countLabel = `${entry.games.length} ${
                  entry.games.length === 1
                    ? t.collections.gameSingular
                    : t.collections.gamePlural
                }`;

                return (
                  <button
                    key={entry.colecao.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      void handleToggleCollection(entry, isIncluded)
                    }
                    className={`w-full p-2.5 rounded-2xl border flex items-center gap-3 text-left transition-colors disabled:opacity-60 ${
                      isIncluded
                        ? 'bg-[#6366F1]/10 dark:bg-[#6366F1]/15 purple:bg-[#9333EA]/20 border-[#6366F1]/50 purple:border-[#C084FC]/60'
                        : 'bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] hover:border-[#6366F1]/40'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] shrink-0">
                      {entry.coverUrl ? (
                        <GameCover
                          src={entry.coverUrl}
                          alt={entry.colecao.nome}
                          className="w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#6366F1]/70 purple:text-[#C084FC]/80">
                          <FolderHeart className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                        {entry.colecao.nome}
                      </p>
                      <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD] font-mono-nums">
                        {countLabel}
                      </p>
                    </div>
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncluded
                          ? 'bg-[#6366F1] purple:bg-[#9333EA] text-white'
                          : 'bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]'
                      }`}
                    >
                      {isIncluded ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                );
              })}

              {errorMsg && (
                <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}
            </div>

            <form
              onSubmit={(e) => void handleQuickCreate(e)}
              className="p-4 border-t border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] space-y-2"
            >
              <label className="text-xs font-semibold text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
                {t.userCollections.quickCreateAndAdd}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={MAX_USER_COLLECTION_NAME_LENGTH}
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder={t.userCollections.namePlaceholder}
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F4F5F9] dark:bg-[#0F0E13] purple:bg-[#170E2B] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] text-xs sm:text-sm text-[#111827] dark:text-white placeholder-[#525866] dark:placeholder-[#9CA3AF] purple:placeholder-[#C4B5FD]/75 focus:outline-none focus:border-[#6366F1] purple:focus:border-[#C084FC]"
                />
                <button
                  type="submit"
                  disabled={creating || !newCollectionName.trim()}
                  className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] purple:from-[#7E22CE] purple:to-[#C026D3] text-white text-xs font-bold disabled:opacity-50 shrink-0"
                >
                  {t.userCollections.createAction}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
