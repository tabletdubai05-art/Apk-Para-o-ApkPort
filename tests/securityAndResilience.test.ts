import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSafeAndroidP2PIntentUrl,
  buildSafeArchiveServerUrl,
  computeSha256Hex,
  isPlayStoreUrl,
  parseSafeArchiveOrgDownloadUrl,
  parseSafeYoutubeEmbedUrl,
  sanitizeApkUpdateUrl,
  sanitizeDirectDownloadUrl,
  sanitizeDiscordUrl,
  sanitizeExternalItemUrl,
  sanitizeImageUrl,
  sanitizeMagnetUri,
  sanitizeP2PTorrentUrl,
  sanitizeSha256Hex,
  verifySha256Hex,
} from '../src/utils/urlSecurity';
import {
  parsePhotos,
  parseTutorials,
  parseVideoSource,
  resolveGameFiles,
} from '../src/utils/formatters';
import { parsePkceOAuthCallback } from '../src/lib/communitySupabase';
import {
  clearAllQueryCache,
  dedupeInFlight,
  formatFriendlySupabaseError,
  getCachedValue,
  invalidateCacheKey,
  RateLimitOrUnavailableError,
  setCachedValue,
  withRetryOnTransientError,
} from '../src/utils/supabaseResilience';
import {
  compareSemver,
  isGameCompatibleWithInstalledVersion,
  isRemoteVersionGreater,
} from '../src/utils/versioning';
import {
  buildResolvedUserCollections,
  resolveUserCollectionCover,
  sanitizeCollectionName,
} from '../src/services/userCollections';
import {
  getHistoryTimeGroup,
  getRecordedDownloadStatus,
  getViewHistoryStorageKey,
  matchesHistoryPeriodFilter,
  mergeDownloadHistoryEntries,
  sanitizeCloudCapaUrl,
  sortAndDedupeViewHistory,
  upsertLocalViewHistory,
} from '../src/services/userHistory';
import {
  getNativeAdStyleForTheme,
  isValidAdMobUnitId,
  resolveAdMobNativeConfig,
  shouldRenderNativeAdAfterIndex,
  TEST_NATIVE_AD_UNIT_ID,
} from '../src/services/admobNative';
import type {
  DownloadHistoryEntry,
  DownloadTask,
  Jogo,
  UsuarioColecao,
  UsuarioColecaoJogo,
  ViewHistoryEntry,
} from '../src/types/game';

