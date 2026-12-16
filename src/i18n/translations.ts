export type AppLanguage = 'pt-BR' | 'en' | 'es';
export type LanguagePreference = 'auto' | AppLanguage;
export type ThemePreference = 'dark' | 'light' | 'purple' | 'system';

export function detectDeviceLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'pt-BR';
  const rawLang = (
    (Array.isArray(navigator.languages) && navigator.languages[0]) ||
    navigator.language ||
    'pt-BR'
  ).toLowerCase();

  if (rawLang.startsWith('es')) return 'es';
  if (rawLang.startsWith('en')) return 'en';
  return 'pt-BR';
}

export const LANGUAGE_NAMES: Record<AppLanguage, string> = {
  'pt-BR': 'Português (Brasil)',
  en: 'English',
  es: 'Español',
};

export interface AppTranslations {
  nav: {
    inicio: string;
    jogos: string;
    categoria: string;
    apps: string;
    favoritos: string;
    historico: string;
    configuracoes: string;
  };
  apps: {
    title: string;
    searchPlaceholder: string;
    allApps: string;
    emptyTitle: string;
    emptyFilter: string;
    linkTypeDownload: string;
    linkTypeSite: string;
    linkTypePlayStore: string;
    openPlayStore: string;
    openSite: string;
    downloadApp: string;
    aboutApp: string;
    openLink: string;
    secondaryLinkDefault: string;
    quickLinkNote: string;
  };
  collections: {
    title: string;
    searchPlaceholder: string;
    gameSingular: string;
    gamePlural: string;
    emptyTitle: string;
    emptyFilter: string;
    emptyGames: string;
    backToCategories: string;
  };
  userCollections: {
    sectionTitle: string;
    newCollection: string;
    createTitle: string;
    renameTitle: string;
    deleteTitle: string;
    deleteConfirm: string;
    deleteNotice: string;
    nameLabel: string;
    namePlaceholder: string;
    suggestionsLabel: string;
    suggestions: string[];
    addGamesBtn: string;
    addGamesTitle: string;
    searchCatalogPlaceholder: string;
    noCatalogMatches: string;
    chooseCoverBtn: string;
    chooseCoverTitle: string;
    automaticCover: string;
    automaticCoverDesc: string;
    renameAction: string;
    deleteAction: string;
    createAction: string;
    saveAction: string;
    cancelAction: string;
    backToFavorites: string;
    emptyCollectionsTitle: string;
    emptyCollectionsDesc: string;
    emptyCollectionGames: string;
    removeFromCollection: string;
    addedBadge: string;
    saveToCollectionTitle: string;
    saveToCollectionDesc: string;
    quickCreateAndAdd: string;
    signInPromptTitle: string;
    signInPromptDesc: string;
    signInBtn: string;
    schemaMissingTitle: string;
    schemaMissingDesc: string;
    selectInitialGames: string;
    selectedCount: string;
  };
  catalog: {
    searchPlaceholder: string;
    filters: string;
    categories: string;
    allCategories: string;
    sortRecent: string;
    sortName: string;
    sortSize: string;
    featured: string;
    allGames: string;
    favorites: string;
    reloadCatalog: string;
    clearFilters: string;
    emptyFilter: string;
    emptyCatalog: string;
    emptyFavorites: string;
    listMode: string;
    gridMode: string;
    refreshCatalog: string;
    featuredBadge: string;
  };
  history: {
    title: string;
    tabsViews: string;
    tabsDownloads: string;
    recentActivity: string;
    filterLabel: string;
    filterAll: string;
    filterToday: string;
    filterWeek: string;
    groupToday: string;
    groupYesterday: string;
    groupWeek: string;
    groupOlder: string;
    searchPlaceholder: string;
    typeGame: string;
    typeApp: string;
    viewedAtPrefix: string;
    downloadedAtPrefix: string;
    emptyViewsTitle: string;
    emptyViewsDescription: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    clearFilters: string;
    clearHistory: string;
    clearModalTitle: string;
    clearModalDescViews: string;
    clearModalDescDownloads: string;
    clearModalDescAll: string;
    clearCurrentTabAction: string;
    clearAllAction: string;
    cancelAction: string;
    removeEntryLabel: string;
    openItemLabel: string;
    unavailableInCatalog: string;
    loadMore: string;
    loadingMore: string;
    downloadAgain: string;
    direct: string;
    p2p: string;
    copyMagnet: string;
    statusRedirectedBrowser: string;
    statusSentP2P: string;
    statusFailed: string;
    statusCancelled: string;
    statusPaused: string;
    statusStarted: string;
    syncErrorBanner: string;
    retrySync: string;
    recordSingular: string;
    recordPlural: string;
  };
  settings: {
    title: string;
    accountSectionTitle: string;
    accountConnected: string;
    accountGuestTitle: string;
    accountGuestDesc: string;
    signInGoogle: string;
    redirecting: string;
    signOut: string;
    appearanceSectionTitle: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    themePurple: string;
    themeSystem: string;
    languageLabel: string;
    languageDeviceDefault: string;
    preferencesSectionTitle: string;
    defaultViewLabel: string;
    defaultViewList: string;
    defaultViewGrid: string;
    autoUpdatesLabel: string;
    autoUpdatesDesc: string;
    checkUpdatesNow: string;
    checkingUpdates: string;
    upToDateMessage: string;
    updateFoundMessage: string;
    libreTorrentTitle: string;
    libreTorrentDesc: string;
    libreTorrentAction: string;
    discordTitle: string;
    discordDesc: string;
    discordAction: string;
    discordUnavailable: string;
    discordErrorHint: string;
    storageSectionTitle: string;
    clearHistoryTitle: string;
    clearHistoryDesc: string;
    clearFavoritesTitle: string;
    clearFavoritesDesc: string;
    clearAction: string;
    clearedAction: string;
    recordSingular: string;
    recordPlural: string;
    favoriteSingular: string;
    favoritePlural: string;
    aboutTitle: string;
    aboutDesc: string;
    versionLabel: string;
    engineLabel: string;
    persistenceLabel: string;
  };
  details: {
    back: string;
    aboutPort: string;
    noDescription: string;
    availableFiles: string;
    downloadAll: string;
    noFiles: string;
    downloadDirect: string;
    downloadP2P: string;
    downloadAgain: string;
    copied: string;
    copyP2P: string;
    copyMagnet: string;
    copyMagnetHint: string;
    redirectedNotice: string;
    maxSpeedTipTitle: string;
    maxSpeedTipBody: string;
    tutorialVideos: string;
    video: string;
    photoGallery: string;
    externalLinkLabel: string;
  };
  community: {
    sectionTitle: string;
    sectionSubtitle: string;
    reportDevice: string;
    connectedAs: string;
    signOut: string;
    overallRating: string;
    ofFive: string;
    reportSingular: string;
    reportPlural: string;
    avgFps: string;
    amongFpsReports: string;
    distribution: string;
    good: string;
    playable: string;
    bad: string;
    searchPlaceholder: string;
    retry: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyFilterTitle: string;
    emptyFilterDesc: string;
    authTitle: string;
    authDesc: string;
    signInGoogle: string;
    cancel: string;
    modalTitle: string;
    detectingDevice: string;
    detectedDevice: string;
    edit: string;
    done: string;
    model: string;
    modelFieldLabel: string;
    chipset: string;
    gpu: string;
    ram: string;
    android: string;
    notDetected: string;
    notDetectedFem: string;
    brandLabel: string;
    fpsLabel: string;
    optional: string;
    howItRan: string;
    doesNotRun: string;
    perfect: string;
    whatNoticed: string;
    upToFifteen: string;
    oneReportLimitNotice: string;
    alreadyReportedBtn: string;
    deletePreviousReport: string;
    submitReport: string;
    submittingReport: string;
    saveChanges: string;
    savingChanges: string;
    reportSuccess: string;
    updateSuccess: string;
  };
  updateModal: {
    titlePrefix: string;
    subtitle: string;
    changelogTitle: string;
    updateNow: string;
    later: string;
  };
  ads: {
    badgeLabel: string;
    sponsoredAriaLabel: string;
  };
  legal: {
    sectionTitle: string;
    termsTitle: string;
    termsCardDesc: string;
    privacyTitle: string;
    privacyCardDesc: string;
    deleteAccountTitle: string;
    deleteAccountCardDesc: string;
    readDocument: string;
    versionPrefix: string;
    updatedAtLabel: string;
    backToConsent: string;
    back: string;
    gateTitle: string;
    gateDescription: string;
    gateReconsentBadge: string;
    gateReconsentTitle: string;
    gateReconsentDesc: string;
    gatePreviousVersion: string;
    gateCurrentVersion: string;
    checkboxTerms: string;
    checkboxPrivacy: string;
    continueAction: string;
    savingAction: string;
    declineAction: string;
    declineNoticeTitle: string;
    declineNoticeBody: string;
    pendingConfigTitle: string;
    pendingConfigBody: string;
    contactCardTitle: string;
    contactCardDesc: string;
    contactEmailLabel: string;
    contactSendEmail: string;
    contactCopyEmail: string;
    contactCopied: string;
    contactPendingNotice: string;
    contactPurposes: string;
    deleteScreenHeading: string;
    deleteScreenDesc: string;
    deleteGuestTitle: string;
    deleteGuestDesc: string;
    deleteGuestLocalHint: string;
    deleteGuestSignInBtn: string;
    deleteAccountLabel: string;
    deleteSwitchAccount: string;
    deleteRemovedTitle: string;
    deleteRemovedItems: string[];
    deleteRetainedTitle: string;
    deleteRetainedBody: string;
    deleteRetainedLocalBody: string;
    deleteReauthTitle: string;
    deleteReauthDesc: string;
    deleteReauthBtn: string;
    deleteReauthVerified: string;
    deleteConfirmCheckbox: string;
    deleteConfirmInputLabel: string;
    deleteConfirmInputPlaceholder: string;
    deleteSubmitBtn: string;
    deleteSubmittingBtn: string;
    deleteErrorTitle: string;
    deleteErrorNotDeployed: string;
    deleteErrorUnauthenticated: string;
    deleteErrorInvalidConfirmation: string;
    deleteErrorNetwork: string;
    deleteErrorGeneric: string;
    deleteErrorContactHint: string;
    deleteSuccessTitle: string;
    deleteSuccessDesc: string;
    deleteSuccessAtLabel: string;
    deleteSuccessReturnBtn: string;
    deleteSummaryTitle: string;
    deleteSummaryViews: string;
    deleteSummaryDownloads: string;
    deleteSummaryCollections: string;
    deleteSummaryReports: string;
    deleteSummaryConsentsAnonymized: string;
    viewPrivacyPolicy: string;
    viewTermsOfUse: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, AppTranslations> = {
  'pt-BR': {
    nav: {
      inicio: 'Início',
      jogos: 'Jogos',
      categoria: 'Categoria',
      apps: 'Apps',
      favoritos: 'Favoritos',
      historico: 'Histórico',
      configuracoes: 'Configurações',
    },
    apps: {
      title: 'Apps',
      searchPlaceholder: 'Pesquisar apps (ex: Tomato, utilidades)...',
      allApps: 'Todos os apps',
      emptyTitle: 'Nenhum app adicionado ainda.',
      emptyFilter: 'Nenhum app encontrado para essa busca.',
      linkTypeDownload: 'Download',
      linkTypeSite: 'Site Oficial',
      linkTypePlayStore: 'Play Store',
      openPlayStore: 'Abrir na Play Store',
      openSite: 'Acessar Site para Baixar',
      downloadApp: 'Baixar App',
      aboutApp: 'Sobre o App',
      openLink: 'Abrir Link',
      secondaryLinkDefault: 'Link Alternativo',
      quickLinkNote: 'Link direto — toque para abrir',
    },
    collections: {
      title: 'Categoria',
      searchPlaceholder: 'Pesquisar coleções ou jogos...',
      gameSingular: 'jogo',
      gamePlural: 'jogos',
      emptyTitle: 'Nenhuma categoria criada ainda.',
      emptyFilter: 'Nenhuma categoria encontrada para essa busca.',
      emptyGames: 'Nenhum jogo adicionado a esta categoria ainda.',
      backToCategories: 'Voltar para Categoria',
    },
    userCollections: {
      sectionTitle: 'Minhas Coleções',
      newCollection: 'Nova coleção',
      createTitle: 'Criar coleção personalizada',
      renameTitle: 'Renomear coleção',
      deleteTitle: 'Excluir coleção',
      deleteConfirm: 'Tem certeza que deseja excluir esta coleção?',
      deleteNotice:
        'Os jogos originais do catálogo e seus favoritos não serão alterados.',
      nameLabel: 'Nome da coleção',
      namePlaceholder: 'Ex: Quero jogar, Jogos zerados, Meus RPGs...',
      suggestionsLabel: 'Sugestões rápidas',
      suggestions: [
        'Quero jogar',
        'Jogos zerados',
        'Meus RPGs',
        'Jogos favoritos',
        'Minha lista de desejos',
      ],
      addGamesBtn: 'Adicionar jogos',
      addGamesTitle: 'Adicionar jogos do catálogo',
      searchCatalogPlaceholder: 'Buscar jogos do catálogo...',
      noCatalogMatches: 'Nenhum jogo encontrado para essa busca.',
      chooseCoverBtn: 'Capa',
      chooseCoverTitle: 'Escolher capa da coleção',
      automaticCover: 'Capa automática',
      automaticCoverDesc: 'Usa a capa do primeiro jogo adicionado na coleção',
      renameAction: 'Renomear',
      deleteAction: 'Excluir',
      createAction: 'Criar coleção',
      saveAction: 'Salvar',
      cancelAction: 'Cancelar',
      backToFavorites: 'Voltar para Favoritos',
      emptyCollectionsTitle: 'Você ainda não criou nenhuma coleção',
      emptyCollectionsDesc:
        'Organize sua biblioteca em listas como "Quero jogar", "Jogos zerados" ou "Meus RPGs".',
      emptyCollectionGames: 'Nenhum jogo adicionado a esta coleção ainda.',
      removeFromCollection: 'Remover da coleção',
      addedBadge: 'Adicionado',
      saveToCollectionTitle: 'Salvar em coleção',
      saveToCollectionDesc: 'Escolha em quais coleções incluir este jogo.',
      quickCreateAndAdd: 'Criar nova coleção com este jogo',
      signInPromptTitle: 'Entre para salvar suas coleções',
      signInPromptDesc:
        'Conecte sua conta Google para criar e sincronizar suas coleções pessoais na sua biblioteca.',
      signInBtn: 'Entrar com Google',
      schemaMissingTitle: 'Configuração de coleções pendente no banco',
      schemaMissingDesc:
        'Execute a migração SQL de coleções personalizadas no Supabase para ativar o salvamento na nuvem.',
      selectInitialGames: 'Adicionar jogos agora (opcional)',
      selectedCount: 'selecionado(s)',
    },
    catalog: {
      searchPlaceholder: 'Pesquisar jogos...',
      filters: 'Filtros',
      categories: 'Categorias',
      allCategories: 'Todas',
      sortRecent: 'Mais Recentes',
      sortName: 'Nome (A-Z)',
      sortSize: 'Tamanho',
      featured: 'Destaques',
      allGames: 'Todos os jogos',
      favorites: 'Favoritos',
      reloadCatalog: 'Recarregar catálogo',
      clearFilters: 'Limpar filtros',
      emptyFilter: 'Nenhum jogo encontrado com os filtros atuais.',
      emptyCatalog: 'Nenhum jogo encontrado no catálogo.',
      emptyFavorites:
        'Você ainda não favoritou nenhum jogo. Toque no coração de qualquer port para salvá-lo aqui.',
      listMode: 'Modo Lista',
      gridMode: 'Modo Grade',
      refreshCatalog: 'Atualizar catálogo',
      featuredBadge: '★ DESTAQUE',
    },
    history: {
      title: 'Seu histórico',
      tabsViews: 'Visualizações',
      tabsDownloads: 'Downloads',
      recentActivity: 'Atividades recentes',
      filterLabel: 'Filtrar',
      filterAll: 'Todos',
      filterToday: 'Hoje',
      filterWeek: 'Esta semana',
      groupToday: 'Hoje',
      groupYesterday: 'Ontem',
      groupWeek: 'Esta semana',
      groupOlder: 'Mais antigos',
      searchPlaceholder: 'Pesquisar por nome no histórico...',
      typeGame: 'Jogo',
      typeApp: 'Aplicativo',
      viewedAtPrefix: 'Visualizado em',
      downloadedAtPrefix: 'Iniciado em',
      emptyViewsTitle: 'Suas visualizações aparecerão aqui',
      emptyViewsDescription:
        'Jogos e aplicativos abertos recentemente no DroidPort Store.',
      emptyTitle: 'Seus downloads aparecerão aqui',
      emptyDescription: 'Jogos e aplicativos baixados pelo DroidPort Store.',
      emptyFilteredTitle: 'Nenhum registro encontrado',
      emptyFilteredDescription:
        'Nenhum item corresponde ao filtro de período ou à pesquisa atual.',
      clearFilters: 'Limpar filtros',
      clearHistory: 'Limpar histórico',
      clearModalTitle: 'Limpar histórico?',
      clearModalDescViews:
        'Isso removerá todos os registros da aba Visualizações da sua conta.',
      clearModalDescDownloads:
        'Isso removerá todos os registros da aba Downloads da sua conta.',
      clearModalDescAll:
        'Isso removerá todas as visualizações e downloads salvos na sua conta.',
      clearCurrentTabAction: 'Limpar esta aba',
      clearAllAction: 'Limpar tudo',
      cancelAction: 'Cancelar',
      removeEntryLabel: 'Remover registro',
      openItemLabel: 'Abrir página',
      unavailableInCatalog: 'Item indisponível no catálogo atual',
      loadMore: 'Carregar mais',
      loadingMore: 'Carregando...',
      downloadAgain: 'Baixar novamente',
      direct: 'Direto',
      p2p: 'P2P',
      copyMagnet: 'Copiar Link Magnet',
      statusRedirectedBrowser: 'Enviado ao navegador',
      statusSentP2P: 'Aberto no cliente P2P',
      statusFailed: 'Falha ao iniciar',
      statusCancelled: 'Cancelado',
      statusPaused: 'Pausado',
      statusStarted: 'Iniciado',
      syncErrorBanner:
        'Não foi possível sincronizar o histórico da nuvem agora.',
      retrySync: 'Tentar novamente',
      recordSingular: 'registro',
      recordPlural: 'registros',
    },
    settings: {
      title: 'Configurações',
      accountSectionTitle: 'Conta Google',
      accountConnected: 'Conectado para relatos da comunidade',
      accountGuestTitle: 'Entre com sua conta Google',
      accountGuestDesc:
        'Conecte sua conta para publicar, editar ou gerenciar seus relatos de desempenho.',
      signInGoogle: 'Entrar com Google',
      redirecting: 'Redirecionando...',
      signOut: 'Sair',
      appearanceSectionTitle: 'Aparência e Idioma',
      themeLabel: 'Tema do aplicativo',
      themeDark: 'Escuro',
      themeLight: 'Claro',
      themePurple: 'Roxo',
      themeSystem: 'Sistema',
      languageLabel: 'Idioma',
      languageDeviceDefault: 'Padrão do dispositivo',
      preferencesSectionTitle: 'Catálogo e Atualizações',
      defaultViewLabel: 'Exibição do catálogo',
      defaultViewList: 'Lista',
      defaultViewGrid: 'Grade',
      autoUpdatesLabel: 'Verificar atualizações automaticamente',
      autoUpdatesDesc: 'Avisa ao abrir o app quando existir uma nova versão do APK.',
      checkUpdatesNow: 'Verificar agora',
      checkingUpdates: 'Verificando...',
      upToDateMessage: 'Você já está usando a versão mais recente.',
      updateFoundMessage: 'Nova atualização encontrada!',
      libreTorrentTitle: 'Cliente P2P recomendado (LibreTorrent)',
      libreTorrentDesc:
        'Necessário para baixar jogos pesados em velocidade máxima pelo botão P2P.',
      libreTorrentAction: 'Instalar',
      discordTitle: 'Entrar no Discord Oficial',
      discordDesc: 'Tire dúvidas, reporte bugs e peça novos ports',
      discordAction: 'Entrar no Discord Oficial',
      discordUnavailable: 'Indisponível no momento',
      discordErrorHint: 'Não foi possível carregar o convite do Discord agora.',
      storageSectionTitle: 'Armazenamento e Dados',
      clearHistoryTitle: 'Limpar histórico de downloads',
      clearHistoryDesc: 'Remove registros salvos no histórico local',
      clearFavoritesTitle: 'Limpar favoritos',
      clearFavoritesDesc: 'Remove todos os jogos salvos localmente',
      clearAction: 'Limpar',
      clearedAction: 'Limpo',
      recordSingular: 'registro',
      recordPlural: 'registros',
      favoriteSingular: 'favorito',
      favoritePlural: 'favoritos',
      aboutTitle: 'Informações sobre o App',
      aboutDesc:
        'é uma vitrine mobile-first dedicada a ports de jogos para Android.',
      versionLabel: 'Versão',
      engineLabel: 'Motor de Download: Navegador Nativo / Gerenciador do Sistema Android',
      persistenceLabel: 'Persistência: localStorage (preferências e favoritos) + IndexedDB (histórico)',
    },
    details: {
      back: 'Voltar',
      aboutPort: 'Sobre o Port',
      noDescription: 'Nenhuma descrição informada para este port.',
      availableFiles: 'Arquivos Disponíveis',
      downloadAll: 'Baixar Todos',
      noFiles: 'Nenhum arquivo disponível para download neste port.',
      downloadDirect: 'Download Direto',
      downloadP2P: 'Baixar P2P',
      downloadAgain: 'Baixar novamente',
      copied: 'Copiado',
      copyP2P: 'Copiar link P2P',
      copyMagnet: 'Copiar Link Magnet',
      copyMagnetHint:
        'Caso o sistema bloqueie a abertura automática, copie o link e cole no LibreTorrent.',
      redirectedNotice: 'Redirecionado para o gerenciador de downloads do dispositivo',
      maxSpeedTipTitle: 'Dica para velocidade máxima:',
      maxSpeedTipBody:
        'Para jogos pesados (acima de 2 GB), recomendamos usar o app gratuito LibreTorrent no botão P2P acima. Ele permite pausar o download e baixa em velocidade máxima.',
      tutorialVideos: 'Vídeos Tutoriais',
      video: 'Vídeo',
      photoGallery: 'Galeria de Fotos',
      externalLinkLabel: 'Link externo',
    },
    community: {
      sectionTitle: 'Roda no seu celular?',
      sectionSubtitle: 'Relatos reais da comunidade sobre desempenho de',
      reportDevice: 'Relatar meu aparelho',
      connectedAs: 'Conectado como',
      signOut: 'Sair',
      overallRating: 'Nota geral',
      ofFive: 'de 5',
      reportSingular: 'relato',
      reportPlural: 'relatos',
      avgFps: 'Média de FPS',
      amongFpsReports: 'Entre relatos com FPS',
      distribution: 'Distribuição dos relatos',
      good: 'Bom',
      playable: 'Jogável',
      bad: 'Ruim',
      searchPlaceholder: 'Filtrar por aparelho, marca, Snapdragon, Mali, Adreno...',
      retry: 'Tentar novamente',
      emptyTitle: 'Ainda não há relatos para este jogo',
      emptyDesc:
        'Seja o primeiro a testar e compartilhar como este port roda no seu celular.',
      emptyFilterTitle: 'Nenhum aparelho encontrado com esse filtro',
      emptyFilterDesc: 'Tente buscar por outro modelo, marca ou processador.',
      authTitle: 'Entrar com Google',
      authDesc:
        'Faça login com sua conta Google para publicar como este jogo roda no seu aparelho.',
      signInGoogle: 'Entrar com Google',
      cancel: 'Cancelar',
      modalTitle: 'Como rodou no seu aparelho?',
      detectingDevice: 'Detectando seu aparelho...',
      detectedDevice: 'Aparelho detectado',
      edit: 'Editar',
      done: 'Concluir',
      model: 'Modelo',
      modelFieldLabel: 'Modelo / Nome comercial *',
      chipset: 'Chipset',
      gpu: 'GPU',
      ram: 'RAM',
      android: 'Android',
      notDetected: 'Não detectado',
      notDetectedFem: 'Não detectada',
      brandLabel: 'Marca do aparelho',
      fpsLabel: 'FPS',
      optional: '(opcional)',
      howItRan: 'Como rodou',
      doesNotRun: 'Não roda',
      perfect: 'Perfeito',
      whatNoticed: 'O que você notou?',
      upToFifteen: '(opcional, até 15)',
      oneReportLimitNotice:
        'Você já enviou 1 relato para este jogo. Para enviar outro relato, apague o relato anterior primeiro (ou edite o atual).',
      alreadyReportedBtn: 'Você já relatou este jogo',
      deletePreviousReport: 'Apagar relato anterior',
      submitReport: 'Enviar relato',
      submittingReport: 'Enviando relato...',
      saveChanges: 'Salvar alterações',
      savingChanges: 'Salvando alterações...',
      reportSuccess: 'Relato enviado com sucesso! Obrigado por ajudar a comunidade.',
      updateSuccess: 'Relato atualizado com sucesso!',
    },
    updateModal: {
      titlePrefix: 'Nova Atualização Disponível',
      subtitle: 'Uma nova versão do DroidPort Store está pronta para instalar.',
      changelogTitle: 'Log da Atualização',
      updateNow: 'Atualizar Agora',
      later: 'Depois',
    },
    ads: {
      badgeLabel: 'Publicidade',
      sponsoredAriaLabel: 'Anúncio patrocinado',
    },
    legal: {
      sectionTitle: 'Informações legais',
      termsTitle: 'Termos de Uso',
      termsCardDesc: 'Condições para utilizar o DroidPort Store.',
      privacyTitle: 'Política de Privacidade',
      privacyCardDesc: 'Entenda como seus dados são tratados.',
      deleteAccountTitle: 'Exclusão de Conta',
      deleteAccountCardDesc: 'Solicitar remoção da conta e dos dados associados.',
      readDocument: 'Ler documento',
      versionPrefix: 'v',
      updatedAtLabel: 'Atualizado em',
      backToConsent: 'Voltar para o aceite',
      back: 'Voltar',
      gateTitle: 'Bem-vindo ao DroidPort Store!',
      gateDescription:
        'Antes de começar, precisamos que você leia e aceite nossos Termos de Uso e nossa Política de Privacidade. Esses documentos explicam as condições de utilização do aplicativo e como tratamos suas informações.',
      gateReconsentBadge: 'Documentos atualizados',
      gateReconsentTitle: 'Atualizamos nossos documentos',
      gateReconsentDesc:
        'Houve uma atualização relevante nos Termos de Uso ou na Política de Privacidade. Leia e confirme novamente para continuar utilizando o aplicativo.',
      gatePreviousVersion: 'Versão anterior aceita:',
      gateCurrentVersion: 'Versão atual:',
      checkboxTerms: 'Li e aceito os Termos de Uso.',
      checkboxPrivacy: 'Li e estou ciente da Política de Privacidade.',
      continueAction: 'Continuar',
      savingAction: 'Registrando...',
      declineAction: 'Recusar',
      declineNoticeTitle: 'Aceite necessário para continuar',
      declineNoticeBody:
        'Para utilizar o DroidPort Store, é obrigatório aceitar os Termos de Uso e confirmar ciência da Política de Privacidade. O aplicativo permanecerá bloqueado até que ambas as opções sejam marcadas.',
      pendingConfigTitle: 'Dados do responsável pendentes de preenchimento',
      pendingConfigBody:
        'Algumas informações institucionais ainda não foram configuradas pelo responsável do aplicativo e aparecem sinalizadas no documento:',
      contactCardTitle: 'Canal oficial de privacidade e suporte',
      contactCardDesc:
        'Use este canal para tirar dúvidas sobre privacidade ou sobre o app.',
      contactEmailLabel: 'E-mail oficial',
      contactSendEmail: 'Enviar e-mail',
      contactCopyEmail: 'Copiar e-mail',
      contactCopied: 'E-mail copiado',
      contactPendingNotice:
        'O e-mail oficial de privacidade ainda está pendente de preenchimento pelo responsável do aplicativo.',
      contactPurposes:
        'Exclusão de conta • Acesso a dados • Correção • Dúvidas de privacidade',
      deleteScreenHeading: 'Excluir minha conta',
      deleteScreenDesc:
        'Você pode solicitar a exclusão da sua conta e dos dados pessoais associados ao DroidPort Store.',
      deleteGuestTitle: 'Nenhuma conta Google conectada',
      deleteGuestDesc:
        'Não há nenhuma conta Google autenticada neste dispositivo no momento. Se você possui uma conta no DroidPort Store e deseja excluí-la, entre com ela abaixo para confirmar a remoção permanente.',
      deleteGuestLocalHint:
        'Preferências, favoritos e histórico local deste aparelho podem ser limpos diretamente nas Configurações.',
      deleteGuestSignInBtn: 'Entrar com Google para excluir conta',
      deleteAccountLabel: 'Conta conectada atualmente',
      deleteSwitchAccount: 'Sair desta conta',
      deleteRemovedTitle: 'O que será removido permanentemente',
      deleteRemovedItems: [
        'Identificador da conta, e-mail, nome de exibição e foto de perfil armazenados',
        'Histórico de visualizações sincronizado na nuvem e cache local deste aparelho',
        'Histórico de downloads sincronizado na nuvem e registros locais deste aparelho',
        'Coleções personalizadas e vínculos de jogos criados pela conta',
        'Relatos de desempenho publicados pela sua conta na comunidade',
        'Outros dados pessoais associados à conta no aplicativo, quando aplicável',
      ],
      deleteRetainedTitle: 'O que pode ser mantido',
      deleteRetainedBody:
        'Para cumprimento de obrigação legal (art. 16 da LGPD), os registros históricos de aceite dos Termos de Uso e ciência da Política de Privacidade são desvinculados e anonimizados, sem manter seu identificador de conta ou dados de perfil.',
      deleteRetainedLocalBody:
        'Arquivos já baixados anteriormente na memória do seu dispositivo pelo navegador ou pelo LibreTorrent permanecem no aparelho e devem ser apagados manualmente, se desejar.',
      deleteReauthTitle: 'Confirme sua identidade antes de excluir',
      deleteReauthDesc:
        'Por segurança, a exclusão permanente exige um login recente com a sua conta Google. Confirme sua conta para liberar a exclusão.',
      deleteReauthBtn: 'Confirmar identidade com Google',
      deleteReauthVerified: 'Identidade confirmada recentemente',
      deleteConfirmCheckbox:
        'Entendo que esta ação é permanente, irreversível e removerá minha conta e os dados associados.',
      deleteConfirmInputLabel: 'Digite a palavra abaixo para confirmar:',
      deleteConfirmInputPlaceholder: 'Digite EXCLUIR',
      deleteSubmitBtn: 'Confirmar exclusão da conta',
      deleteSubmittingBtn: 'Excluindo conta...',
      deleteErrorTitle: 'A exclusão não foi concluída',
      deleteErrorNotDeployed:
        'O serviço de exclusão automatizada ainda não está ativo no servidor. Sua conta e seus dados não foram removidos.',
      deleteErrorUnauthenticated:
        'Sua sessão expirou ou não pôde ser validada. Confirme novamente sua conta Google e tente outra vez.',
      deleteErrorInvalidConfirmation:
        'Digite a palavra de confirmação exatamente como indicado para continuar.',
      deleteErrorNetwork:
        'Não foi possível se conectar ao servidor para concluir a exclusão. Verifique sua internet e tente novamente.',
      deleteErrorGeneric:
        'Ocorreu uma falha ao processar a exclusão no servidor. Sua conta não foi marcada como excluída.',
      deleteErrorContactHint:
        'Se o problema persistir, solicite a exclusão manual pelo canal oficial de privacidade abaixo.',
      deleteSuccessTitle: 'Conta excluída com sucesso',
      deleteSuccessDesc:
        'Sua conta Google vinculada ao DroidPort Store e os dados pessoais associados foram removidos do servidor e desconectados deste dispositivo.',
      deleteSuccessAtLabel: 'Confirmado em',
      deleteSuccessReturnBtn: 'Voltar ao início',
      deleteSummaryTitle: 'Resumo confirmado pelo servidor',
      deleteSummaryViews: 'Visualizações removidas',
      deleteSummaryDownloads: 'Downloads removidos',
      deleteSummaryCollections: 'Coleções removidas',
      deleteSummaryReports: 'Relatos removidos',
      deleteSummaryConsentsAnonymized: 'Registros de aceite anonimizados',
      viewPrivacyPolicy: 'Política de Privacidade',
      viewTermsOfUse: 'Termos de Uso',
    },
  },
  en: {
    nav: {
      inicio: 'Home',
      jogos: 'Games',
      categoria: 'Category',
      apps: 'Apps',
      favoritos: 'Favorites',
      historico: 'History',
      configuracoes: 'Settings',
    },
    apps: {
      title: 'Apps',
      searchPlaceholder: 'Search apps...',
      allApps: 'All apps',
      emptyTitle: 'No apps added yet.',
      emptyFilter: 'No apps found matching your search.',
      linkTypeDownload: 'Download',
      linkTypeSite: 'Website',
      linkTypePlayStore: 'Play Store',
      openPlayStore: 'Open on Play Store',
      openSite: 'Open Download Site',
      downloadApp: 'Download App',
      aboutApp: 'About this App',
      openLink: 'Open Link',
      secondaryLinkDefault: 'Alternative Link',
      quickLinkNote: 'Direct link — tap to open',
    },
    collections: {
      title: 'Category',
      searchPlaceholder: 'Search collections or games...',
      gameSingular: 'game',
      gamePlural: 'games',
      emptyTitle: 'No categories created yet.',
      emptyFilter: 'No categories match your search.',
      emptyGames: 'No games added to this category yet.',
      backToCategories: 'Back to Category',
    },
    userCollections: {
      sectionTitle: 'My Collections',
      newCollection: 'New collection',
      createTitle: 'Create custom collection',
      renameTitle: 'Rename collection',
      deleteTitle: 'Delete collection',
      deleteConfirm: 'Are you sure you want to delete this collection?',
      deleteNotice:
        'Original catalog games and your favorites will remain untouched.',
      nameLabel: 'Collection name',
      namePlaceholder: 'e.g. Want to play, Beaten games, My RPGs...',
      suggestionsLabel: 'Quick suggestions',
      suggestions: [
        'Want to play',
        'Beaten games',
        'My RPGs',
        'Favorite games',
        'My wishlist',
      ],
      addGamesBtn: 'Add games',
      addGamesTitle: 'Add games from catalog',
      searchCatalogPlaceholder: 'Search catalog games...',
      noCatalogMatches: 'No games found for this search.',
      chooseCoverBtn: 'Cover',
      chooseCoverTitle: 'Choose collection cover',
      automaticCover: 'Automatic cover',
      automaticCoverDesc: 'Uses the cover of the first game in this collection',
      renameAction: 'Rename',
      deleteAction: 'Delete',
      createAction: 'Create collection',
      saveAction: 'Save',
      cancelAction: 'Cancel',
      backToFavorites: 'Back to Favorites',
      emptyCollectionsTitle: 'You have not created any collections yet',
      emptyCollectionsDesc:
        'Organize your personal library into lists like "Want to play", "Beaten games", or "My RPGs".',
      emptyCollectionGames: 'No games added to this collection yet.',
      removeFromCollection: 'Remove from collection',
      addedBadge: 'Added',
      saveToCollectionTitle: 'Save to collection',
      saveToCollectionDesc: 'Choose which collections include this game.',
      quickCreateAndAdd: 'Create new collection with this game',
      signInPromptTitle: 'Sign in to save your collections',
      signInPromptDesc:
        'Connect your Google account to create and sync personal collections in your library.',
      signInBtn: 'Sign in with Google',
      schemaMissingTitle: 'Collections database setup pending',
      schemaMissingDesc:
        'Run the custom collections SQL migration in Supabase to enable cloud saving.',
      selectInitialGames: 'Add games now (optional)',
      selectedCount: 'selected',
    },
    catalog: {
      searchPlaceholder: 'Search games...',
      filters: 'Filters',
      categories: 'Categories',
      allCategories: 'All',
      sortRecent: 'Newest',
      sortName: 'Name (A-Z)',
      sortSize: 'Size',
      featured: 'Featured',
      allGames: 'All games',
      favorites: 'Favorites',
      reloadCatalog: 'Reload catalog',
      clearFilters: 'Clear filters',
      emptyFilter: 'No games found matching the current filters.',
      emptyCatalog: 'No games found in catalog.',
      emptyFavorites:
        'You have no favorites yet. Tap the heart icon on any port to save it here.',
      listMode: 'List View',
      gridMode: 'Grid View',
      refreshCatalog: 'Refresh catalog',
      featuredBadge: '★ FEATURED',
    },
    history: {
      title: 'Your history',
      tabsViews: 'Views',
      tabsDownloads: 'Downloads',
      recentActivity: 'Recent activity',
      filterLabel: 'Filter',
      filterAll: 'All',
      filterToday: 'Today',
      filterWeek: 'This week',
      groupToday: 'Today',
      groupYesterday: 'Yesterday',
      groupWeek: 'This week',
      groupOlder: 'Older',
      searchPlaceholder: 'Search history by name...',
      typeGame: 'Game',
      typeApp: 'App',
      viewedAtPrefix: 'Viewed on',
      downloadedAtPrefix: 'Started on',
      emptyViewsTitle: 'Your views will appear here',
      emptyViewsDescription:
        'Games and apps recently opened on DroidPort Store.',
      emptyTitle: 'Your downloads will appear here',
      emptyDescription: 'Games and apps downloaded via DroidPort Store.',
      emptyFilteredTitle: 'No matching records',
      emptyFilteredDescription:
        'No items match the current period filter or search.',
      clearFilters: 'Clear filters',
      clearHistory: 'Clear history',
      clearModalTitle: 'Clear history?',
      clearModalDescViews:
        'This will remove all records from the Views tab for your account.',
      clearModalDescDownloads:
        'This will remove all records from the Downloads tab for your account.',
      clearModalDescAll:
        'This will remove all saved views and downloads for your account.',
      clearCurrentTabAction: 'Clear this tab',
      clearAllAction: 'Clear all',
      cancelAction: 'Cancel',
      removeEntryLabel: 'Remove record',
      openItemLabel: 'Open page',
      unavailableInCatalog: 'Item unavailable in current catalog',
      loadMore: 'Load more',
      loadingMore: 'Loading...',
      downloadAgain: 'Download again',
      direct: 'Direct',
      p2p: 'P2P',
      copyMagnet: 'Copy Magnet Link',
      statusRedirectedBrowser: 'Sent to browser',
      statusSentP2P: 'Opened in P2P client',
      statusFailed: 'Failed to start',
      statusCancelled: 'Cancelled',
      statusPaused: 'Paused',
      statusStarted: 'Started',
      syncErrorBanner: 'Could not sync cloud history right now.',
      retrySync: 'Try again',
      recordSingular: 'record',
      recordPlural: 'records',
    },
    settings: {
      title: 'Settings',
      accountSectionTitle: 'Google Account',
      accountConnected: 'Connected for community reports',
      accountGuestTitle: 'Sign in with Google',
      accountGuestDesc:
        'Connect your account to submit, edit, or manage your performance reports.',
      signInGoogle: 'Sign in with Google',
      redirecting: 'Redirecting...',
      signOut: 'Sign out',
      appearanceSectionTitle: 'Appearance & Language',
      themeLabel: 'App theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themePurple: 'Purple',
      themeSystem: 'System',
      languageLabel: 'Language',
      languageDeviceDefault: 'Device default',
      preferencesSectionTitle: 'Catalog & Updates',
      defaultViewLabel: 'Catalog layout',
      defaultViewList: 'List',
      defaultViewGrid: 'Grid',
      autoUpdatesLabel: 'Check for updates automatically',
      autoUpdatesDesc: 'Notifies on launch when a new APK version is available.',
      checkUpdatesNow: 'Check now',
      checkingUpdates: 'Checking...',
      upToDateMessage: 'You are already running the latest version.',
      updateFoundMessage: 'New update found!',
      libreTorrentTitle: 'Recommended P2P client (LibreTorrent)',
      libreTorrentDesc:
        'Recommended for large games at full speed using the P2P button.',
      libreTorrentAction: 'Install',
      discordTitle: 'Join Official Discord',
      discordDesc: 'Ask questions, report bugs, and request new ports',
      discordAction: 'Join Official Discord',
      discordUnavailable: 'Unavailable right now',
      discordErrorHint: 'Could not load the Discord invite link right now.',
      storageSectionTitle: 'Storage & Data',
      clearHistoryTitle: 'Clear download history',
      clearHistoryDesc: 'Removes local download history entries',
      clearFavoritesTitle: 'Clear favorites',
      clearFavoritesDesc: 'Removes all locally saved favorite games',
      clearAction: 'Clear',
      clearedAction: 'Cleared',
      recordSingular: 'entry',
      recordPlural: 'entries',
      favoriteSingular: 'favorite',
      favoritePlural: 'favorites',
      aboutTitle: 'About the App',
      aboutDesc:
        'is a mobile-first storefront dedicated to Android game ports.',
      versionLabel: 'Version',
      engineLabel: 'Download Engine: Native Browser / Android System Manager',
      persistenceLabel: 'Storage: localStorage (preferences & favorites) + IndexedDB (history)',
    },
    details: {
      back: 'Back',
      aboutPort: 'About the Port',
      noDescription: 'No description provided for this port.',
      availableFiles: 'Available Files',
      downloadAll: 'Download All',
      noFiles: 'No files available for download on this port.',
      downloadDirect: 'Direct Download',
      downloadP2P: 'Download P2P',
      downloadAgain: 'Download again',
      copied: 'Copied',
      copyP2P: 'Copy P2P link',
      copyMagnet: 'Copy Magnet Link',
      copyMagnetHint:
        'If your system blocks automatic opening, copy the link and paste it into LibreTorrent.',
      redirectedNotice: 'Redirected to your device download manager',
      maxSpeedTipTitle: 'Tip for maximum speed:',
      maxSpeedTipBody:
        'For large games (over 2 GB), we recommend using the free LibreTorrent app via the P2P button above. It supports pause/resume and full-speed downloads.',
      tutorialVideos: 'Tutorial Videos',
      video: 'Video',
      photoGallery: 'Photo Gallery',
      externalLinkLabel: 'External link',
    },
    community: {
      sectionTitle: 'Does it run on your phone?',
      sectionSubtitle: 'Real community performance reports for',
      reportDevice: 'Report my device',
      connectedAs: 'Signed in as',
      signOut: 'Sign out',
      overallRating: 'Overall score',
      ofFive: 'of 5',
      reportSingular: 'report',
      reportPlural: 'reports',
      avgFps: 'Average FPS',
      amongFpsReports: 'Among reports with FPS',
      distribution: 'Report breakdown',
      good: 'Good',
      playable: 'Playable',
      bad: 'Poor',
      searchPlaceholder: 'Filter by device, brand, Snapdragon, Mali, Adreno...',
      retry: 'Try again',
      emptyTitle: 'No reports for this game yet',
      emptyDesc:
        'Be the first to test and share how this port runs on your phone.',
      emptyFilterTitle: 'No matching devices found',
      emptyFilterDesc: 'Try searching another model, brand, or chipset.',
      authTitle: 'Sign in with Google',
      authDesc:
        'Sign in with your Google account to share how this game runs on your device.',
      signInGoogle: 'Sign in with Google',
      cancel: 'Cancel',
      modalTitle: 'How did it run on your device?',
      detectingDevice: 'Detecting your device...',
      detectedDevice: 'Detected device',
      edit: 'Edit',
      done: 'Done',
      model: 'Model',
      modelFieldLabel: 'Model / Commercial name *',
      chipset: 'Chipset',
      gpu: 'GPU',
      ram: 'RAM',
      android: 'Android',
      notDetected: 'Not detected',
      notDetectedFem: 'Not detected',
      brandLabel: 'Device brand',
      fpsLabel: 'FPS',
      optional: '(optional)',
      howItRan: 'Performance',
      doesNotRun: "Doesn't run",
      perfect: 'Perfect',
      whatNoticed: 'What did you notice?',
      upToFifteen: '(optional, up to 15)',
      oneReportLimitNotice:
        'You already submitted 1 report for this game. To post a new one, delete your previous report first (or edit the existing one).',
      alreadyReportedBtn: 'Already reported this game',
      deletePreviousReport: 'Delete previous report',
      submitReport: 'Submit report',
      submittingReport: 'Submitting report...',
      saveChanges: 'Save changes',
      savingChanges: 'Saving changes...',
      reportSuccess: 'Report submitted! Thank you for helping the community.',
      updateSuccess: 'Report updated successfully!',
    },
    updateModal: {
      titlePrefix: 'New Update Available',
      subtitle: 'A new version of DroidPort Store is ready to install.',
      changelogTitle: 'Update Changelog',
      updateNow: 'Update Now',
      later: 'Later',
    },
    ads: {
      badgeLabel: 'Sponsored',
      sponsoredAriaLabel: 'Sponsored advertisement',
    },
    legal: {
      sectionTitle: 'Legal information',
      termsTitle: 'Terms of Use',
      termsCardDesc: 'Conditions for using DroidPort Store.',
      privacyTitle: 'Privacy Policy',
      privacyCardDesc: 'Understand how your data is handled.',
      deleteAccountTitle: 'Account Deletion',
      deleteAccountCardDesc: 'Request removal of your account and associated data.',
      readDocument: 'Read document',
      versionPrefix: 'v',
      updatedAtLabel: 'Updated on',
      backToConsent: 'Back to consent',
      back: 'Back',
      gateTitle: 'Welcome to DroidPort Store!',
      gateDescription:
        'Before getting started, please read and accept our Terms of Use and Privacy Policy. These documents explain the conditions for using the app and how we handle your information.',
      gateReconsentBadge: 'Updated documents',
      gateReconsentTitle: 'We updated our documents',
      gateReconsentDesc:
        'There was a material update to our Terms of Use or Privacy Policy. Please review and confirm again to continue using the app.',
      gatePreviousVersion: 'Previously accepted:',
      gateCurrentVersion: 'Current version:',
      checkboxTerms: 'I have read and accept the Terms of Use.',
      checkboxPrivacy: 'I have read and acknowledge the Privacy Policy.',
      continueAction: 'Continue',
      savingAction: 'Saving...',
      declineAction: 'Decline',
      declineNoticeTitle: 'Acceptance required to continue',
      declineNoticeBody:
        'To use DroidPort Store, you must accept the Terms of Use and acknowledge the Privacy Policy. The app remains locked until both boxes are checked.',
      pendingConfigTitle: 'Operator details pending completion',
      pendingConfigBody:
        'Some institutional details have not yet been configured by the app operator and are clearly marked in the document:',
      contactCardTitle: 'Official privacy & support channel',
      contactCardDesc:
        'Use this channel to ask questions about privacy or the app.',
      contactEmailLabel: 'Official email',
      contactSendEmail: 'Send email',
      contactCopyEmail: 'Copy email',
      contactCopied: 'Email copied',
      contactPendingNotice:
        'The official privacy email is still pending completion by the app operator.',
      contactPurposes:
        'Account deletion • Data access • Correction • Privacy questions',
      deleteScreenHeading: 'Delete my account',
      deleteScreenDesc:
        'You can request the deletion of your account and the personal data associated with DroidPort Store.',
      deleteGuestTitle: 'No Google account signed in',
      deleteGuestDesc:
        'There is no Google account currently signed in on this device. If you have a DroidPort Store account you wish to delete, sign in below to confirm permanent removal.',
      deleteGuestLocalHint:
        'Local preferences, favorites, and device history can be cleared directly from Settings.',
      deleteGuestSignInBtn: 'Sign in with Google to delete account',
      deleteAccountLabel: 'Currently signed-in account',
      deleteSwitchAccount: 'Sign out of this account',
      deleteRemovedTitle: 'What will be permanently removed',
      deleteRemovedItems: [
        'Stored account ID, email address, display name, and profile photo',
        'Synced viewing history and local viewing cache on this device',
        'Synced download history and local download records on this device',
        'Custom collections and linked catalog games',
        'Community device performance reports submitted by your account',
        'Other personal data associated with your account, where applicable',
      ],
      deleteRetainedTitle: 'What may be retained',
      deleteRetainedBody:
        'To comply with legal obligations (LGPD Art. 16), historical acceptance records for Terms of Use and Privacy Policy are unlinked and anonymized without keeping your account ID or profile data.',
      deleteRetainedLocalBody:
        'Files already downloaded to your device storage via your browser or LibreTorrent remain on your device until you remove them manually.',
      deleteReauthTitle: 'Confirm your identity before deleting',
      deleteReauthDesc:
        'For your safety, permanent deletion requires a recent Google sign-in. Confirm your account to unlock deletion.',
      deleteReauthBtn: 'Verify identity with Google',
      deleteReauthVerified: 'Identity verified recently',
      deleteConfirmCheckbox:
        'I understand this action is permanent, irreversible, and will remove my account and associated data.',
      deleteConfirmInputLabel: 'Type the word below to confirm:',
      deleteConfirmInputPlaceholder: 'Type DELETE',
      deleteSubmitBtn: 'Confirm account deletion',
      deleteSubmittingBtn: 'Deleting account...',
      deleteErrorTitle: 'Deletion was not completed',
      deleteErrorNotDeployed:
        'The automated deletion service is not yet active on the server. Your account and data were not removed.',
      deleteErrorUnauthenticated:
        'Your session expired or could not be verified. Please confirm your Google account again and retry.',
      deleteErrorInvalidConfirmation:
        'Please type the confirmation word exactly as shown to proceed.',
      deleteErrorNetwork:
        'Could not reach the server to complete deletion. Check your connection and try again.',
      deleteErrorGeneric:
        'Something went wrong while deleting your account on the server. Your account was not marked as deleted.',
      deleteErrorContactHint:
        'If the issue continues, request manual deletion through the official privacy channel below.',
      deleteSuccessTitle: 'Account deleted successfully',
      deleteSuccessDesc:
        'Your Google account linked to DroidPort Store and its associated personal data were removed from the server and signed out of this device.',
      deleteSuccessAtLabel: 'Confirmed at',
      deleteSuccessReturnBtn: 'Return to Home',
      deleteSummaryTitle: 'Server-confirmed summary',
      deleteSummaryViews: 'Views removed',
      deleteSummaryDownloads: 'Downloads removed',
      deleteSummaryCollections: 'Collections removed',
      deleteSummaryReports: 'Reports removed',
      deleteSummaryConsentsAnonymized: 'Consent records anonymized',
      viewPrivacyPolicy: 'Privacy Policy',
      viewTermsOfUse: 'Terms of Use',
    },
  },
  es: {
    nav: {
      inicio: 'Inicio',
      jogos: 'Juegos',
      categoria: 'Categoría',
      apps: 'Apps',
      favoritos: 'Favoritos',
      historico: 'Historial',
      configuracoes: 'Ajustes',
    },
    apps: {
      title: 'Apps',
      searchPlaceholder: 'Buscar apps...',
      allApps: 'Todas las apps',
      emptyTitle: 'Aún no hay apps añadidas.',
      emptyFilter: 'No se encontraron apps para esa búsqueda.',
      linkTypeDownload: 'Descarga',
      linkTypeSite: 'Sitio Web',
      linkTypePlayStore: 'Play Store',
      openPlayStore: 'Abrir en Play Store',
      openSite: 'Ir al Sitio de Descarga',
      downloadApp: 'Descargar App',
      aboutApp: 'Sobre la App',
      openLink: 'Abrir Enlace',
      secondaryLinkDefault: 'Enlace Alternativo',
      quickLinkNote: 'Enlace directo — toca para abrir',
    },
    collections: {
      title: 'Categoría',
      searchPlaceholder: 'Buscar colecciones o juegos...',
      gameSingular: 'juego',
      gamePlural: 'juegos',
      emptyTitle: 'Aún no hay categorías creadas.',
      emptyFilter: 'No se encontraron categorías para esa búsqueda.',
      emptyGames: 'Aún no hay juegos añadidos en esta categoría.',
      backToCategories: 'Volver a Categoría',
    },
    userCollections: {
      sectionTitle: 'Mis Colecciones',
      newCollection: 'Nueva colección',
      createTitle: 'Crear colección personalizada',
      renameTitle: 'Renombrar colección',
      deleteTitle: 'Eliminar colección',
      deleteConfirm: '¿Estás seguro de que quieres eliminar esta colección?',
      deleteNotice:
        'Los juegos originales del catálogo y tus favoritos no se verán afectados.',
      nameLabel: 'Nombre de la colección',
      namePlaceholder: 'Ej: Quiero jugar, Completados, Mis RPGs...',
      suggestionsLabel: 'Sugerencias rápidas',
      suggestions: [
        'Quiero jugar',
        'Juegos completados',
        'Mis RPGs',
        'Juegos favoritos',
        'Mi lista de deseos',
      ],
      addGamesBtn: 'Añadir juegos',
      addGamesTitle: 'Añadir juegos del catálogo',
      searchCatalogPlaceholder: 'Buscar juegos del catálogo...',
      noCatalogMatches: 'No se encontraron juegos para esa búsqueda.',
      chooseCoverBtn: 'Portada',
      chooseCoverTitle: 'Elegir portada de la colección',
      automaticCover: 'Portada automática',
      automaticCoverDesc: 'Usa la portada del primer juego en la colección',
      renameAction: 'Renombrar',
      deleteAction: 'Eliminar',
      createAction: 'Crear colección',
      saveAction: 'Guardar',
      cancelAction: 'Cancelar',
      backToFavorites: 'Volver a Favoritos',
      emptyCollectionsTitle: 'Aún no has creado ninguna colección',
      emptyCollectionsDesc:
        'Organiza tu biblioteca personal en listas como "Quiero jugar", "Juegos completados" o "Mis RPGs".',
      emptyCollectionGames: 'Aún no hay juegos en esta colección.',
      removeFromCollection: 'Quitar de la colección',
      addedBadge: 'Añadido',
      saveToCollectionTitle: 'Guardar en colección',
      saveToCollectionDesc: 'Elige en qué colecciones incluir este juego.',
      quickCreateAndAdd: 'Crear nueva colección con este juego',
      signInPromptTitle: 'Inicia sesión para guardar tus colecciones',
      signInPromptDesc:
        'Conecta tu cuenta de Google para crear y sincronizar colecciones personales en tu biblioteca.',
      signInBtn: 'Entrar con Google',
      schemaMissingTitle: 'Configuración de colecciones pendiente',
      schemaMissingDesc:
        'Ejecuta la migración SQL de colecciones personalizadas en Supabase para habilitar el guardado.',
      selectInitialGames: 'Añadir juegos ahora (opcional)',
      selectedCount: 'seleccionado(s)',
    },
    catalog: {
      searchPlaceholder: 'Buscar juegos...',
      filters: 'Filtros',
      categories: 'Categorías',
      allCategories: 'Todas',
      sortRecent: 'Más Recientes',
      sortName: 'Nombre (A-Z)',
      sortSize: 'Tamaño',
      featured: 'Destacados',
      allGames: 'Todos los juegos',
      favorites: 'Favoritos',
      reloadCatalog: 'Recargar catálogo',
      clearFilters: 'Limpar filtros',
      emptyFilter: 'No se encontraron juegos con los filtros actuales.',
      emptyCatalog: 'No se encontraron juegos en el catálogo.',
      emptyFavorites:
        'Aún no tienes favoritos. Toca el corazón en cualquier port para guardarlo aquí.',
      listMode: 'Vista Lista',
      gridMode: 'Vista Cuadrícula',
      refreshCatalog: 'Actualizar catálogo',
      featuredBadge: '★ DESTACADO',
    },
    history: {
      title: 'Tu historial',
      tabsViews: 'Vistas',
      tabsDownloads: 'Descargas',
      recentActivity: 'Actividad reciente',
      filterLabel: 'Filtrar',
      filterAll: 'Todos',
      filterToday: 'Hoy',
      filterWeek: 'Esta semana',
      groupToday: 'Hoy',
      groupYesterday: 'Ayer',
      groupWeek: 'Esta semana',
      groupOlder: 'Más antiguos',
      searchPlaceholder: 'Buscar por nombre en el historial...',
      typeGame: 'Juego',
      typeApp: 'Aplicación',
      viewedAtPrefix: 'Visto el',
      downloadedAtPrefix: 'Iniciado el',
      emptyViewsTitle: 'Tus vistas aparecerán aquí',
      emptyViewsDescription:
        'Juegos y aplicaciones abiertos recientemente en DroidPort Store.',
      emptyTitle: 'Tus descargas aparecerán aquí',
      emptyDescription:
        'Juegos y aplicaciones descargados en DroidPort Store.',
      emptyFilteredTitle: 'Sin registros coincidentes',
      emptyFilteredDescription:
        'Ningún elemento coincide con el filtro o la búsqueda actual.',
      clearFilters: 'Limpiar filtros',
      clearHistory: 'Limpiar historial',
      clearModalTitle: '¿Limpiar historial?',
      clearModalDescViews:
        'Esto eliminará todos los registros de la pestaña Vistas de tu cuenta.',
      clearModalDescDownloads:
        'Esto eliminará todos los registros de la pestaña Descargas de tu cuenta.',
      clearModalDescAll:
        'Esto eliminará todas las vistas y descargas guardadas en tu cuenta.',
      clearCurrentTabAction: 'Limpiar esta pestaña',
      clearAllAction: 'Limpiar todo',
      cancelAction: 'Cancelar',
      removeEntryLabel: 'Eliminar registro',
      openItemLabel: 'Abrir página',
      unavailableInCatalog: 'Elemento no disponible en el catálogo actual',
      loadMore: 'Cargar más',
      loadingMore: 'Cargando...',
      downloadAgain: 'Descargar de nuevo',
      direct: 'Directo',
      p2p: 'P2P',
      copyMagnet: 'Copiar enlace Magnet',
      statusRedirectedBrowser: 'Enviado al navegador',
      statusSentP2P: 'Abierto en cliente P2P',
      statusFailed: 'Error al iniciar',
      statusCancelled: 'Cancelado',
      statusPaused: 'Pausado',
      statusStarted: 'Iniciado',
      syncErrorBanner: 'No se pudo sincronizar el historial en la nube.',
      retrySync: 'Reintentar',
      recordSingular: 'registro',
      recordPlural: 'registros',
    },
    settings: {
      title: 'Ajustes',
      accountSectionTitle: 'Cuenta de Google',
      accountConnected: 'Conectado para reportes de la comunidad',
      accountGuestTitle: 'Inicia sesión con Google',
      accountGuestDesc:
        'Conecta tu cuenta para publicar, editar o gestionar tus reportes de rendimiento.',
      signInGoogle: 'Entrar con Google',
      redirecting: 'Redirigiendo...',
      signOut: 'Cerrar sesión',
      appearanceSectionTitle: 'Apariencia e Idioma',
      themeLabel: 'Tema de la app',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      themePurple: 'Morado',
      themeSystem: 'Sistema',
      languageLabel: 'Idioma',
      languageDeviceDefault: 'Predeterminado del dispositivo',
      preferencesSectionTitle: 'Catálogo y Actualizaciones',
      defaultViewLabel: 'Vista del catálogo',
      defaultViewList: 'Lista',
      defaultViewGrid: 'Cuadrícula',
      autoUpdatesLabel: 'Buscar actualizaciones automáticamente',
      autoUpdatesDesc: 'Avisa al abrir la app cuando haya una nueva versión del APK.',
      checkUpdatesNow: 'Buscar ahora',
      checkingUpdates: 'Buscando...',
      upToDateMessage: 'Ya tienes la versión más reciente.',
      updateFoundMessage: '¡Nueva actualización disponible!',
      libreTorrentTitle: 'Cliente P2P recomendado (LibreTorrent)',
      libreTorrentDesc:
        'Recomendado para juegos pesados a máxima velocidad con el botón P2P.',
      libreTorrentAction: 'Instalar',
      discordTitle: 'Entrar al Discord Oficial',
      discordDesc: 'Resuelve dudas, reporta errores y pide nuevos ports',
      discordAction: 'Entrar al Discord Oficial',
      discordUnavailable: 'No disponible ahora',
      discordErrorHint: 'No se pudo cargar el enlace de Discord en este momento.',
      storageSectionTitle: 'Almacenamiento y Datos',
      clearHistoryTitle: 'Borrar historial de descargas',
      clearHistoryDesc: 'Elimina los registros guardados localmente',
      clearFavoritesTitle: 'Borrar favoritos',
      clearFavoritesDesc: 'Elimina todos los juegos guardados localmente',
      clearAction: 'Borrar',
      clearedAction: 'Borrado',
      recordSingular: 'registro',
      recordPlural: 'registros',
      favoriteSingular: 'favorito',
      favoritePlural: 'favoritos',
      aboutTitle: 'Acerca de la App',
      aboutDesc:
        'es una tienda mobile-first dedicada a ports de juegos para Android.',
      versionLabel: 'Versión',
      engineLabel: 'Motor de Descarga: Navegador Nativo / Gestor del Sistema Android',
      persistenceLabel: 'Persistencia: localStorage (ajustes y favoritos) + IndexedDB (historial)',
    },
    details: {
      back: 'Volver',
      aboutPort: 'Sobre el Port',
      noDescription: 'No hay descripción disponible para este port.',
      availableFiles: 'Archivos Disponibles',
      downloadAll: 'Descargar Todos',
      noFiles: 'No hay archivos disponibles para descargar en este port.',
      downloadDirect: 'Descarga Directa',
      downloadP2P: 'Descargar P2P',
      downloadAgain: 'Descargar de nuevo',
      copied: 'Copiado',
      copyP2P: 'Copiar enlace P2P',
      copyMagnet: 'Copiar enlace Magnet',
      copyMagnetHint:
        'Si el sistema bloquea la apertura automática, copia el enlace y pégalo en LibreTorrent.',
      redirectedNotice: 'Redirigido al gestor de descargas del dispositivo',
      maxSpeedTipTitle: 'Consejo para máxima velocidad:',
      maxSpeedTipBody:
        'Para juegos pesados (más de 2 GB), recomendamos usar la app gratuita LibreTorrent en el botón P2P de arriba. Permite pausar y descarga a máxima velocidad.',
      tutorialVideos: 'Videos Tutoriales',
      video: 'Video',
      photoGallery: 'Galería de Fotos',
      externalLinkLabel: 'Enlace externo',
    },
    community: {
      sectionTitle: '¿Corre en tu celular?',
      sectionSubtitle: 'Reportes reales de la comunidad sobre el rendimiento de',
      reportDevice: 'Reportar mi dispositivo',
      connectedAs: 'Conectado como',
      signOut: 'Salir',
      overallRating: 'Nota general',
      ofFive: 'de 5',
      reportSingular: 'reporte',
      reportPlural: 'reportes',
      avgFps: 'Promedio de FPS',
      amongFpsReports: 'Entre reportes con FPS',
      distribution: 'Distribución',
      good: 'Bueno',
      playable: 'Jugable',
      bad: 'Malo',
      searchPlaceholder: 'Filtrar por modelo, marca, Snapdragon, Mali, Adreno...',
      retry: 'Reintentar',
      emptyTitle: 'Aún no hay reportes para este juego',
      emptyDesc:
        'Sé el primero en probar y compartir cómo funciona este port en tu celular.',
      emptyFilterTitle: 'No se encontraron dispositivos con ese filtro',
      emptyFilterDesc: 'Prueba buscando otro modelo, marca o procesador.',
      authTitle: 'Entrar con Google',
      authDesc:
        'Inicia sesión con tu cuenta de Google para publicar cómo funciona este juego en tu dispositivo.',
      signInGoogle: 'Entrar con Google',
      cancel: 'Cancelar',
      modalTitle: '¿Cómo funcionó en tu dispositivo?',
      detectingDevice: 'Detectando tu dispositivo...',
      detectedDevice: 'Dispositivo detectado',
      edit: 'Editar',
      done: 'Listo',
      model: 'Modelo',
      modelFieldLabel: 'Modelo / Nombre comercial *',
      chipset: 'Chipset',
      gpu: 'GPU',
      ram: 'RAM',
      android: 'Android',
      notDetected: 'No detectado',
      notDetectedFem: 'No detectada',
      brandLabel: 'Marca del dispositivo',
      fpsLabel: 'FPS',
      optional: '(opcional)',
      howItRan: 'Cómo funcionó',
      doesNotRun: 'No abre',
      perfect: 'Perfecto',
      whatNoticed: '¿Qué notaste?',
      upToFifteen: '(opcional, hasta 15)',
      oneReportLimitNotice:
        'Ya enviaste 1 reporte para este juego. Para enviar otro, borra tu reporte anterior primero (o edita el actual).',
      alreadyReportedBtn: 'Ya reportaste este juego',
      deletePreviousReport: 'Borrar reporte anterior',
      submitReport: 'Enviar reporte',
      submittingReport: 'Enviando reporte...',
      saveChanges: 'Guardar cambios',
      savingChanges: 'Guardando cambios...',
      reportSuccess: '¡Reporte enviado! Gracias por ayudar a la comunidad.',
      updateSuccess: '¡Reporte actualizado con éxito!',
    },
    updateModal: {
      titlePrefix: 'Nueva Actualización Disponible',
      subtitle: 'Una nueva versión de DroidPort Store está lista para instalar.',
      changelogTitle: 'Registro de Cambios',
      updateNow: 'Actualizar Ahora',
      later: 'Después',
    },
    ads: {
      badgeLabel: 'Publicidad',
      sponsoredAriaLabel: 'Anuncio patrocinado',
    },
    legal: {
      sectionTitle: 'Información legal',
      termsTitle: 'Términos de Uso',
      termsCardDesc: 'Condiciones para utilizar DroidPort Store.',
      privacyTitle: 'Política de Privacidad',
      privacyCardDesc: 'Entiende cómo se tratan tus datos.',
      deleteAccountTitle: 'Eliminación de Cuenta',
      deleteAccountCardDesc: 'Solicitar eliminación de la cuenta y datos asociados.',
      readDocument: 'Leer documento',
      versionPrefix: 'v',
      updatedAtLabel: 'Actualizado el',
      backToConsent: 'Volver a la aceptación',
      back: 'Volver',
      gateTitle: '¡Bienvenido a DroidPort Store!',
      gateDescription:
        'Antes de comenzar, necesitamos que leas y aceptes nuestros Términos de Uso y nuestra Política de Privacidad. Estos documentos explican las condiciones de uso de la aplicación y cómo tratamos tu información.',
      gateReconsentBadge: 'Documentos actualizados',
      gateReconsentTitle: 'Actualizamos nuestros documentos',
      gateReconsentDesc:
        'Hubo una actualización relevante en los Términos de Uso o la Política de Privacidad. Léelos y confirma nuevamente para continuar.',
      gatePreviousVersion: 'Versión anterior aceptada:',
      gateCurrentVersion: 'Versión actual:',
      checkboxTerms: 'He leído y acepto los Términos de Uso.',
      checkboxPrivacy: 'He leído y estoy al tanto de la Política de Privacidad.',
      continueAction: 'Continuar',
      savingAction: 'Guardando...',
      declineAction: 'Rechazar',
      declineNoticeTitle: 'Aceptación necesaria para continuar',
      declineNoticeBody:
        'Para usar DroidPort Store es obligatorio aceptar los Términos de Uso y confirmar conocimiento de la Política de Privacidad. La app permanecerá bloqueada hasta marcar ambas casillas.',
      pendingConfigTitle: 'Datos del responsable pendientes',
      pendingConfigBody:
        'Algunos datos institucionales aún no fueron configurados por el responsable de la aplicación y aparecen marcados en el documento:',
      contactCardTitle: 'Canal oficial de privacidad y soporte',
      contactCardDesc:
        'Usa este canal para resolver dudas sobre privacidad o sobre la app.',
      contactEmailLabel: 'Correo oficial',
      contactSendEmail: 'Enviar correo',
      contactCopyEmail: 'Copiar correo',
      contactCopied: 'Correo copiado',
      contactPendingNotice:
        'El correo oficial de privacidad aún está pendiente de configuración por el responsable.',
      contactPurposes:
        'Eliminación de cuenta • Acceso a datos • Corrección • Dudas de privacidad',
      deleteScreenHeading: 'Eliminar mi cuenta',
      deleteScreenDesc:
        'Puedes solicitar la eliminación de tu cuenta y de los datos personales asociados a DroidPort Store.',
      deleteGuestTitle: 'Ninguna cuenta de Google conectada',
      deleteGuestDesc:
        'No hay ninguna cuenta de Google iniciada en este dispositivo. Si tienes una cuenta en DroidPort Store y deseas eliminarla, inicia sesión abajo para confirmar la eliminación permanente.',
      deleteGuestLocalHint:
        'Las preferencias, favoritos y el historial local pueden borrarse directamente en Ajustes.',
      deleteGuestSignInBtn: 'Iniciar sesión con Google para eliminar',
      deleteAccountLabel: 'Cuenta conectada actualmente',
      deleteSwitchAccount: 'Cerrar sesión de esta cuenta',
      deleteRemovedTitle: 'Qué se eliminará permanentemente',
      deleteRemovedItems: [
        'ID de cuenta, correo electrónico, nombre visible y foto de perfil almacenados',
        'Historial de vistas sincronizado y caché local en este dispositivo',
        'Historial de descargas sincronizado y registros locales en este dispositivo',
        'Colecciones personalizadas y juegos vinculados',
        'Reportes de rendimiento publicados por tu cuenta',
        'Otros datos personales asociados a la cuenta, cuando corresponda',
      ],
      deleteRetainedTitle: 'Qué puede conservarse',
      deleteRetainedBody:
        'Por obligación legal (LGPD art. 16), los registros históricos de aceptación de los Términos de Uso y la Política de Privacidad se desvinculan y anonimizan, sin conservar tu ID ni datos de perfil.',
      deleteRetainedLocalBody:
        'Los archivos ya descargados en tu dispositivo mediante el navegador o LibreTorrent permanecen allí hasta que los elimines manualmente.',
      deleteReauthTitle: 'Confirma tu identidad antes de eliminar',
      deleteReauthDesc:
        'Por seguridad, la eliminación permanente requiere un inicio de sesión reciente con Google. Confirma tu cuenta para continuar.',
      deleteReauthBtn: 'Confirmar identidad con Google',
      deleteReauthVerified: 'Identidad verificada recientemente',
      deleteConfirmCheckbox:
        'Entiendo que esta acción es permanente, irreversible y eliminará mi cuenta y los datos asociados.',
      deleteConfirmInputLabel: 'Escribe la palabra de abajo para confirmar:',
      deleteConfirmInputPlaceholder: 'Escribe ELIMINAR',
      deleteSubmitBtn: 'Confirmar eliminación de cuenta',
      deleteSubmittingBtn: 'Eliminando cuenta...',
      deleteErrorTitle: 'La eliminación no se completó',
      deleteErrorNotDeployed:
        'El servicio de eliminación automática aún no está activo en el servidor. Tu cuenta y datos no fueron eliminados.',
      deleteErrorUnauthenticated:
        'Tu sesión expiró o no pudo validarse. Confirma tu cuenta de Google nuevamente e inténtalo otra vez.',
      deleteErrorInvalidConfirmation:
        'Escribe la palabra de confirmación exactamente como se indica.',
      deleteErrorNetwork:
        'No se pudo conectar con el servidor para completar la eliminación. Revisa tu conexión e inténtalo de nuevo.',
      deleteErrorGeneric:
        'Ocurrió un error al procesar la eliminación en el servidor. Tu cuenta no fue marcada como eliminada.',
      deleteErrorContactHint:
        'Si el problema persiste, solicita la eliminación manual mediante el canal oficial de privacidad abajo.',
      deleteSuccessTitle: 'Cuenta eliminada con éxito',
      deleteSuccessDesc:
        'Tu cuenta de Google vinculada a DroidPort Store y sus datos personales asociados fueron eliminados del servidor y desconectados de este dispositivo.',
      deleteSuccessAtLabel: 'Confirmado el',
      deleteSuccessReturnBtn: 'Volver al inicio',
      deleteSummaryTitle: 'Resumen confirmado por el servidor',
      deleteSummaryViews: 'Vistas eliminadas',
      deleteSummaryDownloads: 'Descargas eliminadas',
      deleteSummaryCollections: 'Colecciones eliminadas',
      deleteSummaryReports: 'Reportes eliminados',
      deleteSummaryConsentsAnonymized: 'Registros de aceptación anonimizados',
      viewPrivacyPolicy: 'Política de Privacidad',
      viewTermsOfUse: 'Términos de Uso',
    },
  },
};
