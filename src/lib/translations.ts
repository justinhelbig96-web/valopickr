export type Locale = "en" | "de" | "ru"

export const LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: "en", label: "EN", flag: "🇬🇧" },
  { code: "de", label: "DE", flag: "🇩🇪" },
  { code: "ru", label: "RU", flag: "🇷🇺" },
]

export type Translation = {
  nav: { login: string; register: string; matches: string; leaderboard: string }
  ui: {
    home: string; discover: string; profile: string; logout: string; online: string
    welcome: string; dashSub: string; findDuo: string; completeness: string; completeHint: string
    recentMatches: string; noMatchesYet: string; viewAll: string; yourStats: string; linkRiot: string
    statsEmpty: string; totalMatches: string; unread: string; playersOnline: string
    lbTitle: string; lbSub: string; allRegions: string; sortRank: string; empty: string
    searchMatches: string; selectChat: string; selectChatSub: string; messagePh: string; firstMsg: string
    quick: string[]; copied: string; matchedSince: string
    shortcuts: string; pass: string; like: string; refresh: string; compat: string
    featuresTitle: string; featuresSub: string; features: { title: string; desc: string }[]
    statPlayers: string; statTiers: string; statFree: string; statRegions: string
    previewLabel: string
  }
  hero: { badge: string; line1: string; line2prefix: string; heroWords: string[]; sub: string; cta: string; ctaSub: string }
  howTitle: string
  howSub: string
  steps: { title: string; desc: string }[]
  ctaBanner: { title: string; sub: string; cta: string }
  footer: string
  discover: {
    loading: string
    emptyTitle: string
    emptySub: string
    reload: string
    adjustFilters: string
    filter: string
    online: string
    likeStamp: string
    nopeStamp: string
  }
  matches: {
    title: string
    emptyTitle: string
    emptySub: string
    toDiscover: string
    newMatches: string
    messages: string
    writeFirst: string
    matchSingular: string
    matchPlural: string
  }
  profile: {
    logout: string
    noName: string
    tabEdit: string
    tabValorant: string
    changePhoto: string
    labelDisplayName: string
    placeholderDisplayName: string
    labelBio: string
    placeholderBio: string
    labelDiscord: string
    labelSocialLinks: string
    labelSocialLinksOptional: string
    labelPlaystyle: string
    labelLanguages: string
    labelAgentMains: string
    agentMaxHint: string
    saveChanges: string
    saving: string
    saved: string
    valorantAccount: string
    syncStats: string
    syncing: string
    noStats: string
    noAccount: string
    linkAccount: string
  }
}