describe('urlSecurity — Proteção de URLs, APK Updates, Archive.org, Magnet & Intents', () => {
  it('bloqueia esquemas perigosos (javascript:, file:, data:, intent:, blob:) em todas as funções', () => {
    const malicious = [
      'javascript:alert(1)',
      'JAVASCRIPT:fetch("https://evil.test")',
      'file:///etc/passwd',
      'file:///sdcard/Download/evil.apk',
      'data:text/html,<script>alert(1)</script>',
      'intent://evil#Intent;package=com.evil;end',
      'vbscript:msgbox(1)',
      'blob:https://droidport.store/123',
      '//evil.example/payload.apk',
    ];

    for (const url of malicious) {
      assert.equal(sanitizeApkUpdateUrl(url), null, `APK devia bloquear: ${url}`);
      assert.equal(sanitizeDirectDownloadUrl(url), null, `Direct devia bloquear: ${url}`);
      assert.equal(sanitizeDiscordUrl(url), null, `Discord devia bloquear: ${url}`);
      assert.equal(sanitizeImageUrl(url), null, `Image devia bloquear: ${url}`);
      assert.equal(sanitizeMagnetUri(url), null, `Magnet devia bloquear: ${url}`);
      assert.equal(sanitizeP2PTorrentUrl(url), null, `P2P devia bloquear: ${url}`);
      assert.equal(buildSafeAndroidP2PIntentUrl(url), null, `Intent devia bloquear: ${url}`);
    }
  });

  it('exige HTTPS e host homologado em link_apk de atualização', () => {
    assert.equal(
      sanitizeApkUpdateUrl('http://github.com/droidport/store/releases/download/v1/app.apk'),
      null
    );
    assert.equal(
      sanitizeApkUpdateUrl('https://evil-mirror.example/DroidPort.apk'),
      null
    );
    assert.equal(
      sanitizeApkUpdateUrl('https://127.0.0.1/DroidPort.apk'),
      null
    );
    assert.equal(
      sanitizeApkUpdateUrl('https://user:pass@github.com/org/repo/app.apk'),
      null
    );
    assert.equal(
      sanitizeApkUpdateUrl('https://github.com/droidport/store/releases/download/v1.0.26/DroidPort-Store.apk'),
      'https://github.com/droidport/store/releases/download/v1.0.26/DroidPort-Store.apk'
    );
    assert.equal(
      sanitizeApkUpdateUrl('https://mfwzkzywxvbbonsshjgh.supabase.co/storage/v1/object/public/apks/store.apk'),
      'https://mfwzkzywxvbbonsshjgh.supabase.co/storage/v1/object/public/apks/store.apk'
    );
  });

  it('valida links do Discord aceitando apenas domínios oficiais e HTTPS', () => {
    assert.equal(sanitizeDiscordUrl('discord.gg/droidport'), 'https://discord.gg/droidport');
    assert.equal(sanitizeDiscordUrl('http://discord.com/invite/abc'), 'https://discord.com/invite/abc');
    assert.equal(sanitizeDiscordUrl('https://discord.gg.evil.com/fake'), null);
    assert.equal(sanitizeDiscordUrl('https://t.me/fakegroup'), null);
  });

  it('protege resolução do Archive.org contra SSRF, host spoofing e path traversal', () => {
    const valid = parseSafeArchiveOrgDownloadUrl('https://archive.org/details/cat-quest-port/game.apk');
    assert.ok(valid);
    assert.equal(valid.itemId, 'cat-quest-port');
    assert.equal(valid.filePath, 'game.apk');
    assert.equal(valid.normalizedUrl, 'https://archive.org/download/cat-quest-port/game.apk');

    assert.equal(
      parseSafeArchiveOrgDownloadUrl('https://archive.org.evil.com/download/item/file.apk'),
      null
    );
    assert.equal(
      parseSafeArchiveOrgDownloadUrl('https://archive.org/download/../etc/passwd'),
      null
    );

    assert.equal(
      buildSafeArchiveServerUrl('ia800100.us.archive.org', '/12/items/cat-quest', 'game.apk'),
      'https://ia800100.us.archive.org/12/items/cat-quest/game.apk'
    );
    assert.equal(
      buildSafeArchiveServerUrl('169.254.169.254', '/latest/meta-data', 'iam'),
      null
    );
    assert.equal(
      buildSafeArchiveServerUrl('ia800100.us.archive.org.attacker.com', '/12/items', 'a.apk'),
      null
    );
    assert.equal(
      buildSafeArchiveServerUrl('ia800100.us.archive.org', '/12/../../secret', 'a.apk'),
      null
    );
  });

  it('valida Magnet URI e bloqueia parâmetros #Intent; injetados', () => {
    const validHex = 'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567&dn=GamePort';
    assert.equal(sanitizeMagnetUri(validHex), validHex);

    const safeIntent = buildSafeAndroidP2PIntentUrl(validHex);
    assert.ok(safeIntent);
    assert.ok(safeIntent.includes('package=org.proninyaroslav.libretorrent'));
    assert.ok(safeIntent.includes('scheme=magnet'));

    // Tentativas de injeção de componente/fallback via Intent URI
    const injected =
      'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567#Intent;package=com.evil;S.browser_fallback_url=javascript:alert(1);end';
    assert.equal(sanitizeMagnetUri(injected), null);
    assert.equal(buildSafeAndroidP2PIntentUrl(injected), null);

    // Hash inválido
    assert.equal(sanitizeMagnetUri('magnet:?xt=urn:btih:short'), null);
  });

  it('calcula e valida checksum SHA-256 para integridade de arquivos', async () => {
    const payload = new TextEncoder().encode('droidport-apk-test-binary');
    const hex = await computeSha256Hex(payload);
    assert.ok(sanitizeSha256Hex(hex));
    assert.equal(await verifySha256Hex(payload, hex), true);
    assert.equal(await verifySha256Hex(payload, '0'.repeat(64)), false);
    assert.equal(sanitizeSha256Hex('not-a-sha256'), undefined);
  });

  it('extrai apenas embeds seguros do YouTube', () => {
    assert.equal(
      parseSafeYoutubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
      'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
    );
    assert.equal(parseSafeYoutubeEmbedUrl('https://youtu.be/../../evil'), null);
  });
});

