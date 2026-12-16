-- ============================================================================
-- DROIDPORT STORE — BANCO SECUNDÁRIO / COMUNIDADE (gtkitrxssdkncjpwzvjl)
-- Migração 004: Registro Imutável de Aceites Legais e Suporte à Exclusão de Conta
--
-- IMPORTANTE:
-- - Execute no SQL Editor do projeto Supabase SECUNDÁRIO (OAuth + Comunidade),
--   o mesmo projeto que já possui autenticação Google, `relatos_desempenho`,
--   `usuario_colecoes` e `usuario_historico_*`.
-- - A tabela `usuario_aceites_legais` é somente-adição (append-only):
--   * Usuários autenticados podem apenas consultar (SELECT) e registrar (INSERT)
--     os próprios aceites (`auth.uid() = user_id`).
--   * Usuários NÃO têm permissão de UPDATE, DELETE ou TRUNCATE, impedindo
--     adulteração ou exclusão de histórico de versões aceitas.
--   * Acesso anônimo (`anon`) e `PUBLIC` são totalmente revogados.
--   * Ao excluir a conta (via Edge Function `delete-user-account`), `service_role`
--     desvincula/anonimiza os registros (`user_id = NULL`, `conta_excluida_em = now()`)
--     para cumprimento de obrigação legal (art. 16, I da LGPD), preservando a
--     imutabilidade dos demais campos.
-- ============================================================================

-- 1. Tabela de aceites legais (Termos de Uso e Política de Privacidade)
CREATE TABLE IF NOT EXISTS public.usuario_aceites_legais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  termos_versao text NOT NULL,
  privacidade_versao text NOT NULL,
  termos_aceitos boolean NOT NULL,
  termos_aceitos_em timestamptz NOT NULL DEFAULT now(),
  privacidade_ciente boolean NOT NULL,
  privacidade_ciente_em timestamptz NOT NULL DEFAULT now(),
  app_versao text NULL,
  origem text NOT NULL DEFAULT 'first_use',
  aceito_em timestamptz NOT NULL DEFAULT now(),
  conta_excluida_em timestamptz NULL,
  CONSTRAINT chk_usuario_aceites_termos_true CHECK (termos_aceitos = true),
  CONSTRAINT chk_usuario_aceites_priv_true CHECK (privacidade_ciente = true),
  CONSTRAINT chk_usuario_aceites_termos_ver_len CHECK (
    char_length(btrim(termos_versao)) BETWEEN 1 AND 40
  ),
  CONSTRAINT chk_usuario_aceites_priv_ver_len CHECK (
    char_length(btrim(privacidade_versao)) BETWEEN 1 AND 40
  ),
  CONSTRAINT chk_usuario_aceites_app_ver_len CHECK (
    app_versao IS NULL OR char_length(btrim(app_versao)) BETWEEN 1 AND 40
  ),
  CONSTRAINT chk_usuario_aceites_origem CHECK (
    origem IN ('first_use', 'reconsent', 'post_login_sync')
  )
);

-- 2. Trigger de integridade na inserção (garante timestamp do servidor e evita falsificação)
CREATE OR REPLACE FUNCTION public.enforce_usuario_aceite_legal_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.aceito_em := now();
  NEW.termos_versao := btrim(NEW.termos_versao);
  NEW.privacidade_versao := btrim(NEW.privacidade_versao);

  IF NEW.app_versao IS NOT NULL THEN
    NEW.app_versao := NULLIF(btrim(NEW.app_versao), '');
  END IF;

  IF NEW.termos_aceitos_em IS NULL THEN
    NEW.termos_aceitos_em := NEW.aceito_em;
  END IF;

  IF NEW.privacidade_ciente_em IS NULL THEN
    NEW.privacidade_ciente_em := NEW.aceito_em;
  END IF;

  IF current_user = 'authenticated' THEN
    NEW.user_id := auth.uid();
    NEW.conta_excluida_em := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_usuario_aceites_legais_before_insert ON public.usuario_aceites_legais;
CREATE TRIGGER trg_usuario_aceites_legais_before_insert
  BEFORE INSERT ON public.usuario_aceites_legais
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_usuario_aceite_legal_insert();