export const translations: Record<Locale, Translation> = {
  en: {
    nav: {
      login: "Sign In",
      register: "Start Free",
      matches: "Matches",
      leaderboard: "Leaderboard",
    },
    ui: {
      home: "Home", discover: "Discover", profile: "Profile", logout: "Log out", online: "online",
      welcome: "Welcome back", dashSub: "Your duo hub — matches, stats and profile at a glance.", findDuo: "Find a duo",
      completeness: "Profile strength", completeHint: "Complete profiles get significantly more likes.",
      recentMatches: "Recent matches", noMatchesYet: "No matches yet — start swiping.", viewAll: "View all",
      yourStats: "Your stats", linkRiot: "Link Riot account", statsEmpty: "Link your Riot ID to show your stats.",
      totalMatches: "Matches", unread: "Unread", playersOnline: "Players online",
      lbTitle: "Leaderboard", lbSub: "Top ranked players in the ValoPickr community", allRegions: "All regions", sortRank: "Rank", empty: "No ranked players yet",
      searchMatches: "Search matches…", selectChat: "Select a conversation", selectChatSub: "Pick a match on the left to start chatting.",
      messagePh: "Write a message…", firstMsg: "Say hi — break the ice!",
      quick: ["Hey! Up for a duo?", "What's your Riot ID?", "Playing tonight?", "Unrated or comp?"],
      copied: "Copied", matchedSince: "Matched on",
      shortcuts: "Keyboard: ← pass · → like", pass: "Pass", like: "Like", refresh: "Refresh", compat: "Match",
      featuresTitle: "Built for ranked", featuresSub: "Everything you need to find a teammate that actually fits.",
      features: [
        { title: "Live Riot stats", desc: "Rank, K/D and headshot rate synced straight from your Riot account." },
        { title: "Smart compatibility", desc: "Region, rank gap, playstyle and language combined into one score." },
        { title: "Instant chat", desc: "Matched? Chat in real time and swap Discord tags in one click." },
        { title: "Precise filters", desc: "Filter by rank range, region, playstyle and spoken language." },
      ],
      statPlayers: "Registered players", statTiers: "Rank tiers", statFree: "Free to use", statRegions: "Regions",
      previewLabel: "Preview",
    },
    hero: {
      badge: "The #1 Duo Finder for Valorant",
      line1: "Stop Playing",
      line2prefix: "WITH",
      heroWords: ["RANDOMS", "TOXIC MATES", "SMURFS", "LEAVERS"],
      sub: "Match with players who share your rank, playstyle, and mindset. No more excuses — just wins.",
      cta: "Find My Duo — Free",
      ctaSub: "Already have an account? Sign In →",
    },
    howTitle: "How it works",
    howSub: "Find your Duo in 3 Steps",
    steps: [
      {
        title: "Link Your Account",
        desc: "Connect your Riot Account in seconds. Rank, K/D, and headshot rate load automatically.",
      },
      {
        title: "Set Your Filters",
        desc: "Filter by rank from Iron to Radiant. Play with exactly the level you want.",
      },
      {
        title: "Swipe & Match",
        desc: "Right for interest, left to skip. Both swipe right? Instant match — straight into chat.",
      },
    ],
    ctaBanner: {
      title: "Your Duo is Waiting.",
      sub: "Stop climbing alone. Your perfect teammate is already here.",
      cta: "Find My Duo →",
    },
    footer: "ValoPickr — Not an official Riot Games product",
    discover: {
      loading: "LOADING PROFILES",
      emptyTitle: "No more profiles",
      emptySub: "You've swiped through all available profiles.\nAdjust your filters or come back later.",
      reload: "Reload",
      adjustFilters: "Adjust Filters",
      filter: "Filter",
      online: "Online",
      likeStamp: "MATCH ❤️",
      nopeStamp: "NOPE 👎",
    },
    matches: {
      title: "Matches",
      emptyTitle: "No matches yet",
      emptySub: "Keep swiping to find your Duo partner!",
      toDiscover: "Start Swiping",
      newMatches: "New Matches",
      messages: "Messages",
      writeFirst: "Say hi first!",
      matchSingular: "Match",
      matchPlural: "Matches",
    },
    profile: {
      logout: "Logout",
      noName: "No Name",
      tabEdit: "Profile",
      tabValorant: "Valorant",
      changePhoto: "Change photo",
      labelDisplayName: "Display Name",
      placeholderDisplayName: "Your name...",
      labelBio: "Bio",
      placeholderBio: "Tell us about yourself — playstyle, goals...",
      labelDiscord: "Discord Tag",
      labelSocialLinks: "Social Links",
      labelSocialLinksOptional: "(optional)",
      labelPlaystyle: "Playstyle",
      labelLanguages: "Languages",
      labelAgentMains: "Agent Mains",
      agentMaxHint: "(max. 3)",
      saveChanges: "Save Changes",
      saving: "Saving...",
      saved: "Saved!",
      valorantAccount: "Account",
      syncStats: "Sync Stats",
      syncing: "Syncing...",
      noStats: "No stats yet. Click \"Sync Stats\".",
      noAccount: "No Valorant account linked yet",
      linkAccount: "Link Account",
    },
  },
  de: {
    nav: {
      login: "Anmelden",
      register: "Kostenlos starten",
      matches: "Matches",
      leaderboard: "Rangliste",
    },
    ui: {
      home: "Start", discover: "Entdecken", profile: "Profil", logout: "Abmelden", online: "online",
      welcome: "Willkommen zurück", dashSub: "Dein Duo-Hub — Matches, Stats und Profil auf einen Blick.", findDuo: "Duo finden",
      completeness: "Profilstärke", completeHint: "Vollständige Profile bekommen deutlich mehr Likes.",
      recentMatches: "Letzte Matches", noMatchesYet: "Noch keine Matches — fang an zu swipen.", viewAll: "Alle ansehen",
      yourStats: "Deine Stats", linkRiot: "Riot-Account verknüpfen", statsEmpty: "Verknüpfe deine Riot ID, um Stats anzuzeigen.",
      totalMatches: "Matches", unread: "Ungelesen", playersOnline: "Spieler online",
      lbTitle: "Rangliste", lbSub: "Die bestplatzierten Spieler der ValoPickr-Community", allRegions: "Alle Regionen", sortRank: "Rang", empty: "Noch keine Rangspieler",
      searchMatches: "Matches durchsuchen…", selectChat: "Unterhaltung auswählen", selectChatSub: "Wähle links ein Match, um zu chatten.",
      messagePh: "Nachricht schreiben…", firstMsg: "Sag Hallo — brich das Eis!",
      quick: ["Hey! Lust auf Duo?", "Wie ist deine Riot ID?", "Spielst du heute Abend?", "Unrated oder Comp?"],
      copied: "Kopiert", matchedSince: "Gematcht am",
      shortcuts: "Tastatur: ← weiter · → like", pass: "Weiter", like: "Like", refresh: "Neu laden", compat: "Match",
      featuresTitle: "Gebaut für Ranked", featuresSub: "Alles, um einen Mitspieler zu finden, der wirklich passt.",
      features: [
        { title: "Live Riot-Stats", desc: "Rang, K/D und Headshot-Rate direkt aus deinem Riot-Account." },
        { title: "Smarte Kompatibilität", desc: "Region, Rangabstand, Spielstil und Sprache in einem Score." },
        { title: "Sofort-Chat", desc: "Gematcht? Chatte in Echtzeit und tausche Discord-Tags mit einem Klick." },
        { title: "Präzise Filter", desc: "Filter nach Rangbereich, Region, Spielstil und Sprache." },
      ],
      statPlayers: "Registrierte Spieler", statTiers: "Rang-Stufen", statFree: "Kostenlos", statRegions: "Regionen",
      previewLabel: "Vorschau",
    },
    hero: {
      badge: "Der #1 Duo-Finder für Valorant",
      line1: "Schluss mit",
      line2prefix: "MIT",
      heroWords: ["RANDOMS", "TOXIC MATES", "SMURFS", "LEAVERN"],
      sub: "Finde Mitspieler, die zu deinem Rank und Spielstil passen. Keine Ausreden mehr — nur Wins.",
      cta: "Mein Duo finden — Gratis",
      ctaSub: "Schon Account? Anmelden →",
    },
    howTitle: "So funktioniert es",
    howSub: "In 3 Schritten zum Duo",
    steps: [
      {
        title: "Account verknüpfen",
        desc: "Verbinde deinen Riot-Account in Sekunden. Rank, K/D und Headshot-Rate laden automatisch.",
      },
      {
        title: "Filter einstellen",
        desc: "Filtere von Iron bis Radiant. Spiele genau mit dem Level, das du willst.",
      },
      {
        title: "Swipen & Matchen",
        desc: "Rechts für Interesse, links zum Skippen. Beide swipen? Sofortiger Match — direkt in den Chat.",
      },
    ],
    ctaBanner: {
      title: "Dein Duo wartet.",
      sub: "Hör auf, alleine zu climben. Dein perfekter Teammate ist schon hier.",
      cta: "Mein Duo finden →",
    },
    footer: "ValoPickr — Kein offizielles Riot Games Produkt",
    discover: {
      loading: "LADE PROFILE",
      emptyTitle: "Keine Profile mehr",
      emptySub: "Alle verfügbaren Profile wurden geswiped.\nPasse deine Filter an oder komm später wieder.",
      reload: "Erneut laden",
      adjustFilters: "Filter anpassen",
      filter: "Filter",
      online: "Online",
      likeStamp: "MATCH ❤️",
      nopeStamp: "NOPE 👎",
    },
    matches: {
      title: "Matches",
      emptyTitle: "Noch keine Matches",
      emptySub: "Swipt weiter und findet euren Duo-Partner!",
      toDiscover: "Zum Swipen",
      newMatches: "Neue Matches",
      messages: "Nachrichten",
      writeFirst: "Schreib als Erstes!",
      matchSingular: "Match",
      matchPlural: "Matches",
    },
    profile: {
      logout: "Logout",
      noName: "Kein Name",
      tabEdit: "Profil",
      tabValorant: "Valorant",
      changePhoto: "Bild ändern",
      labelDisplayName: "Anzeigename",
      placeholderDisplayName: "Dein Name...",
      labelBio: "Bio",
      placeholderBio: "Erzähl etwas über dich — Spielstil, Ziele...",
      labelDiscord: "Discord Tag",
      labelSocialLinks: "Social Links",
      labelSocialLinksOptional: "(optional)",
      labelPlaystyle: "Spielstil",
      labelLanguages: "Sprachen",
      labelAgentMains: "Agent Mains",
      agentMaxHint: "(max. 3)",
      saveChanges: "Änderungen speichern",
      saving: "Speichern...",
      saved: "Gespeichert!",
      valorantAccount: "Account",
      syncStats: "Sync Stats",
      syncing: "Syncing...",
      noStats: "Noch keine Stats. Klick auf \"Sync Stats\".",
      noAccount: "Noch kein Valorant-Account verknüpft",
      linkAccount: "Account verknüpfen",
    },
  },
  ru: {
    nav: {
      login: "Войти",
      register: "Начать бесплатно",
      matches: "Матчи",
      leaderboard: "Рейтинг",
    },
    ui: {
      home: "Главная", discover: "Поиск", profile: "Профиль", logout: "Выйти", online: "онлайн",
      welcome: "С возвращением", dashSub: "Твой дуо-хаб — матчи, статистика и профиль.", findDuo: "Найти дуо",
      completeness: "Заполненность профиля", completeHint: "Полные профили получают больше лайков.",
      recentMatches: "Последние матчи", noMatchesYet: "Пока нет матчей — начни свайпать.", viewAll: "Все",
      yourStats: "Твоя статистика", linkRiot: "Привязать Riot", statsEmpty: "Привяжи Riot ID, чтобы показать статистику.",
      totalMatches: "Матчи", unread: "Непрочитано", playersOnline: "Игроков онлайн",
      lbTitle: "Рейтинг", lbSub: "Лучшие игроки сообщества ValoPickr", allRegions: "Все регионы", sortRank: "Ранг", empty: "Пока нет игроков с рангом",
      searchMatches: "Поиск матчей…", selectChat: "Выбери диалог", selectChatSub: "Выбери матч слева, чтобы начать чат.",
      messagePh: "Сообщение…", firstMsg: "Напиши первым!",
      quick: ["Привет! Сыграем дуо?", "Какой у тебя Riot ID?", "Играешь сегодня?", "Анрейт или рейтинг?"],
      copied: "Скопировано", matchedSince: "Матч с",
      shortcuts: "Клавиши: ← пропуск · → лайк", pass: "Пропуск", like: "Лайк", refresh: "Обновить", compat: "Совпадение",
      featuresTitle: "Создано для рейтинга", featuresSub: "Всё, чтобы найти тиммейта, который подходит.",
      features: [
        { title: "Статистика Riot", desc: "Ранг, K/D и HS% прямо из аккаунта Riot." },
        { title: "Умная совместимость", desc: "Регион, разница рангов, стиль и язык в одном показателе." },
        { title: "Мгновенный чат", desc: "Матч? Общайся в реальном времени и делись Discord в один клик." },
        { title: "Точные фильтры", desc: "Фильтр по рангу, региону, стилю игры и языку." },
      ],
      statPlayers: "Игроков", statTiers: "Рангов", statFree: "Бесплатно", statRegions: "Регионов",
      previewLabel: "Превью",
    },
    hero: {
      badge: "Лучший поиск дуо для Valorant",
      line1: "Хватит играть",
      line2prefix: "С",
      heroWords: ["РАНДОМАМИ", "ТОКСИКАМИ", "СМУРФАМИ", "ЛИВЕРАМИ"],
      sub: "Найди игроков с твоим рангом и стилем. Никакой токсичности — только победы.",
      cta: "Найти дуо — Бесплатно",
      ctaSub: "Уже есть аккаунт? Войти →",
    },
    howTitle: "Как это работает",
    howSub: "Найди дуо за 3 шага",
    steps: [
      {
        title: "Привяжи аккаунт",
        desc: "Подключи аккаунт Riot за секунды. Ранг, K/D и процент хедшотов грузятся автоматически.",
      },
      {
        title: "Настрой фильтры",
        desc: "Фильтруй от Железного до Радианта. Играй именно с тем уровнем, который хочешь.",
      },
      {
        title: "Свайпай и матчься",
        desc: "Вправо — интерес, влево — пропустить. Оба свайпнули? Мгновенный матч — сразу в чат.",
      },
    ],
    ctaBanner: {
      title: "Твоё дуо ждёт.",
      sub: "Хватит клаймбить в одиночку. Твой идеальный тиммейт уже здесь.",
      cta: "Найти дуо →",
    },
    footer: "ValoPickr — Не является официальным продуктом Riot Games",
    discover: {
      loading: "ЗАГРУЗКА ПРОФИЛЕЙ",
      emptyTitle: "Профилей больше нет",
      emptySub: "Вы просмотрели все доступные профили.\nИзмените фильтры или возвращайтесь позже.",
      reload: "Обновить",
      adjustFilters: "Настроить фильтры",
      filter: "Фильтры",
      online: "Онлайн",
      likeStamp: "МАТЧ ❤️",
      nopeStamp: "НOPE 👎",
    },
    matches: {
      title: "Матчи",
      emptyTitle: "Матчей пока нет",
      emptySub: "Свайпайте дальше, чтобы найти дуо-партнёра!",
      toDiscover: "Свайпать",
      newMatches: "Новые матчи",
      messages: "Сообщения",
      writeFirst: "Напиши первым!",
      matchSingular: "Матч",
      matchPlural: "Матчей",
    },
    profile: {
      logout: "Выйти",
      noName: "Нет имени",
      tabEdit: "Профиль",
      tabValorant: "Valorant",
      changePhoto: "Изменить фото",
      labelDisplayName: "Имя",
      placeholderDisplayName: "Твоё имя...",
      labelBio: "О себе",
      placeholderBio: "Расскажи о себе — стиль игры, цели...",
      labelDiscord: "Discord Tag",
      labelSocialLinks: "Соцсети",
      labelSocialLinksOptional: "(необязательно)",
      labelPlaystyle: "Стиль игры",
      labelLanguages: "Языки",
      labelAgentMains: "Основные агенты",
      agentMaxHint: "(макс. 3)",
      saveChanges: "Сохранить изменения",
      saving: "Сохранение...",
      saved: "Сохранено!",
      valorantAccount: "Аккаунт",
      syncStats: "Sync Stats",
      syncing: "Синхронизация...",
      noStats: "Статистики пока нет. Нажми «Sync Stats».",
      noAccount: "Аккаунт Valorant не привязан",
      linkAccount: "Привязать аккаунт",
    },
  },
}
