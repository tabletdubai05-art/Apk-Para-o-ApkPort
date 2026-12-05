-- ============================================================================
-- DROIDPORT STORE — BANCO SECUNDÁRIO / COMUNIDADE (gtkitrxssdkncjpwzvjl)
-- Migração 002: Coleções Personalizadas de Usuários (Tabelas, RLS, Grants, Índices)
--
-- IMPORTANTE:
-- - Execute no SQL Editor do projeto Supabase SECUNDÁRIO (OAuth + Comunidade),
--   o mesmo projeto que já possui autenticação Google e a tabela `relatos_desempenho`.
-- - Não utiliza credenciais administrativas no app; toda proteção é garantida
--   por RLS vinculada ao `auth.uid()` do usuário autenticado.
-- - Os jogos referenciam apenas o `jogo_id` do catálogo (sem duplicar dados
--   e sem afetar favoritos locais ou o catálogo original ao excluir coleções).
-- ============================================================================

-- 1. Tabela de coleções personalizadas por usuário
CREATE TABLE IF NOT EXISTS public.usuario_colecoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  capa_jogo_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_usuario_colecoes_nome_len CHECK (char_length(btrim(nome)) BETWEEN 1 AND 80),
  CONSTRAINT chk_usuario_colecoes_capa_jogo_len CHECK (
    capa_jogo_id IS NULL OR char_length(btrim(capa_jogo_id)) BETWEEN 1 AND 120
  )
);

-- 2. Tabela associativa de jogos pertencentes a cada coleção
CREATE TABLE IF NOT EXISTS public.usuario_colecao_jogos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  colecao_id uuid NOT NULL REFERENCES public.usuario_colecoes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  jogo_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_usuario_colecao_jogos_unique UNIQUE (colecao_id, jogo_id),
  CONSTRAINT chk_usuario_colecao_jogos_id_len CHECK (char_length(btrim(jogo_id)) BETWEEN 1 AND 120)
);

-- 3. Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_usuario_colecoes_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_usuario_colecoes_updated_at ON public.usuario_colecoes;
CREATE TRIGGER trg_usuario_colecoes_updated_at
  BEFORE UPDATE ON public.usuario_colecoes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_usuario_colecoes_updated_at();

-- 4. Privilégios mínimos (sem acesso anônimo, sem TRUNCATE)
REVOKE ALL ON TABLE public.usuario_colecoes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.usuario_colecao_jogos FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.usuario_colecoes TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.usuario_colecao_jogos TO authenticated;

-- 5. Row Level Security (RLS) rigorosa por proprietário
ALTER TABLE public.usuario_colecoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_colecao_jogos ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'usuario_colecoes'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuario_colecoes;', pol.policyname);
  END LOOP;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'usuario_colecao_jogos'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuario_colecao_jogos;', pol.policyname);
  END LOOP;
END $$;

-- Políticas de `usuario_colecoes`
CREATE POLICY "usuario_colecoes_select_proprio"
  ON public.usuario_colecoes
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_colecoes_insert_proprio"
  ON public.usuario_colecoes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_colecoes_update_proprio"
  ON public.usuario_colecoes
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "usuario_colecoes_delete_proprio"
  ON public.usuario_colecoes
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Políticas de `usuario_colecao_jogos` (garante posse tanto da linha quanto da coleção pai)
CREATE POLICY "usuario_colecao_jogos_select_proprio"
  ON public.usuario_colecao_jogos
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.usuario_colecoes c
      WHERE c.id = colecao_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "usuario_colecao_jogos_insert_proprio"
  ON public.usuario_colecao_jogos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.usuario_colecoes c
      WHERE c.id = colecao_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "usuario_colecao_jogos_delete_proprio"
  ON public.usuario_colecao_jogos
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.usuario_colecoes c
      WHERE c.id = colecao_id AND c.user_id = auth.uid()
    )
  );

-- 6. Índices para consultas rápidas por usuário e coleção
CREATE INDEX IF NOT EXISTS idx_usuario_colecoes_user_created
  ON public.usuario_colecoes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_usuario_colecao_jogos_colecao_created
  ON public.usuario_colecao_jogos (colecao_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_usuario_colecao_jogos_user_colecao
  ON public.usuario_colecao_jogos (user_id, colecao_id);