describe('formatters — Sanitização de Catálogo, Fotos, Vídeos e Tutoriais', () => {
  it('remove URLs maliciosas preservando itens válidos do catálogo', () => {
    const mockGame: Jogo = {
      id: 42,
      titulo: 'Cat Quest Port',
      categoria: 'RPG, Aventura',
      versao: '1.2.0',
      tamanho: '450 MB',
      destaque: true,
      descricao: 'Port de teste',
      capa_url: 'https://cdn.example.com/cover.jpg',
      fotos_urls: 'https://cdn.example.com/1.jpg, javascript:alert(1), /local/img.png',
      video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      arquivos: [
        {
          nome: 'APK Seguro',
          url: 'https://archive.org/download/cat-quest/catquest.apk',
          torrent_url: 'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567',
        },
        {
          nome: 'Arquivo Malicioso',
          url: 'javascript:alert(document.cookie)',
          torrent_url: 'intent://x#Intent;package=com.evil;end',
        },
      ],
      tutoriais: JSON.stringify([
        { titulo: 'Guia Oficial', url: 'https://youtube.com/watch?v=dQw4w9WgXcQ' },
        { titulo: 'Payload XSS', url: 'javascript:alert(1)' },
      ]),
    };

    assert.deepEqual(parsePhotos(mockGame.fotos_urls), [
      'https://cdn.example.com/1.jpg',
      '/local/img.png',
    ]);

    const video = parseVideoSource(mockGame.video_url);
    assert.deepEqual(video, {
      type: 'youtube',
      src: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    });

    const files = resolveGameFiles(mockGame);
    assert.equal(files.length, 1);
    assert.equal(files[0].nome, 'APK Seguro');

    const tutorials = parseTutorials(mockGame.tutoriais);
    assert.equal(tutorials.length, 1);
    assert.equal(tutorials[0].titulo, 'Guia Oficial');
  });

  it('preserva GIFs em data:image/gif;base64 sem quebrar na vírgula interna e mantém ordem', () => {
    const base64Gif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    const raw = `https://cdn.example.com/1.gif, ${base64Gif}, https://cdn.example.com/clip.mp4`;

    assert.deepEqual(parsePhotos(raw), [
      'https://cdn.example.com/1.gif',
      base64Gif,
      'https://cdn.example.com/clip.mp4',
    ]);
  });

  it('suporta itens tipo "link" sem herdar tamanho/torrent e preserva tipo "normal"', () => {
    const mockWithLinks: Jogo = {
      id: 99,
      titulo: 'Game With Companion',
      categoria: 'Ação',
      versao: '1.0.0',
      tamanho: '1.2 GB',
      destaque: false,
      descricao: 'Teste',
      capa_url: 'https://cdn.example.com/cover.jpg',
      torrent_url: 'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567',
      arquivos: [
        {
          tipo: 'link',
          nome: 'Baixar App na Play Store',
          url: 'https://play.google.com/store/apps/details?id=org.emulator.app',
          tamanho: '50 MB',
          torrent_url: 'magnet:?xt=urn:btih:abcdef0123456789abcdef0123456789abcdef01',
        },
        {
          tipo: 'link',
          nome: 'Link Malicioso',
          url: 'javascript:alert(1)',
        },
        {
          nome: 'APK Principal',
          tamanho: '1.2 GB',
          url: 'https://archive.org/download/game/game.apk',
        },
      ],
    };

    const resolved = resolveGameFiles(mockWithLinks);
    assert.equal(resolved.length, 2);

    assert.equal(resolved[0].tipo, 'link');
    assert.equal(resolved[0].nome, 'Baixar App na Play Store');
    assert.equal(
      resolved[0].url,
      'https://play.google.com/store/apps/details?id=org.emulator.app'
    );
    assert.equal(resolved[0].tamanho, undefined);
    assert.equal(resolved[0].torrent_url, null);
    assert.equal(isPlayStoreUrl(resolved[0].url), true);

    assert.equal(resolved[1].tipo, 'normal');
    assert.equal(resolved[1].nome, 'APK Principal');
    assert.equal(resolved[1].tamanho, '1.2 GB');
    assert.equal(
      resolved[1].torrent_url,
      'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567'
    );

    assert.equal(
      sanitizeExternalItemUrl('market://details?id=com.example.app'),
      'market://details?id=com.example.app'
    );
    assert.equal(sanitizeExternalItemUrl('intent://evil#Intent;end'), null);
    assert.equal(isPlayStoreUrl('https://example.com/emulator'), false);
  });
});

