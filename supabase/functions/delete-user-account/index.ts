import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

/**
 * Supabase Edge Function: `delete-user-account`
 * Destino: projeto Supabase SECUNDÁRIO (OAuth Google + Comunidade — gtkitrxssdkncjpwzvjl).
 *
 * Segurança:
 * - Usa exclusivamente `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` via variáveis de ambiente do servidor.
 * - Identifica o usuário EXCLUSIVAMENTE a partir do JWT Bearer validado em `auth.getUser(token)`.
 *   Nunca confia em `user_id` enviado no corpo da requisição.
 * - Restringe CORS a origens explicitamente permitidas (Capacitor/localhost + `ALLOWED_ORIGINS`), sem `*`.
 * - Remove apenas registros pertencentes a `user.id`, anonimiza `usuario_aceites_legais`
 *   (cumprimento de obrigação legal — art. 16, I da LGPD) e remove a conta via `auth.admin.deleteUser`.
 * - Aborta com erro HTTP 500 se qualquer tabela existente falhar (nunca retorna falso sucesso).
 */

const DEFAULT_ALLOWED_ORIGINS = new Set([
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost',
  'https://localhost',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
]);

function getAllowedOrigins(): Set<string> {
  const allowed = new Set(DEFAULT_ALLOWED_ORIGINS);
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '').trim();
  if (extra) {
    for (const raw of extra.split(',')) {
      const cleaned = raw.trim().replace(/\/+$/, '');
      if (cleaned) {
        try {
          const parsed = new URL(cleaned);
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            allowed.add(parsed.origin);
          }
        } catch {
          // Ignora origem malformada
        }
      }
    }
  }
  return allowed;
}

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code ?? '';
  const msg = (err.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

Deno.serve(async (req: Request) => {
  const originHeader = req.headers.get('origin');
  const allowedOrigins = getAllowedOrigins();

  if (originHeader && !allowedOrigins.has(originHeader)) {
    return jsonResponse(
      { deleted: false, error: 'Origem não autorizada.' },
      403,
      buildCorsHeaders(null)
    );
  }

  const corsHeaders = buildCorsHeaders(originHeader);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      { deleted: false, error: 'Método não permitido.' },
      405,
      corsHeaders
    );
  }

  const authHeader = req.headers.get('authorization') ?? '';
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = bearerMatch?.[1]?.trim();

  if (!token) {
    return jsonResponse(
      { deleted: false, error: 'Sessão de autenticação ausente.' },
      401,
      corsHeaders
    );
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(
      { deleted: false, error: 'Corpo da requisição inválido.' },
      400,
      corsHeaders
    );
  }

  const confirmation =
    payload &&
    typeof payload === 'object' &&
    typeof (payload as Record<string, unknown>).confirmation === 'string'
      ? ((payload as Record<string, unknown>).confirmation as string)
          .trim()
          .toUpperCase()
      : '';

  if (confirmation !== 'EXCLUIR') {
    return jsonResponse(
      { deleted: false, error: 'Confirmação explícita obrigatória.' },
      400,
      corsHeaders
    );
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').trim();
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { deleted: false, error: 'Configuração interna do servidor indisponível.' },
      500,
      corsHeaders
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: userData, error: userError } =
    await supabaseAdmin.auth.getUser(token);

  if (userError || !userData?.user?.id) {
    return jsonResponse(
      { deleted: false, error: 'Token inválido ou sessão expirada.' },
      401,
      corsHeaders
    );
  }

  const userId = userData.user.id;
  const deletedAt = new Date().toISOString();

  const summary: Record<string, number> = {
    viewsDeleted: 0,
    downloadsDeleted: 0,
    collectionItemsDeleted: 0,
    collectionsDeleted: 0,
    reportsDeleted: 0,
    consentsAnonymized: 0,
  };

  const tablesToDelete: Array<{ table: string; summaryKey: string }> = [
    { table: 'usuario_historico_visualizacoes', summaryKey: 'viewsDeleted' },
    { table: 'usuario_historico_downloads', summaryKey: 'downloadsDeleted' },
    { table: 'usuario_colecao_jogos', summaryKey: 'collectionItemsDeleted' },
    { table: 'usuario_colecoes', summaryKey: 'collectionsDeleted' },
    { table: 'relatos_desempenho', summaryKey: 'reportsDeleted' },
  ];

  for (const { table, summaryKey } of tablesToDelete) {
    const { data: removedRows, error: deleteError } = await supabaseAdmin
      .from(table)
      .delete()
      .eq('user_id', userId)
      .select('id');

    if (deleteError) {
      if (isMissingTableError(deleteError)) {
        continue;
      }
      return jsonResponse(
        {
          deleted: false,
          error: 'Falha ao remover os dados associados à conta.',
        },
        500,
        corsHeaders
      );
    }

    summary[summaryKey] = Array.isArray(removedRows) ? removedRows.length : 0;
  }

  // Desvincula/anonimiza registros de aceite legal para cumprimento de obrigação legal (art. 16, I LGPD)
  const { data: anonymizedRows, error: consentError } = await supabaseAdmin
    .from('usuario_aceites_legais')
    .update({
      user_id: null,
      conta_excluida_em: deletedAt,
    })
    .eq('user_id', userId)
    .select('id');

  if (consentError && !isMissingTableError(consentError)) {
    return jsonResponse(
      {
        deleted: false,
        error: 'Falha ao desvincular os registros históricos de aceite.',
      },
      500,
      corsHeaders
    );
  }
  summary.consentsAnonymized = Array.isArray(anonymizedRows)
    ? anonymizedRows.length
    : 0;

  // Remove definitivamente o usuário de autenticação
  const { error: authDeleteError } =
    await supabaseAdmin.auth.admin.deleteUser(userId);

  if (authDeleteError) {
    return jsonResponse(
      {
        deleted: false,
        error: 'Falha ao excluir a conta de autenticação.',
      },
      500,
      corsHeaders
    );
  }

  return jsonResponse(
    {
      deleted: true,
      deletedAt,
      summary,
    },
    200,
    corsHeaders
  );
});
