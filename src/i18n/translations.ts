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
  },
};