describe('versioning — Compatibilidade por versao_minima e SemVer', () => {
  it('compara versões major.minor.patch e filtra jogos pelo APK instalado', () => {
    assert.equal(compareSemver('1.0.26', '1.0.33'), -1);
    assert.equal(compareSemver('1.0.34', '1.0.34'), 0);
    assert.equal(compareSemver('1.1.0', '1.0.99'), 1);
    assert.equal(isRemoteVersionGreater('1.0.35', '1.0.34'), true);

    assert.equal(isGameCompatibleWithInstalledVersion('1.0.26', '1.0.33'), false);
    assert.equal(isGameCompatibleWithInstalledVersion('1.0.33', '1.0.33'), true);
    assert.equal(isGameCompatibleWithInstalledVersion('1.0.35', '1.0.33'), true);
    assert.equal(isGameCompatibleWithInstalledVersion('1.0.26', null), true);
    assert.equal(isGameCompatibleWithInstalledVersion('1.0.26', ''), true);
  });
});

describe('communitySupabase — OAuth PKCE Callback Parser', () => {
  it('aceita callback PKCE válido com ?code= e rejeita tokens implícitos na URL', () => {
    const valid = parsePkceOAuthCallback('droidport://login-callback?code=pkce_code_12345');
    assert.deepEqual(valid, { valid: true, code: 'pkce_code_12345' });

    // Rejeita token implícito legado em fragmento ou query sem code PKCE
    assert.deepEqual(
      parsePkceOAuthCallback('droidport://login-callback#access_token=abc&refresh_token=xyz'),
      { valid: false }
    );
    assert.deepEqual(
      parsePkceOAuthCallback('droidport://login-callback?access_token=abc'),
      { valid: false }
    );

    // Rejeita host/scheme falsificado
    assert.deepEqual(
      parsePkceOAuthCallback('droidport://login-callback.evil.com?code=123'),
      { valid: false }
    );
    assert.deepEqual(
      parsePkceOAuthCallback('https://evil.example/login-callback?code=123'),
      { valid: false }
    );

    // Propaga erro explícito do provedor OAuth
    assert.deepEqual(
      parsePkceOAuthCallback('droidport://login-callback?error_description=access_denied'),
      { valid: true, error: 'access_denied' }
    );
  });
});

