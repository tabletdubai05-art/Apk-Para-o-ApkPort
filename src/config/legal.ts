import type { AppLanguage } from '../i18n/translations';

/**
 * Versões oficiais dos documentos legais do DroidPort Store.
 * Ao realizar alterações relevantes (materiais), incremente a versão correspondente
 * e atualize `LEGAL_LAST_UPDATED_ISO` / `LEGAL_LAST_UPDATED_DISPLAY` para solicitar
 * um novo aceite explícito no aplicativo preservando o histórico anterior no banco.
 */
export const TERMS_VERSION = '1.0.0';
export const PRIVACY_VERSION = '1.0.0';
export const LEGAL_LAST_UPDATED_ISO = '2026-12-15';

export const LEGAL_LAST_UPDATED_DISPLAY: Record<AppLanguage, string> = {
  'pt-BR': '15/12/2026',
  en: 'December 15, 2026',
  es: '15/12/2026',
};

/**
 * Palavra de confirmação exibida e exigida na tela de exclusão de conta por idioma.
 * O valor canônico enviado ao servidor após validação é sempre `CANONICAL_DELETE_CONFIRMATION`.
 */
export const CANONICAL_DELETE_CONFIRMATION = 'EXCLUIR';

export const DELETE_CONFIRMATION_WORDS: Record<AppLanguage, string> = {
  'pt-BR': 'EXCLUIR',
  en: 'DELETE',
  es: 'ELIMINAR',
};

/** Janela de autenticação recente considerada válida antes de excluir a conta (15 min). */
export const REAUTH_MAX_AGE_MS = 15 * 60 * 1000;

export type LegalDocumentType = 'terms' | 'privacy';
export type LegalViewType = 'terms' | 'privacy' | 'delete-account';

export interface LegalEnvSource {
  VITE_LEGAL_CONTROLLER_NAME?: unknown;
  VITE_LEGAL_CONTROLLER_DOCUMENT?: unknown;
  VITE_LEGAL_CONTACT_EMAIL?: unknown;
  VITE_LEGAL_DPO_NAME?: unknown;
  VITE_LEGAL_CITY_STATE?: unknown;
}

export type LegalPendingFieldKey =
  | 'controllerName'
  | 'controllerDocument'
  | 'contactEmail'
  | 'cityState';

export interface LegalContactConfig {
  controllerName: string | null;
  controllerDocument: string | null;
  contactEmail: string | null;
  dpoName: string | null;
  cityState: string | null;
  hasContactEmail: boolean;
  isFullyConfigured: boolean;
  pendingFields: LegalPendingFieldKey[];
}

export interface LegalDocumentSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

export interface LegalDocumentContent {
  type: LegalDocumentType;
  title: string;
  subtitle: string;
  version: string;
  updatedAtIso: string;
  updatedAtDisplay: string;
  intro: string;
  languageNotice?: string;
  sections: LegalDocumentSection[];
}

const SAFE_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function sanitizeEnvText(raw: unknown, maxLength: number): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeLegalContactEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (/[\u0000-\u001F\u007F]/.test(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254) return null;
  if (/[\u0000-\u0020\u007F<>()[\]\\,;:]/.test(trimmed)) return null;
  return SAFE_EMAIL_REGEX.test(trimmed) ? trimmed : null;
}

export function buildSafeMailtoHref(
  email: string | null,
  subject?: string
): string | null {
  const safeEmail = sanitizeLegalContactEmail(email);
  if (!safeEmail) return null;
  const cleanSubject = sanitizeEnvText(subject, 160);
  if (!cleanSubject) {
    return `mailto:${encodeURIComponent(safeEmail)}`;
  }
  return `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(cleanSubject)}`;
}

function getRuntimeLegalEnv(): LegalEnvSource {
  try {
    const metaEnv = (import.meta as unknown as { env?: LegalEnvSource })?.env;
    return metaEnv ?? {};
  } catch {
    return {};
  }
}

/**
 * Configuração centralizada de identificação do responsável e canal oficial de privacidade.
 * Nunca fabrica e-mail, razão social, CPF/CNPJ ou cidade: campos vazios retornam `null`
 * para que a interface indique explicitamente que estão pendentes de preenchimento.
 */
export function resolveLegalContactConfig(
  env: LegalEnvSource = getRuntimeLegalEnv()
): LegalContactConfig {
  const controllerName = sanitizeEnvText(env.VITE_LEGAL_CONTROLLER_NAME, 140);
  const controllerDocument = sanitizeEnvText(
    env.VITE_LEGAL_CONTROLLER_DOCUMENT,
    40
  );
  const contactEmail = sanitizeLegalContactEmail(env.VITE_LEGAL_CONTACT_EMAIL);
  const dpoName = sanitizeEnvText(env.VITE_LEGAL_DPO_NAME, 120);
  const cityState = sanitizeEnvText(env.VITE_LEGAL_CITY_STATE, 100);

  const pendingFields: LegalPendingFieldKey[] = [];
  if (!controllerName) pendingFields.push('controllerName');
  if (!controllerDocument) pendingFields.push('controllerDocument');
  if (!contactEmail) pendingFields.push('contactEmail');
  if (!cityState) pendingFields.push('cityState');

  return {
    controllerName,
    controllerDocument,
    contactEmail,
    dpoName,
    cityState,
    hasContactEmail: Boolean(contactEmail),
    isFullyConfigured: pendingFields.length === 0,
    pendingFields,
  };
}

