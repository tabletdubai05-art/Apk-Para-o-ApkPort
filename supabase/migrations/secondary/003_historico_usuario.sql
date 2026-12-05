-- ============================================================================
-- DROIDPORT STORE — BANCO SECUNDÁRIO / COMUNIDADE (gtkitrxssdkncjpwzvjl)
-- Migração 003: Histórico Pessoal de Usuários (Visualizações e Downloads)
--
-- IMPORTANTE:
-- - Execute no SQL Editor do projeto Supabase SECUNDÁRIO (OAuth + Comunidade),
--   o mesmo projeto que já possui autenticação Google, `relatos_desempenho`
--   e `usuario_colecoes`.
-- - Toda proteção é garantida por RLS vinculada ao `auth.uid()` do usuário.
-- - Acesso anônimo (`anon`) é totalmente bloqueado.
-- ============================================================================

-- 1. Histórico de Visualizações (jogos e aplicativos abertos recentemente)
CREATE TABLE IF NOT EXISTS public.usuario_historico_visualizacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  item_tipo text NOT NULL,
  item_id text NOT NULL,
  titulo text NOT NULL,
  capa_url text NULL,
  categoria text NULL,
  visualizado_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_usuario_historico_vis_item UNIQUE (user_id, item_tipo, item_id),
  CONSTRAINT chk_usuario_historico_vis_tipo CHECK (item_tipo IN ('jogo', 'app')),
  CONSTRAINT chk_usuario_historico_vis_item_id_len CHECK (char_length(btrim(item_id)) BETWEEN 1 AND 120),
  CONSTRAINT chk_usuario_historico_vis_titulo_len CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 200),
  CONSTRAINT chk_usuario_historico_vis_capa_len CHECK (
    capa_url IS NULL OR char_length(capa_url) <= 2048
  )
);

-- 2. Histórico de Downloads (registros reais disparados pelo app)
CREATE TABLE IF NOT EXISTS public.usuario_historico_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id text NOT NULL,
  item_tipo text NOT NULL DEFAULT 'jogo',
  item_id text NOT NULL,
  titulo text NOT NULL,
  capa_url text NULL,
  arquivo_nome text NOT NULL,
  file_name text NULL,
  versao text NULL,
  tamanho text NULL,
  metodo text NOT NULL,
  modo text NOT NULL,
  status text NOT NULL,
  error_message text NULL,
  webseed_url text NULL,
  torrent_url text NULL,
  baixado_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_usuario_historico_dl_task UNIQUE (user_id, task_id),
  CONSTRAINT chk_usuario_historico_dl_tipo CHECK (item_tipo IN ('jogo', 'app')),
  CONSTRAINT chk_usuario_historico_dl_metodo CHECK (metodo IN ('direct', 'p2p')),
  CONSTRAINT chk_usuario_historico_dl_item_id_len CHECK (char_length(btrim(item_id)) BETWEEN 1 AND 120),
  CONSTRAINT chk_usuario_historico_dl_task_id_len CHECK (char_length(btrim(task_id)) BETWEEN 1 AND 240),
  CONSTRAINT chk_usuario_historico_dl_titulo_len CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 200),
  CONSTRAINT chk_usuario_historico_dl_arquivo_len CHECK (char_length(btrim(arquivo_nome)) BETWEEN 1 AND 240)
);

-- 3. Privilégios mínimos (sem acesso anônimo, sem TRUNCATE)
REVOKE ALL ON TABLE public.usuario_historico_visualizacoes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.usuario_historico_downloads FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.usuario_historico_visualizacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.usuario_historico_downloads TO authenticated;

-- 4. Row Level Security (RLS) rigorosa por usuário autenticado
ALTER TABLE public.usuario_historico_visualizacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_historico_visualizacoes FORCE ROW LEVEL SECURITY;

ALTER TABLE public.usuario_historico_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_historico_downloads FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'usuario_historico_visualizacoes'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuario_historico_visualizacoes;', pol.policyname);
  END LOOP;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'usuario_historico_downloads'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuario_historico_downloads;', pol.policyname);
  END LOOP;
END $$;

-- Políticas de `usuario_historico_visualizacoes`
CREATE POLICY "usuario_hist_vis_select_proprio"
  ON public.usuario_historico_visualizacoes
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_vis_insert_proprio"
  ON public.usuario_historico_visualizacoes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_vis_update_proprio"
  ON public.usuario_historico_visualizacoes
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_vis_delete_proprio"
  ON public.usuario_historico_visualizacoes
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Políticas de `usuario_historico_downloads`
CREATE POLICY "usuario_hist_dl_select_proprio"
  ON public.usuario_historico_downloads
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_dl_insert_proprio"
  ON public.usuario_historico_downloads
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_dl_update_proprio"
  ON public.usuario_historico_downloads
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_hist_dl_delete_proprio"
  ON public.usuario_historico_downloads
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 5. Índices para listagem paginada do mais recente ao mais antigo
CREATE INDEX IF NOT EXISTS idx_usuario_hist_vis_user_data_desc
  ON public.usuario_historico_visualizacoes (user_id, visualizado_em DESC);

CREATE INDEX IF NOT EXISTS idx_usuario_hist_dl_user_data_desc
  ON public.usuario_historico_downloads (user_id, baixado_em DESC);

-- 6. Recarrega cache de schema do PostgREST
NOTIFY pgrst, 'reload schema';