describe('supabaseResilience — Cache TTL, Deduplicação e Retry 429/503', () => {
  it('deduplica chamadas simultâneas para a mesma chave', async () => {
    clearAllQueryCache();
    let executions = 0;

    const factory = async () => {
      executions += 1;
      await new Promise((r) => setTimeout(r, 15));
      return 'ok';
    };

    const [a, b, c] = await Promise.all([
      dedupeInFlight('catalog:test', factory),
      dedupeInFlight('catalog:test', factory),
      dedupeInFlight('catalog:test', factory),
    ]);

    assert.equal(executions, 1);
    assert.equal(a, 'ok');
    assert.equal(b, 'ok');
    assert.equal(c, 'ok');
  });

  it('armazena e invalida cache com TTL', () => {
    clearAllQueryCache();
    setCachedValue('k1', { items: [1, 2] }, 5_000);
    assert.deepEqual(getCachedValue('k1'), { items: [1, 2] });
    invalidateCacheKey('k1');
    assert.equal(getCachedValue('k1'), null);
  });

  it('faz retry em HTTP 429/503 e não faz retry em erro 403/400', async () => {
    let attempts = 0;
    const recovered = await withRetryOnTransientError(
      async () => {
        attempts += 1;
        if (attempts < 2) {
          throw { status: 429, message: 'Too Many Requests' };
        }
        return 'recuperado';
      },
      { maxRetries: 2, baseDelayMs: 5, maxDelayMs: 10 }
    );
    assert.equal(recovered, 'recuperado');
    assert.equal(attempts, 2);

    let forbiddenAttempts = 0;
    await assert.rejects(
      () =>
        withRetryOnTransientError(
          async () => {
            forbiddenAttempts += 1;
            throw { status: 403, message: 'Forbidden' };
          },
          { maxRetries: 2, baseDelayMs: 5, maxDelayMs: 10 }
        ),
      (err: unknown) => (err as { status?: number })?.status === 403
    );
    assert.equal(forbiddenAttempts, 1);

    const errMsg = formatFriendlySupabaseError(
      new RateLimitOrUnavailableError(429),
      'Erro genérico'
    );
    assert.ok(errMsg.includes('HTTP 429'));
  });
});

describe('userCollections — Coleções Personalizadas, Capas e Sanitização', () => {
  it('sanitiza nome da coleção removendo caracteres de controle e respeitando limite', () => {
    assert.equal(
      sanitizeCollectionName('  Meus\n  RPGs\tFavoritos  '),
      'Meus RPGs Favoritos'
    );
    assert.equal(sanitizeCollectionName('   '), '');
    assert.equal(sanitizeCollectionName('A'.repeat(120)).length, 80);
  });

  it('resolve capa automática, capa escolhida manualmente e evita duplicatas sem duplicar jogos', () => {
    const game1: Jogo = {
      id: 10,
      titulo: 'Hollow Knight',
      categoria: 'Aventura',
      versao: '1.5',
      tamanho: '1.1 GB',
      destaque: true,
      descricao: '',
      capa_url: 'https://cdn.example.com/hk.jpg',
    };
    const game2: Jogo = {
      id: 20,
      titulo: 'Celeste',
      categoria: 'Plataforma',
      versao: '1.4',
      tamanho: '500 MB',
      destaque: false,
      descricao: '',
      capa_url: 'https://cdn.example.com/celeste.jpg',
    };
    const jogosById = new Map<string, Jogo>([
      ['10', game1],
      ['20', game2],
    ]);

    const colAuto: UsuarioColecao = {
      id: 'col-1',
      user_id: 'user-1',
      nome: 'Quero jogar',
      capa_jogo_id: null,
      created_at: '2026-12-01T00:00:00Z',
    };
    const colCustomCover: UsuarioColecao = {
      id: 'col-2',
      user_id: 'user-1',
      nome: 'Jogos zerados',
      capa_jogo_id: '20',
      created_at: '2026-12-02T00:00:00Z',
    };
    const colEmpty: UsuarioColecao = {
      id: 'col-3',
      user_id: 'user-1',
      nome: 'Lista vazia',
      capa_jogo_id: '999',
      created_at: '2026-12-03T00:00:00Z',
    };

    const items: UsuarioColecaoJogo[] = [
      {
        id: 'i1',
        colecao_id: 'col-1',
        user_id: 'user-1',
        jogo_id: '10',
        created_at: '2026-12-01T00:01:00Z',
      },
      {
        id: 'i2',
        colecao_id: 'col-1',
        user_id: 'user-1',
        jogo_id: '10',
        created_at: '2026-12-01T00:02:00Z',
      },
      {
        id: 'i3',
        colecao_id: 'col-2',
        user_id: 'user-1',
        jogo_id: '10',
        created_at: '2026-12-02T00:01:00Z',
      },
      {
        id: 'i4',
        colecao_id: 'col-2',
        user_id: 'user-1',
        jogo_id: '20',
        created_at: '2026-12-02T00:02:00Z',
      },
    ];

    const resolved = buildResolvedUserCollections(
      [colAuto, colCustomCover, colEmpty],
      items,
      jogosById
    );

    assert.equal(resolved[0].games.length, 1);
    assert.equal(resolved[0].coverUrl, 'https://cdn.example.com/hk.jpg');

    assert.equal(resolved[1].games.length, 2);
    assert.equal(resolved[1].coverUrl, 'https://cdn.example.com/celeste.jpg');

    assert.equal(resolved[2].games.length, 0);
    assert.equal(resolved[2].coverUrl, '');

    assert.equal(
      resolveUserCollectionCover({ capa_jogo_id: '999' }, [game1, game2]),
      'https://cdn.example.com/hk.jpg'
    );
  });
});