export function getPendingFieldMarker(language: AppLanguage): string {
  if (language === 'en') return '[Pending completion by the app operator]';
  if (language === 'es') return '[Pendiente de completar por el responsable]';
  return '[Pendente de preenchimento pelo responsável]';
}

export function getPendingFieldLabel(
  field: LegalPendingFieldKey,
  language: AppLanguage
): string {
  const labels: Record<AppLanguage, Record<LegalPendingFieldKey, string>> = {
    'pt-BR': {
      controllerName: 'Nome / Razão social do responsável',
      controllerDocument: 'CPF ou CNPJ do responsável',
      contactEmail: 'E-mail oficial de contato e privacidade',
      cityState: 'Cidade / UF do responsável',
    },
    en: {
      controllerName: 'Controller name / legal entity',
      controllerDocument: 'Controller tax ID (CPF/CNPJ)',
      contactEmail: 'Official privacy & support email',
      cityState: 'City / State',
    },
    es: {
      controllerName: 'Nombre o razón social del responsable',
      controllerDocument: 'Documento fiscal (CPF/CNPJ)',
      contactEmail: 'Correo oficial de contacto y privacidad',
      cityState: 'Ciudad / Estado',
    },
  };
  return labels[language][field];
}

export function isDeletionConfirmationValid(
  input: string,
  language: AppLanguage
): boolean {
  if (typeof input !== 'string') return false;
  const normalized = input.trim().toUpperCase();
  if (!normalized) return false;
  const expected = DELETE_CONFIRMATION_WORDS[language] || CANONICAL_DELETE_CONFIRMATION;
  return normalized === expected;
}