-- 3. Trigger de imutabilidade na atualização (permite apenas desvinculação/anonimização na exclusão da conta)
CREATE OR REPLACE FUNCTION public.enforce_usuario_aceite_legal_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.termos_versao IS DISTINCT FROM OLD.termos_versao
    OR NEW.privacidade_versao IS DISTINCT FROM OLD.privacidade_versao
    OR NEW.termos_aceitos IS DISTINCT FROM OLD.termos_aceitos
    OR NEW.termos_aceitos_em IS DISTINCT FROM OLD.termos_aceitos_em
    OR NEW.privacidade_ciente IS DISTINCT FROM OLD.privacidade_ciente
    OR NEW.privacidade_ciente_em IS DISTINCT FROM OLD.privacidade_ciente_em
    OR NEW.app_versao IS DISTINCT FROM OLD.app_versao
    OR NEW.origem IS DISTINCT FROM OLD.origem
    OR NEW.aceito_em IS DISTINCT FROM OLD.aceito_em
  THEN
    RAISE EXCEPTION 'Registros de aceite legal são imutáveis.';
  END IF;

  IF OLD.user_id IS NULL THEN
    RAISE EXCEPTION 'Registros de aceite legal já anonimizados não podem ser alterados.';
  END IF;

  IF NEW.user_id IS NOT NULL THEN
    RAISE EXCEPTION 'Apenas a desvinculação (user_id = NULL) na exclusão de conta é permitida.';
  END IF;

  NEW.conta_excluida_em := COALESCE(NEW.conta_excluida_em, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_usuario_aceites_legais_before_update ON public.usuario_aceites_legais;
CREATE TRIGGER trg_usuario_aceites_legais_before_update
  BEFORE UPDATE ON public.usuario_aceites_legais
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_usuario_aceite_legal_immutability();

-- 4. Privilégios mínimos (sem acesso anônimo; sem UPDATE/DELETE/TRUNCATE para authenticated)
REVOKE ALL ON TABLE public.usuario_aceites_legais FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.usuario_aceites_legais TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.usuario_aceites_legais TO service_role;

-- 5. Row Level Security (RLS) rigorosa + FORCE ROW LEVEL SECURITY
ALTER TABLE public.usuario_aceites_legais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_aceites_legais FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'usuario_aceites_legais'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuario_aceites_legais;', pol.policyname);
  END LOOP;
END $$;

-- Usuário autenticado lê apenas os próprios registros de aceite
CREATE POLICY "usuario_aceites_select_proprio"
  ON public.usuario_aceites_legais
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Usuário autenticado pode apenas inserir o próprio aceite com ambas confirmações verdadeiras
CREATE POLICY "usuario_aceites_insert_proprio"
  ON public.usuario_aceites_legais
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND termos_aceitos = true
    AND privacidade_ciente = true
    AND conta_excluida_em IS NULL
  );

-- Nota: intencionalmente NÃO existem políticas de UPDATE nem DELETE para `authenticated` ou `anon`.

-- 6. Índices (evita duplicatas do mesmo par de versões por usuário ativo, mantendo todo o histórico anterior)
CREATE UNIQUE INDEX IF NOT EXISTS uq_usuario_aceites_user_versoes_ativo
  ON public.usuario_aceites_legais (user_id, termos_versao, privacidade_versao)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_usuario_aceites_user_data_desc
  ON public.usuario_aceites_legais (user_id, aceito_em DESC)
  WHERE user_id IS NOT NULL;

-- 7. Garante que `relatos_desempenho` possa ser removido pelo `service_role` e mantém RLS ativa
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'relatos_desempenho'
  ) THEN
    GRANT SELECT, DELETE ON TABLE public.relatos_desempenho TO service_role;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'usuario_colecoes'
  ) THEN
    GRANT SELECT, DELETE ON TABLE public.usuario_colecoes TO service_role;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'usuario_colecao_jogos'
  ) THEN
    GRANT SELECT, DELETE ON TABLE public.usuario_colecao_jogos TO service_role;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'usuario_historico_visualizacoes'
  ) THEN
    GRANT SELECT, DELETE ON TABLE public.usuario_historico_visualizacoes TO service_role;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'usuario_historico_downloads'
  ) THEN
    GRANT SELECT, DELETE ON TABLE public.usuario_historico_downloads TO service_role;
  END IF;
END $$;

-- 8. Recarrega cache de schema do PostgREST
NOTIFY pgrst, 'reload schema';