describe('userHistory — Deduplicação, Agrupamento Temporal, Isolamento e Status Real de Downloads', () => {
  it('deduplica visualizações repetidas, ordena do mais recente ao mais antigo e separa jogo de app com mesmo ID', () => {
    const initial: ViewHistoryEntry[] = [
      {
        id: 'jogo::10',
        itemType: 'jogo',
        itemId: '10',
        titulo: 'Hollow Knight',
        capaUrl: 'https://cdn.example.com/hk.jpg',
        categoria: 'Metroidvania',
        viewedAt: 1_000,
      },
      {
        id: 'app::10',
        itemType: 'app',
        itemId: '10',
        titulo: 'RetroArch',
        capaUrl: 'https://cdn.example.com/ra.jpg',
        categoria: 'Emulador',
        viewedAt: 2_000,
      },
    ];

    const updated = upsertLocalViewHistory(initial, {
      itemType: 'jogo',
      itemId: '10',
      titulo: 'Hollow Knight\nEdição\tCompleta',
      capaUrl: 'javascript:alert(1)',
      categoria: 'Metroidvania',
      viewedAt: 5_000,
    });

    assert.equal(updated.length, 2);
    assert.equal(updated[0].itemType, 'jogo');
    assert.equal(updated[0].viewedAt, 5_000);
    assert.equal(updated[0].titulo, 'Hollow Knight Edição Completa');
    assert.equal(updated[0].capaUrl, null);
    assert.equal(updated[1].itemType, 'app');
    assert.equal(updated[1].viewedAt, 2_000);

    const deduped = sortAndDedupeViewHistory([
      ...updated,
      {
        id: 'dup',
        itemType: 'app',
        itemId: '10',
        titulo: 'RetroArch',
        capaUrl: 'https://cdn.example.com/ra.jpg',
        categoria: 'Emulador',
        viewedAt: 9_000,
      },
    ]);
    assert.equal(deduped.length, 2);
    assert.equal(deduped[0].itemType, 'app');
    assert.equal(deduped[0].viewedAt, 9_000);
  });

  it('classifica corretamente períodos Hoje, Ontem, Esta semana e Mais antigos', () => {
    const now = new Date(2026, 11, 5, 14, 30, 0); // 05/12/2026 14:30 local
    const todayMorning = new Date(2026, 11, 5, 8, 0, 0).getTime();
    const yesterday = new Date(2026, 11, 4, 21, 0, 0).getTime();
    const threeDaysAgo = new Date(2026, 11, 2, 12, 0, 0).getTime();
    const tenDaysAgo = new Date(2026, 10, 25, 12, 0, 0).getTime();

    assert.equal(getHistoryTimeGroup(todayMorning, now), 'hoje');
    assert.equal(getHistoryTimeGroup(yesterday, now), 'ontem');
    assert.equal(getHistoryTimeGroup(threeDaysAgo, now), 'semana');
    assert.equal(getHistoryTimeGroup(tenDaysAgo, now), 'antigos');

    assert.equal(matchesHistoryPeriodFilter(todayMorning, 'hoje', now), true);
    assert.equal(matchesHistoryPeriodFilter(yesterday, 'hoje', now), false);
    assert.equal(matchesHistoryPeriodFilter(threeDaysAgo, 'semana', now), true);
    assert.equal(matchesHistoryPeriodFilter(tenDaysAgo, 'semana', now), false);
    assert.equal(matchesHistoryPeriodFilter(tenDaysAgo, 'todos', now), true);
  });

  it('isola chaves de armazenamento local entre convidado e contas autenticadas', () => {
    const guestKey = getViewHistoryStorageKey(null);
    const userAKey = getViewHistoryStorageKey('uuid-user-a');
    const userBKey = getViewHistoryStorageKey('uuid-user-b');

    assert.notEqual(guestKey, userAKey);
    assert.notEqual(userAKey, userBKey);
    assert.ok(userAKey.includes('u_uuid-user-a'));
  });

  it('nunca inventa download concluído para redirecionamentos de navegador ou cliente P2P', () => {
    const browserEntry: DownloadHistoryEntry = {
      id: 't1',
      taskId: 't1',
      itemType: 'jogo',
      itemId: '42',
      titulo: 'Hollow Knight',
      arquivoNome: 'HK.apk',
      fileName: 'HK.apk',
      method: 'direct',
      mode: 'system-browser',
      status: 'completed',
      downloadedAt: 10_000,
    };

    const p2pEntry: DownloadHistoryEntry = {
      ...browserEntry,
      id: 't2',
      taskId: 't2',
      method: 'p2p',
      mode: 'p2p-intent',
      status: 'completed',
    };

    const errorEntry: DownloadHistoryEntry = {
      ...browserEntry,
      id: 't3',
      taskId: 't3',
      status: 'error',
      errorMessage: 'Link inválido ou bloqueado.',
    };

    assert.equal(getRecordedDownloadStatus(browserEntry).kind, 'redirected_browser');
    assert.equal(getRecordedDownloadStatus(p2pEntry).kind, 'sent_p2p');
    assert.deepEqual(getRecordedDownloadStatus(errorEntry), {
      kind: 'error',
      errorMessage: 'Link inválido ou bloqueado.',
    });
  });

  it('mescla downloads locais e da nuvem sem duplicar task_id e mantém ordem decrescente', () => {
    const localTasks: DownloadTask[] = [
      {
        taskId: 'task-1',
        gameId: '1',
        titulo: 'Game A',
        arquivoNome: 'a.apk',
        capa_url: 'https://cdn.example.com/a.jpg',
        versao: '1.0',
        tamanho: '200 MB',
        torrent_url: null,
        webseed_url: 'https://cdn.example.com/a.apk',
        status: 'completed',
        mode: 'system-browser',
        method: 'direct',
        progress: 100,
        downloadedBytes: 0,
        totalBytes: 0,
        speedBytesPerSec: 0,
        peers: 0,
        fileName: 'a.apk',
        initiatedAt: 5_000,
        updatedAt: 5_000,
      },
    ];

    const cloudEntries: DownloadHistoryEntry[] = [
      {
        id: 'cloud-1',
        taskId: 'task-1',
        itemType: 'jogo',
        itemId: '1',
        titulo: 'Game A',
        capaUrl: 'https://cdn.example.com/a.jpg',
        arquivoNome: 'a.apk',
        fileName: 'a.apk',
        versao: '1.0',
        tamanho: '200 MB',
        method: 'direct',
        mode: 'system-browser',
        status: 'completed',
        webseedUrl: 'https://cdn.example.com/a.apk',
        torrentUrl: null,
        downloadedAt: 4_000,
      },
      {
        id: 'cloud-2',
        taskId: 'task-2',
        itemType: 'jogo',
        itemId: '2',
        titulo: 'Game B',
        capaUrl: 'https://cdn.example.com/b.jpg',
        arquivoNome: 'b.apk',
        fileName: 'b.apk',
        versao: '2.0',
        tamanho: '500 MB',
        method: 'p2p',
        mode: 'p2p-intent',
        status: 'completed',
        webseedUrl: null,
        torrentUrl: 'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567',
        downloadedAt: 9_000,
      },
    ];

    const merged = mergeDownloadHistoryEntries(cloudEntries, localTasks);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].taskId, 'task-2');
    assert.equal(merged[1].taskId, 'task-1');
    assert.ok(merged[0].sourceTask);

    // Isolamento de tarefas locais por usuário autenticado
    const isolatedForOtherUser = mergeDownloadHistoryEntries(
      [],
      [{ ...localTasks[0], userId: 'user-a' }],
      'user-b'
    );
    assert.equal(isolatedForOtherUser.length, 0);

    const visibleForOwner = mergeDownloadHistoryEntries(
      [],
      [{ ...localTasks[0], userId: 'user-a' }],
      'user-a'
    );
    assert.equal(visibleForOwner.length, 1);

    // Segurança do limite de 2048 chars em capa_url enviada ao banco secundário
    assert.equal(
      sanitizeCloudCapaUrl('https://cdn.example.com/capa.jpg'),
      'https://cdn.example.com/capa.jpg'
    );
    assert.equal(
      sanitizeCloudCapaUrl(`data:image/png;base64,${'A'.repeat(2100)}`),
      null
    );
  });
});