export function getLegalDocument(
  type: LegalDocumentType,
  language: AppLanguage,
  contact: LegalContactConfig = resolveLegalContactConfig()
): LegalDocumentContent {
  const pending = getPendingFieldMarker(language);
  const controllerName = contact.controllerName ?? pending;
  const controllerDoc = contact.controllerDocument ?? pending;
  const contactEmail = contact.contactEmail ?? pending;
  const dpoName = contact.dpoName ?? pending;
  const cityState = contact.cityState ?? pending;
  const updatedAtDisplay = LEGAL_LAST_UPDATED_DISPLAY[language];

  if (language === 'en') {
    if (type === 'terms') {
      return {
        type: 'terms',
        title: 'Terms of Use',
        subtitle: 'Conditions for using DroidPort Store',
        version: TERMS_VERSION,
        updatedAtIso: LEGAL_LAST_UPDATED_ISO,
        updatedAtDisplay,
        intro:
          'These Terms of Use govern access to and use of the DroidPort Store application. By checking the acceptance box and continuing, you declare that you have read and agreed to these rules.',
        languageNotice:
          'This English version is provided for convenience. The Portuguese (Brazil) version serves as the governing reference.',
        sections: [
          {
            heading: '1. Identification and Acceptance',
            bullets: [
              `Application: DroidPort Store`,
              `Responsible party: ${controllerName}`,
              `Identification (CPF/CNPJ): ${controllerDoc}`,
              `Location: ${cityState}`,
              `Official contact email: ${contactEmail}`,
            ],
            paragraphs: [
              'Browsing the catalog does not require creating an account or signing in with Google. However, accepting these Terms of Use and acknowledging the Privacy Policy is required before using the app.',
            ],
          },
          {
            heading: '2. Purpose and Features',
            paragraphs: [
              'DroidPort Store is a catalog storefront focused on Android game ports and companion apps. Its features include browsing, search, category filters, local favorites, viewing and download history, optional cloud-synced custom collections, and community device compatibility reports.',
            ],
          },
          {
            heading: '3. Optional Google Account',
            paragraphs: [
              'You may optionally sign in with a Google account to submit, edit, or delete device performance reports, create and sync custom collections, and sync your viewing and download history.',
              'You are responsible for safeguarding access to your Google account and your device. Do not impersonate third parties or use automated means to abuse community features.',
            ],
          },
          {
            heading: '4. External Links, Direct Downloads, and P2P',
            paragraphs: [
              'Direct downloads are forwarded to the Android system browser or download manager. Peer-to-peer (P2P/magnet) links are forwarded to an external torrent client such as LibreTorrent. App links, tutorial videos, and the official Discord link open external services.',
              'DroidPort Store does not control the availability, speed, content, or security policies of external third-party websites or files, and cannot verify whether a download handed off to an external browser or torrent client completed successfully.',
            ],
          },
          {
            heading: '5. Community Reports and Acceptable Use',
            bullets: [
              'Each account may publish one performance report per game, which can be edited or deleted at any time by its author.',
              'Reports are displayed publicly on the corresponding game page.',
              'It is prohibited to submit unlawful, abusive, offensive, fraudulent, or spam content, expose third-party personal data, or attempt to bypass application security controls.',
            ],
          },
          {
            heading: '6. Advertising',
            paragraphs: [
              'Advertising is currently disabled in DroidPort Store.',
              'If advertising is enabled in future Android versions, the app may display native advertisements provided by Google AdMob in the Home, Games, Categories, and Apps listings. The Featured carousel, Favorites, History, Settings, item detail screens, and legal screens remain free of ads.',
            ],
          },
          {
            heading: '7. Intellectual Property',
            paragraphs: [
              'Trademarks, titles, logos, artwork, and third-party content referenced in the catalog belong to their respective owners. Rights holders may contact the official support channel for notices or removal requests.',
            ],
          },
          {
            heading: '8. Availability, Updates, and Liability',
            paragraphs: [
              'The app checks for new APK version availability and may display update prompts when enabled in Settings. We strive to keep the service stable, without guaranteeing uninterrupted availability.',
              'Nothing in these Terms limits or waives mandatory statutory consumer or data protection rights guaranteed under applicable Brazilian law.',
            ],
          },
          {
            heading: '9. Changes and Account Deletion',
            paragraphs: [
              'Material updates to these Terms will increment the document version and require a new explicit acceptance inside the app, while preserving records of prior acceptances.',
              'You may stop using the app at any time and request permanent deletion of your account and associated personal data via Settings → Legal information → Account deletion, or via the official contact channel.',
            ],
          },
        ],
      };
    }

    return {
      type: 'privacy',
      title: 'Privacy Policy',
      subtitle: 'How DroidPort Store handles your information',
      version: PRIVACY_VERSION,
      updatedAtIso: LEGAL_LAST_UPDATED_ISO,
      updatedAtDisplay,
      intro:
        'This Privacy Policy transparently explains what personal and device data DroidPort Store collects, stores, shares, and deletes, in accordance with the Brazilian General Data Protection Law (LGPD — Law No. 13.709/2018).',
      languageNotice:
        'This English version is provided for convenience. The Portuguese (Brazil) version serves as the governing reference.',
      sections: [
        {
          heading: '1. Data Controller and Privacy Contact',
          bullets: [
            `Controller: ${controllerName}`,
            `Identification (CPF/CNPJ): ${controllerDoc}`,
            `Data Protection Officer (DPO): ${dpoName}`,
            `Location: ${cityState}`,
            `Official privacy & support email: ${contactEmail}`,
          ],
          paragraphs: [
            'This channel receives requests for account deletion, access to personal data, correction of inaccurate information, and general privacy inquiries.',
          ],
        },
        {
          heading: '2. Data We Actually Process',
          bullets: [
            'Without an account (guest): preferences, favorites, local viewing history, local download records, and local legal acceptance records remain on your device only. We do not fabricate a user ID for guests.',
            'Optional Google sign-in (OAuth PKCE): account identifier, email address, display name, and profile photo URL provided by Google.',
            'Community performance reports: display name, profile photo URL, device brand, model, chipset, GPU, RAM, Android version, FPS, rating, and tags submitted by you (visible publicly on the game page).',
            'Custom collections: collection names, selected cover game reference, and linked catalog game IDs.',
            'Synced history: recently viewed games/apps (type, ID, title, cover URL, category, timestamp) and initiated download records (file name, version, size, method, status, timestamp, and catalog link metadata).',
            'Legal acceptance records: document versions, separate acceptance/acknowledgment flags and timestamps, app version, and consent origin.',
          ],
        },
        {
          heading: '3. Local Device Storage',
          paragraphs: [
            'The app uses localStorage (theme, language, auto-update toggle, view mode, favorites, local view history cache, legal acceptance record, and temporary sign-in return flags) and IndexedDB (local initiated download records).',
          ],
        },
        {
          heading: '4. Infrastructure and Third-Party Sharing',
          bullets: [
            'Catalog server (Supabase): public read of games, apps, categories, Discord invite link, and app version configuration.',
            'Account & community server (Supabase): Google authentication, performance reports, custom collections, synced history, and legal acceptance records, isolated per authenticated user.',
            'Google LLC (Google OAuth): optional sign-in when chosen by the user.',
            'Google AdMob (Android native builds only — currently disabled): ad display is temporarily turned off, and the app does not request ads or start the ad flow. If enabled in future versions, the Google Mobile Ads SDK may process device/advertising identifiers and diagnostics subject to Google privacy policies.',
            'External services opened by you: system browser, LibreTorrent, YouTube, Discord, and external download hosts.',
          ],
        },
        {
          heading: '5. Security, Retention, and Account Deletion',
          paragraphs: [
            'Data is transmitted over HTTPS and private account records are protected by per-user access isolation. Legal acceptance records are append-only and cannot be modified or deleted by users.',
            'When you confirm account deletion inside the app, your account authentication record, viewing history, download history, custom collections, and performance reports are permanently removed. Historical legal acceptance records are unlinked/anonymized (without keeping your account ID or profile data) strictly to comply with legal obligations (LGPD Art. 16).',
            'If automated deletion is temporarily unavailable, you may request manual deletion through the official privacy contact channel above.',
          ],
        },
        {
          heading: '6. Your Rights (LGPD Art. 18)',
          paragraphs: [
            'You may request confirmation of processing, access to your data, correction of incomplete or outdated data, anonymization, blocking, or deletion, information about sharing, and revocation of consent by contacting our official privacy channel.',
          ],
        },
      ],
    };
  }

  if (language === 'es') {
    if (type === 'terms') {
      return {
        type: 'terms',
        title: 'Términos de Uso',
        subtitle: 'Condiciones para utilizar DroidPort Store',
        version: TERMS_VERSION,
        updatedAtIso: LEGAL_LAST_UPDATED_ISO,
        updatedAtDisplay,
        intro:
          'Estos Términos de Uso regulan el acceso y el uso de la aplicación DroidPort Store. Al marcar la casilla de aceptación y continuar, declaras haber leído y aceptado estas condiciones.',
        languageNotice:
          'Esta versión en español se ofrece como referencia informativa. La versión en portugués (Brasil) prevalece como referencia oficial.',
        sections: [
          {
            heading: '1. Identificación y Aceptación',
            bullets: [
              `Aplicación: DroidPort Store`,
              `Responsable: ${controllerName}`,
              `Documento (CPF/CNPJ): ${controllerDoc}`,
              `Ubicación: ${cityState}`,
              `Correo oficial de contacto: ${contactEmail}`,
            ],
            paragraphs: [
              'No es obligatorio iniciar sesión con Google para navegar por el catálogo. Sin embargo, aceptar estos Términos de Uso y tomar conocimiento de la Política de Privacidad es obligatorio para utilizar la aplicación.',
            ],
          },
          {
            heading: '2. Objeto y Funcionalidades',
            paragraphs: [
              'DroidPort Store es un catálogo orientado a ports de juegos y aplicaciones para Android. Permite explorar, buscar, filtrar por categoría, guardar favoritos locales, consultar historial de vistas y descargas, crear colecciones personalizadas sincronizadas y publicar reportes de rendimiento de dispositivos.',
            ],
          },
          {
            heading: '3. Cuenta de Google Opcional',
            paragraphs: [
              'El inicio de sesión con Google es opcional y habilita la publicación/edición de reportes de rendimiento, colecciones personalizadas en la nube y sincronización del historial.',
              'Eres responsable de mantener segura tu cuenta de Google y tu dispositivo.',
            ],
          },
          {
            heading: '4. Enlaces Externos, Descargas Directas y P2P',
            paragraphs: [
              'Las descargas directas se envían al navegador o gestor de descargas nativo de Android. Los enlaces P2P/magnet se abren en un cliente externo como LibreTorrent. Los enlaces de aplicaciones, tutoriales y Discord conducen a servicios externos.',
              'DroidPort Store no controla el contenido, la disponibilidad ni las políticas de sitios externos de terceros, ni puede confirmar la finalización de descargas ejecutadas fuera de la aplicación.',
            ],
          },
          {
            heading: '5. Reportes de la Comunidad y Conducta',
            bullets: [
              'Cada cuenta puede enviar un reporte de rendimiento por juego, pudiendo editarlo o eliminarlo en cualquier momento.',
              'Los reportes se muestran públicamente en la página del juego.',
              'Está prohibido publicar contenido ilegal, ofensivo, fraudulento, spam, datos personales de terceros o intentar vulnerar los mecanismos de seguridad.',
            ],
          },
          {
            heading: '6. Publicidad',
            paragraphs: [
              'La exhibición de anuncios está actualmente desactivada en DroidPort Store.',
              'Si la publicidad se activa en futuras versiones para Android, la app podrá mostrar anuncios nativos de Google AdMob en Inicio, Juegos, Categorías y Apps, manteniendo sin anuncios Destacados, Favoritos, Historial, Ajustes, pantallas de detalles y pantallas legales.',
            ],
          },
          {
            heading: '7. Propiedad Intelectual',
            paragraphs: [
              'Las marcas, nombres, portadas y contenidos de terceros mostrados pertenecen a sus respectivos titulares. Cualquier notificación puede enviarse al canal oficial de contacto.',
            ],
          },
          {
            heading: '8. Disponibilidad, Actualizaciones y Responsabilidad',
            paragraphs: [
              'La app verifica si existen nuevas versiones del APK y puede mostrar avisos de actualización. Nada en estos Términos restringe derechos legales irrenunciables reconocidos por la legislación aplicable.',
            ],
          },
          {
            heading: '9. Cambios y Eliminación de Cuenta',
            paragraphs: [
              'Las actualizaciones relevantes incrementarán la versión del documento y solicitarán una nueva aceptación explícita, conservando el historial anterior.',
              'Puedes solicitar la eliminación permanente de tu cuenta y datos asociados en Ajustes → Información legal → Eliminación de cuenta, o mediante el canal oficial de contacto.',
            ],
          },
        ],
      };
    }

    return {
      type: 'privacy',
      title: 'Política de Privacidad',
      subtitle: 'Cómo tratamos tu información en DroidPort Store',
      version: PRIVACY_VERSION,
      updatedAtIso: LEGAL_LAST_UPDATED_ISO,
      updatedAtDisplay,
      intro:
        'Esta Política de Privacidad explica con transparencia qué datos recopila, almacena, comparte y elimina DroidPort Store, en conformidad con la Ley General de Protección de Datos de Brasil (LGPD — Ley nº 13.709/2018).',
      languageNotice:
        'Esta versión en español se ofrece como referencia informativa. La versión en portugués (Brasil) prevalece como referencia oficial.',
      sections: [
        {
          heading: '1. Responsable y Canal de Privacidad',
          bullets: [
            `Responsable: ${controllerName}`,
            `Documento (CPF/CNPJ): ${controllerDoc}`,
            `Encargado (DPO): ${dpoName}`,
            `Ubicación: ${cityState}`,
            `Correo oficial de privacidad y soporte: ${contactEmail}`,
          ],
          paragraphs: [
            'Este canal atiende solicitudes de eliminación de cuenta, acceso a datos personales, corrección de información y dudas sobre privacidad.',
          ],
        },
        {
          heading: '2. Datos que Tratamos',
          bullets: [
            'Sin cuenta (invitado): preferencias, favoritos, historial local y registro local de aceptación permanecen solo en tu dispositivo. Nunca inventamos un identificador de usuario.',
            'Inicio de sesión opcional con Google (OAuth PKCE): ID de cuenta, correo electrónico, nombre visible y URL de foto de perfil.',
            'Reportes de rendimiento: nombre, foto, marca, modelo, chipset, GPU, RAM, versión de Android, FPS, calificación y etiquetas (visibles públicamente en el juego).',
            'Colecciones personalizadas: nombre, portada elegida e IDs de juegos vinculados.',
            'Historial sincronizado: vistas recientes y descargas iniciadas (título, tipo, archivo, método, estado y fecha/hora).',
            'Registros de aceptación legal: versiones, indicadores separados de aceptación/conocimiento, fecha/hora y versión de la app.',
          ],
        },
        {
          heading: '3. Almacenamiento Local',
          paragraphs: [
            'Utilizamos localStorage (tema, idioma, actualizaciones automáticas, modo de vista, favoritos, caché local de historial y registro de aceptación legal) e IndexedDB (registros locales de descargas iniciadas).',
          ],
        },
        {
          heading: '4. Infraestructura y Terceros',
          bullets: [
            'Servidor de catálogo (Supabase): lectura pública de juegos, apps, categorías, enlace de Discord y configuración de versión.',
            'Servidor de cuenta y comunidad (Supabase): autenticación Google, reportes, colecciones, historial y aceptaciones legales, con aislamiento por usuario.',
            'Google LLC (OAuth): autenticación opcional cuando el usuario elige iniciar sesión.',
            'Google AdMob (solo Android — actualmente desactivado): la exhibición de anuncios está temporalmente desactivada y la app no solicita anuncios ni inicia el flujo publicitario. Si se activa en futuras versiones, el SDK Google Mobile Ads podrá tratar identificadores publicitarios/del dispositivo y diagnósticos según las políticas de Google.',
            'Servicios externos abiertos por ti: navegador del sistema, LibreTorrent, YouTube, Discord y servidores externos.',
          ],
        },
        {
          heading: '5. Seguridad, Retención y Eliminación',
          paragraphs: [
            'Al confirmar la eliminación de cuenta, se eliminan tu cuenta de autenticación, historial de vistas y descargas, colecciones personalizadas y reportes de rendimiento. Los registros históricos de aceptación legal se desvinculan/anonimizan para cumplir obligaciones legales (art. 16 de la LGPD).',
            'Si la eliminación automática no está disponible, puedes solicitarla manualmente por el canal oficial de contacto.',
          ],
        },
        {
          heading: '6. Tus Derechos (LGPD art. 18)',
          paragraphs: [
            'Puedes solicitar confirmación de tratamiento, acceso, corrección, anonimización, bloqueo o eliminación de datos, información sobre compartición y revocación de consentimiento mediante nuestro canal oficial.',
          ],
        },
      ],
    };
  }

  // Português (Brasil) — versão completa de referência
  if (type === 'terms') {
    return {
      type: 'terms',
      title: 'Termos de Uso',
      subtitle: 'Condições para utilizar o DroidPort Store',
      version: TERMS_VERSION,
      updatedAtIso: LEGAL_LAST_UPDATED_ISO,
      updatedAtDisplay,
      intro:
        'Estes Termos de Uso regulam o acesso e a utilização do aplicativo DroidPort Store. Ao marcar a caixa de aceite correspondente e clicar em "Continuar", você declara ter lido, compreendido e concordado com as condições abaixo.',
      sections: [
        {
          heading: '1. Identificação e Aceitação',
          bullets: [
            'Aplicativo: DroidPort Store',
            `Responsável pela operação: ${controllerName}`,
            `CPF/CNPJ do responsável: ${controllerDoc}`,
            `Cidade/UF: ${cityState}`,
            `E-mail oficial de contato: ${contactEmail}`,
          ],
          paragraphs: [
            'Você pode navegar pelo catálogo, pesquisar itens e salvar favoritos localmente sem criar conta nem fazer login com o Google. Contudo, o aceite destes Termos de Uso e a ciência da Política de Privacidade são obrigatórios para começar a utilizar o aplicativo.',
            'A simples abertura dos documentos não equivale a aceitação. Caso não concorde com estas condições, não utilize o aplicativo.',
          ],
        },
        {
          heading: '2. Objeto e Funcionalidades',
          paragraphs: [
            'O DroidPort Store é uma vitrine mobile-first voltada à organização e descoberta de catálogo de ports de jogos e aplicativos utilitários para Android. Entre as funcionalidades atualmente oferecidas estão:',
          ],
          bullets: [
            'Navegação por catálogo de jogos, destaques, categorias e aplicativos, com busca, ordenação e filtros.',
            'Favoritos salvos localmente no dispositivo.',
            'Histórico de visualizações e de downloads iniciados.',
            'Coleções personalizadas de jogos vinculadas à conta Google (quando conectado).',
            'Relatos da comunidade sobre desempenho de jogos em aparelhos Android.',
            'Verificação de disponibilidade de novas versões do aplicativo.',
          ],
        },
        {
          heading: '3. Conta Google e Recursos Opcionais',
          paragraphs: [
            'O login com conta Google é opcional e utilizado para habilitar recursos vinculados ao usuário, como publicar, editar ou excluir relatos de desempenho, criar e sincronizar coleções personalizadas e sincronizar o histórico de visualizações e downloads.',
            'Você é responsável pela segurança da sua conta Google e do dispositivo em que mantém a sessão ativa. O DroidPort Store não solicita nem armazena sua senha do Google.',
          ],
        },
        {
          heading: '4. Downloads Diretos, P2P e Links Externos',
          paragraphs: [
            'Para transparência técnica, o funcionamento real de downloads e links no aplicativo ocorre da seguinte forma:',
          ],
          bullets: [
            'Downloads diretos são encaminhados para o navegador ou gerenciador de downloads nativo do sistema Android.',
            'Links P2P (magnet/torrent) são abertos em cliente externo compatível, como o LibreTorrent.',
            'Links de aplicativos, vídeos tutoriais, servidor do Discord e páginas externas são abertos fora do DroidPort Store.',
          ],
          note: 'O DroidPort Store não controla a disponibilidade, velocidade, integridade, legalidade ou políticas de privacidade de sites e serviços externos de terceiros, nem consegue confirmar automaticamente se um download encaminhado ao navegador ou ao LibreTorrent foi concluído com sucesso.',
        },
        {
          heading: '5. Relatos da Comunidade e Conduta',
          bullets: [
            'Cada conta pode enviar até 1 (um) relato de desempenho por jogo, podendo editá-lo ou apagá-lo a qualquer momento.',
            'Os relatos enviados são exibidos publicamente na página do respectivo jogo, acompanhados do nome de exibição, foto de perfil (quando existente) e dados técnicos informados sobre o aparelho e desempenho.',
            'É proibido enviar conteúdo ilícito, ofensivo, discriminatório, fraudulento, spam, publicidade não autorizada ou dados pessoais de terceiros sem autorização.',
            'É proibido tentar explorar vulnerabilidades, burlar regras de acesso, automatizar requisições abusivas ou interferir no funcionamento do aplicativo ou de seus servidores.',
          ],
        },
        {
          heading: '6. Publicidade',
          paragraphs: [
            'A exibição de anúncios está atualmente desativada no DroidPort Store.',
            'Caso a publicidade venha a ser ativada em versões futuras para Android, o aplicativo poderá exibir anúncios nativos fornecidos pelo Google AdMob nas listagens de Início, Jogos, Categorias e Apps, mantendo livres de anúncios o carrossel de Destaques, Favoritos, Histórico, Configurações, páginas de detalhes de jogos/apps e telas jurídicas e de exclusão de conta.',
          ],
        },
        {
          heading: '7. Propriedade Intelectual',
          paragraphs: [
            'O código, layout e elementos próprios do DroidPort Store são protegidos pela legislação aplicável. Marcas, títulos, logotipos, imagens e demais conteúdos de terceiros mencionados no catálogo pertencem exclusivamente aos seus respectivos titulares.',
            'Titulares de direitos ou seus representantes que desejarem enviar notificações ou solicitações relacionadas a conteúdo podem utilizar o canal oficial de contato indicado na seção 1.',
          ],
        },
        {
          heading: '8. Disponibilidade, Atualizações e Responsabilidades',
          paragraphs: [
            'O aplicativo pode consultar o servidor de catálogo para verificar se há nova versão disponível do APK, exibindo aviso quando a opção de verificação automática estiver ativada nas Configurações.',
            'Empregamos esforços razoáveis para manter o aplicativo disponível, seguro e atualizado, sem garantir funcionamento ininterrupto ou isento de falhas temporárias decorrentes de rede, terceiros ou do sistema operacional.',
            'Nenhuma cláusula destes Termos exclui, limita ou afasta direitos irrenunciáveis previstos no Código de Defesa do Consumidor, no Marco Civil da Internet, na LGPD ou em outra legislação brasileira aplicável.',
          ],
        },
        {
          heading: '9. Alterações destes Termos',
          paragraphs: [
            'Estes Termos podem ser atualizados para refletir mudanças legais, técnicas ou operacionais. Sempre que houver alteração relevante, a versão do documento será atualizada e o aplicativo solicitará novo aceite explícito antes da continuidade do uso, mantendo o registro histórico dos aceites anteriores.',
          ],
        },
        {
          heading: '10. Exclusão de Conta e Legislação Aplicável',
          paragraphs: [
            'Você pode deixar de usar o aplicativo a qualquer momento e solicitar a exclusão da sua conta Google vinculada e dos dados pessoais associados diretamente em Configurações → Informações legais → Exclusão de Conta, ou pelo canal oficial de contato caso a exclusão automatizada esteja indisponível.',
            'Estes Termos são regidos pelas leis da República Federativa do Brasil. Eventuais controvérsias observarão o foro legal competente, respeitado o domicílio do consumidor quando aplicável.',
          ],
        },
      ],
    };
  }

  return {
    type: 'privacy',
    title: 'Política de Privacidade',
    subtitle: 'Entenda como seus dados são tratados no DroidPort Store',
    version: PRIVACY_VERSION,
    updatedAtIso: LEGAL_LAST_UPDATED_ISO,
    updatedAtDisplay,
    intro:
      'Esta Política de Privacidade descreve, de forma clara e fiel ao funcionamento real do aplicativo, quais dados o DroidPort Store coleta, armazena, compartilha e elimina, em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018).',
    sections: [
      {
        heading: '1. Controlador e Canal Oficial de Privacidade',
        bullets: [
          `Controlador: ${controllerName}`,
          `CPF/CNPJ: ${controllerDoc}`,
          `Encarregado pelo tratamento de dados (DPO): ${dpoName}`,
          `Cidade/UF: ${cityState}`,
          `E-mail oficial de privacidade e suporte: ${contactEmail}`,
        ],
        paragraphs: [
          'Este canal oficial centraliza solicitações de exclusão de conta, acesso a dados pessoais, correção de informações e dúvidas relacionadas à privacidade.',
        ],
      },
      {
        heading: '2. Dados Efetivamente Tratados',
        paragraphs: [
          'O DroidPort Store trata apenas os dados necessários para os recursos que você efetivamente utiliza:',
        ],
        bullets: [
          'Uso sem conta (visitante): não exigimos cadastro nem inventamos identificador de usuário. Preferências, favoritos, histórico local e o registro local de aceite permanecem exclusivamente no seu dispositivo.',
          'Login opcional com Google (OAuth PKCE): ao conectar sua conta, recebemos e armazenamos o identificador único da conta, endereço de e-mail, nome de exibição e URL da foto de perfil fornecidos pelo Google.',
          'Relatos de desempenho (quando enviados por você): identificador do usuário, nome de exibição, foto de perfil, marca, modelo, chipset, GPU, RAM, versão do Android, FPS, nota, tags e data/hora do envio. Esses relatos são públicos na página do jogo correspondente.',
          'Coleções personalizadas (quando autenticado): nome da coleção, referência da capa escolhida e identificadores dos jogos do catálogo adicionados por você.',
          'Histórico sincronizado (quando autenticado): jogos e aplicativos visualizados recentemente (tipo, ID, título, capa, categoria e data/hora) e downloads iniciados (nome do arquivo, versão, tamanho, método, modo, status, data/hora e metadados do link).',
          'Registros de aceite legal: versões dos Termos de Uso e da Política de Privacidade, confirmações independentes de aceite e de ciência, respectivas datas/horários, versão do aplicativo e origem do registro (primeiro uso, reaceite ou sincronização pós-login).',
        ],
      },
      {
        heading: '3. Dados Armazenados Apenas no Seu Dispositivo',
        paragraphs: [
          'Parte das informações permanece armazenada localmente no seu aparelho:',
        ],
        bullets: [
          'localStorage: tema escolhido, idioma, opção de verificação automática de atualizações, modo de exibição (lista ou grade), lista de favoritos, cache local do histórico de visualizações, registro local de aceite legal e sinalizadores temporários de retorno após autenticação Google.',
          'IndexedDB: registros locais de downloads iniciados neste dispositivo.',
        ],
        note: 'Você pode limpar favoritos e o histórico local de downloads diretamente nas Configurações do aplicativo.',
      },
      {
        heading: '4. Infraestrutura e Compartilhamento com Terceiros',
        paragraphs: [
          'O aplicativo não comercializa seus dados pessoais. Para operar seus recursos, utiliza os seguintes provedores e integrações:',
        ],
        bullets: [
          'Servidor de catálogo (Supabase): utilizado para leitura pública de jogos, aplicativos, categorias, convite do Discord e verificação de versão/atualizações do app.',
          'Servidor de conta e comunidade (Supabase): utilizado exclusivamente para autenticação Google, relatos de desempenho, coleções personalizadas, histórico sincronizado e registros de aceite legal, com isolamento de acesso por usuário autenticado.',
          'Google LLC (Google OAuth): processa a autenticação apenas quando você escolhe entrar com sua conta Google.',
          'Google AdMob (somente na versão Android — atualmente desativado): a exibição de anúncios está temporariamente desligada e o aplicativo não solicita anúncios nem inicia o fluxo publicitário. Quando ativado em versões futuras nas listagens do catálogo, o SDK Google Mobile Ads poderá tratar identificadores de publicidade/dispositivo, informações técnicas e dados de diagnóstico, conforme as políticas de privacidade do próprio Google.',
          'Serviços externos abertos por iniciativa do usuário: navegador do sistema, LibreTorrent, YouTube, Discord e servidores externos de arquivos possuem políticas de privacidade próprias, fora do controle do DroidPort Store.',
        ],
      },
      {
        heading: '5. Finalidades e Bases Legais (LGPD)',
        bullets: [
          'Execução de contrato e procedimentos preliminares (art. 7º, V): autenticar a conta Google, exibir e sincronizar coleções, histórico e relatos solicitados pelo usuário.',
          'Cumprimento de obrigação legal ou regulatória (art. 7º, II): manter registro íntegro das versões aceitas dos Termos de Uso e da ciência da Política de Privacidade e atender solicitações de titulares ou autoridades.',
          'Legítimo interesse (art. 7º, IX): proteger a segurança do aplicativo, prevenir abusos/spam e manter o funcionamento técnico e a sustentabilidade do catálogo.',
          'Consentimento (art. 7º, I): quando exigido por lei para finalidades específicas aplicáveis.',
        ],
      },
      {
        heading: '6. Segurança, Retenção e Exclusão de Dados',
        paragraphs: [
          'As comunicações entre o aplicativo e os servidores ocorrem via HTTPS. Os dados privados da conta contam com controle de acesso por usuário autenticado, e os registros de aceite legal são armazenados em modo somente-adição (sem permissão de alteração ou exclusão pelo próprio usuário) para preservar sua integridade.',
          'Ao confirmar a exclusão da sua conta, os seguintes dados associados são removidos permanentemente: conta de autenticação, e-mail, nome e foto vinculados, histórico de visualizações, histórico de downloads, coleções personalizadas e relatos de desempenho.',
          'Por cumprimento de obrigação legal (art. 16, I da LGPD), os registros históricos de aceite legal são desvinculados e anonimizados (sem manter seu identificador de conta ou dados de perfil), podendo permanecer arquivados exclusivamente como prova de versão e data do aceite.',
        ],
        note: 'Arquivos já baixados anteriormente na memória interna do seu aparelho pelo navegador ou pelo LibreTorrent não são controlados pelo DroidPort Store e permanecem no dispositivo até que você os remova.',
      },
      {
        heading: '7. Como Solicitar a Exclusão da Conta',
        paragraphs: [
          'Você pode excluir sua conta e os dados pessoais associados diretamente no aplicativo em Configurações → Informações legais → Exclusão de Conta, após confirmação de identidade recente e confirmação explícita.',
          'Caso a exclusão automatizada esteja temporariamente indisponível ou você não consiga acessar o aplicativo, solicite a remoção manual pelo canal oficial de privacidade informado na seção 1.',
        ],
      },
      {
        heading: '8. Seus Direitos como Titular (Art. 18 da LGPD)',
        bullets: [
          'Confirmação da existência de tratamento e acesso aos dados.',
          'Correção de dados incompletos, inexatos ou desatualizados.',
          'Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade.',
          'Eliminação de dados pessoais tratados com consentimento, observadas as hipóteses legais de conservação.',
          'Informação sobre as entidades com as quais realizamos uso compartilhado de dados.',
          'Revogação do consentimento e peticionamento perante a autoridade nacional (ANPD), quando aplicável.',
        ],
      },
      {
        heading: '9. Crianças e Adolescentes',
        paragraphs: [
          'O aplicativo não é direcionado especificamente a crianças sem supervisão de pais ou responsáveis legais. Caso um responsável identifique uso ou fornecimento indevido de dados pessoais, poderá solicitar a remoção pelo canal oficial de contato.',
        ],
      },
      {
        heading: '10. Atualizações desta Política',
        paragraphs: [
          'Podemos atualizar esta Política de Privacidade periodicamente para refletir melhorias ou exigências legais. Alterações relevantes atualizam a versão do documento e exigem nova confirmação de ciência no aplicativo.',
        ],
      },
    ],
  };
}