describe('admobNative — Native Ads, Regras de Intervalo (a cada 3) e Temas', () => {
  it('renderiza exatamente 1 anúncio após cada 3 itens na listagem', () => {
    const total = 10;
    const positions = Array.from({ length: total }, (_, idx) =>
      shouldRenderNativeAdAfterIndex(idx, total)
    );
    assert.deepEqual(positions, [
      false,
      false,
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      false,
    ]);

    assert.equal(shouldRenderNativeAdAfterIndex(-1, total), false);
    assert.equal(shouldRenderNativeAdAfterIndex(10, total), false);
    assert.equal(shouldRenderNativeAdAfterIndex(0, 0), false);
  });

  it('usa ID de teste oficial do Google por padrão e valida IDs de produção', () => {
    assert.deepEqual(resolveAdMobNativeConfig({}), {
      adId: TEST_NATIVE_AD_UNIT_ID,
      isTesting: true,
    });

    assert.deepEqual(
      resolveAdMobNativeConfig({
        VITE_ADMOB_NATIVE_AD_UNIT_ID: 'invalid-id',
        VITE_ADMOB_TESTING: 'false',
      }),
      {
        adId: TEST_NATIVE_AD_UNIT_ID,
        isTesting: true,
      }
    );

    const prodUnitId = 'ca-app-pub-1234567890123456/1234567890';
    assert.equal(isValidAdMobUnitId(prodUnitId), true);
    assert.equal(isValidAdMobUnitId('ca-app-pub-123~456'), false);

    assert.deepEqual(
      resolveAdMobNativeConfig({
        VITE_ADMOB_NATIVE_AD_UNIT_ID: prodUnitId,
        VITE_ADMOB_TESTING: 'false',
      }),
      {
        adId: prodUnitId,
        isTesting: false,
      }
    );

    assert.deepEqual(
      resolveAdMobNativeConfig({
        VITE_ADMOB_NATIVE_AD_UNIT_ID: prodUnitId,
        VITE_ADMOB_TESTING: 'true',
      }),
      {
        adId: TEST_NATIVE_AD_UNIT_ID,
        isTesting: true,
      }
    );
  });

  it('gera estilos nativos coerentes para os temas Escuro, Claro e Roxo', () => {
    const dark = getNativeAdStyleForTheme('dark');
    const light = getNativeAdStyleForTheme('light');
    const purple = getNativeAdStyleForTheme('purple');

    assert.equal(dark.backgroundColor, '#1B1924');
    assert.equal(dark.callToActionBackgroundColor, '#6366F1');
    assert.equal(light.backgroundColor, '#FFFFFF');
    assert.equal(light.headlineColor, '#111827');
    assert.equal(purple.backgroundColor, '#20143A');
    assert.equal(purple.callToActionBackgroundColor, '#9333EA');
  });
});


