"use client"

import { useLanguage } from "@/contexts/LanguageContext"

// German source text → [English, Russian]. Newer UI strings live here instead of the typed
// translations.ts tree; tr() falls back to the German text if a key is missing.
const DICT: Record<string, [string, string]> = {
  // Report
  "Toxisch / Beleidigung": ["Toxic / insults", "Токсичность / оскорбления"],
  "Cheating / Smurfing": ["Cheating / smurfing", "Читы / смурфинг"],
  "Spam / Werbung": ["Spam / advertising", "Спам / реклама"],
  "Unangemessene Inhalte": ["Inappropriate content", "Неприемлемый контент"],
  "Fake-Profil": ["Fake profile", "Фейковый профиль"],
  "Sonstiges": ["Other", "Другое"],
  "Melden": ["Report", "Пожаловаться"],
  "Spieler melden": ["Report player", "Пожаловаться на игрока"],
  "Schließen": ["Close", "Закрыть"],
  "Details (optional)": ["Details (optional)", "Подробности (необязательно)"],
  "Meldung fehlgeschlagen. Bitte später erneut versuchen.": ["Report failed. Please try again later.", "Не удалось отправить жалобу. Попробуйте позже."],
  "Gemeldet – danke!": ["Reported – thanks!", "Жалоба отправлена – спасибо!"],
  "Wird gesendet…": ["Sending…", "Отправка…"],
  "Meldung absenden": ["Submit report", "Отправить жалобу"],
  // Admin reports
  "Toxisch": ["Toxic", "Токсичность"],
  "Cheating": ["Cheating", "Читы"],
  "Spam": ["Spam", "Спам"],
  "Unangemessen": ["Inappropriate", "Неприемлемо"],
  "Fake": ["Fake", "Фейк"],
  "Meldungen": ["Reports", "Жалобы"],
  "Von Spielern gemeldete Accounts": ["Accounts reported by players", "Аккаунты, на которые пожаловались игроки"],
  "Offen": ["Open", "Открытые"],
  "Erledigt": ["Resolved", "Решено"],
  "Verworfen": ["Dismissed", "Отклонено"],
  "Verwerfen": ["Dismiss", "Отклонить"],
  "Keine Meldungen": ["No reports", "Жалоб нет"],
  "gemeldet": ["reported", "жалоба"],
  "von {name}": ["by {name}", "от {name}"],
  // LFG
  "Competitive": ["Competitive", "Рейтинг"],
  "Unrated": ["Unrated", "Без рейтинга"],
  "Premier": ["Premier", "Premier"],
  "Swiftplay": ["Swiftplay", "Swiftplay"],
  "vor {n} Min.": ["{n} min ago", "{n} мин. назад"],
  "vor {n} Std.": ["{n} h ago", "{n} ч. назад"],
  "Konnte nicht posten (max. 3 aktive Posts).": ["Couldn't post (max. 3 active posts).", "Не удалось опубликовать (макс. 3 активных поста)."],
  "Zurück": ["Back", "Назад"],
  "Löschen": ["Delete", "Удалить"],
  "Noch keine Antworten – sei der Erste!": ["No replies yet – be the first!", "Ответов пока нет – будь первым!"],
  "Antworten… z. B. „Bin dabei, add mich“": ["Reply… e.g. \"I'm in, add me\"", "Ответить… напр. «Я в деле, добавь меня»"],
  "Senden": ["Send", "Отправить"],
  "Alle": ["All", "Все"],
  "Suche posten": ["Post search", "Создать поиск"],
  "Titel, z. B. „Suche 2 für Comp, Diamond+, heute 20 Uhr“": ["Title, e.g. \"Need 2 for comp, Diamond+, tonight 8pm\"", "Заголовок, напр. «Ищу 2 в рейтинг, Diamond+, сегодня в 20:00»"],
  "Details (optional): Rollen, Mic, Zeiten…": ["Details (optional): roles, mic, times…", "Подробности (необязательно): роли, микрофон, время…"],
  "Rang ab…": ["Min. rank…", "Ранг от…"],
  "{n} gesucht": ["{n} needed", "нужно {n}"],
  "Posten (24 h sichtbar)": ["Post (visible 24 h)", "Опубликовать (виден 24 ч)"],
  "Keine aktiven Suchen": ["No active searches", "Нет активных поисков"],
  "Poste die erste Suche – sie bleibt 24 Stunden sichtbar.": ["Post the first search – it stays visible for 24 hours.", "Создай первый поиск – он будет виден 24 часа."],
  "Antw.": ["replies", "отв."],
  // Chats
  "Nachricht nicht gesendet (max. 1 Nachricht alle 3 Sekunden).": ["Message not sent (max. 1 message every 3 seconds).", "Сообщение не отправлено (макс. 1 сообщение в 3 секунды)."],
  "Noch keine Nachrichten — schreib die erste!": ["No messages yet — write the first one!", "Сообщений пока нет — напиши первым!"],
  "Mitspieler bewerten": ["Rate teammate", "Оценить тиммейта"],
  "Positiv bewerten": ["Rate positive", "Оценить положительно"],
  "Negativ bewerten": ["Rate negative", "Оценить отрицательно"],
  "Profil ansehen": ["View profile", "Смотреть профиль"],
  "Guter Mate": ["Good mate", "Хороший тиммейт"],
  // Nav
  "Likes": ["Likes", "Лайки"],
  "Admin": ["Admin", "Админ"],
  // Likes page
  "Wer hat mich geliked": ["Who liked me", "Кто меня лайкнул"],
  "{n} Spieler mögen dein Profil": ["{n} players like your profile", "Твой профиль нравится игрокам: {n}"],
  "Noch keine Likes": ["No likes yet", "Лайков пока нет"],
  "Vervollständige dein Profil, damit dich mehr Spieler liken.": ["Complete your profile so more players like you.", "Заполни профиль, чтобы тебя лайкали чаще."],
  "Profil verbessern": ["Improve profile", "Улучшить профиль"],
  "Mit VIP siehst du, wer dich geliked hat": ["With VIP you can see who liked you", "С VIP ты видишь, кто тебя лайкнул"],
  "Lade 3 Freunde ein und erhalte 7 Tage VIP – inklusive Undo und Direktnachrichten.": ["Invite 3 friends and get 7 days of VIP – including undo and direct messages.", "Пригласи 3 друзей и получи 7 дней VIP – с отменой свайпа и личными сообщениями."],
  "VIP freischalten": ["Unlock VIP", "Получить VIP"],
  "Zurück liken": ["Like back", "Лайкнуть в ответ"],
  // Community
  "Chat": ["Chat", "Чат"],
  "Gruppen": ["Groups", "Группы"],
  "Verlassen": ["Leave", "Выйти"],
  "Gruppe": ["Group", "Группа"],
  "Schreib in den globalen Chat…": ["Write in the global chat…", "Напиши в общий чат…"],
  "Name": ["Name", "Название"],
  "z. B. EU Diamond Grind": ["e.g. EU Diamond Grind", "напр. EU Diamond Grind"],
  "Beschreibung": ["Description", "Описание"],
  "Wer passt rein?": ["Who fits in?", "Кого вы ищете?"],
  "Region": ["Region", "Регион"],
  "Plätze": ["Slots", "Места"],
  "Erstellen": ["Create", "Создать"],
  "Noch keine Gruppen": ["No groups yet", "Групп пока нет"],
  "Erstelle die erste Gruppe und such dir ein Team.": ["Create the first group and find a team.", "Создай первую группу и найди команду."],
  "Öffnen": ["Open", "Открыть"],
  "Voll": ["Full", "Заполнена"],
  "Beitreten": ["Join", "Вступить"],
  // Dashboard
  "Freunde einladen": ["Invite friends", "Пригласить друзей"],
  "Alle 3 Einladungen: 7 Tage VIP. VIPs können jeden direkt anschreiben – ohne Match.": ["Every 3 invites: 7 days of VIP. VIPs can message anyone directly – no match needed.", "Каждые 3 приглашения: 7 дней VIP. VIP могут писать любому напрямую – без мэтча."],
  "{n} eingeladen · noch {m} bis zum nächsten Bonus": ["{n} invited · {m} more to the next bonus", "Приглашено: {n} · до бонуса осталось {m}"],
  "Link kopiert": ["Link copied", "Ссылка скопирована"],
  "Einladungslink kopieren": ["Copy invite link", "Скопировать ссылку"],
  "Einladungscode wird nach dem Datenbank-Update verfügbar.": ["Invite code will be available after the database update.", "Код приглашения появится после обновления базы данных."],
  // Discover
  "Rang-Abstand": ["Rank gap", "Разница рангов"],
  "Spielstil": ["Playstyle", "Стиль игры"],
  "Sprachen": ["Languages", "Языки"],
  "Undo ist ein VIP-Feature": ["Undo is a VIP feature", "Отмена – функция VIP"],
  "Undo nicht möglich": ["Undo not possible", "Отмена невозможна"],
  "Swipe konnte nicht gespeichert werden. Bitte erneut versuchen.": ["Could not save your swipe. Please try again.", "Не удалось сохранить свайп. Попробуйте ещё раз."],
  "– per Einladung freischalten": ["– unlock via invites", "– открой через приглашения"],
  "Positive Bewertungen von Mitspielern": ["Positive ratings from teammates", "Положительные оценки тиммейтов"],
  "Stats noch nicht synchronisiert": ["Stats not synced yet", "Статистика ещё не синхронизирована"],
  "Noch kein Riot-Account verknüpft": ["No Riot account linked yet", "Аккаунт Riot ещё не привязан"],
  "Undo (VIP)": ["Undo (VIP)", "Отмена (VIP)"],
  "Letzten Swipe zurücknehmen (VIP)": ["Undo last swipe (VIP)", "Отменить последний свайп (VIP)"],
  "Warum ihr passt": ["Why you match", "Почему вы подходите"],
  "Als Nächstes": ["Up next", "Далее"],
  "Keine weiteren Profile.": ["No more profiles.", "Больше профилей нет."],
  // Leaderboard
  "Direkt anschreiben (VIP)": ["Message directly (VIP)", "Написать напрямую (VIP)"],
  "Direkt anschreiben": ["Message directly", "Написать напрямую"],
  // Profile
  "Bitte ein Bild unter 5 MB wählen.": ["Please choose an image under 5 MB.", "Выбери изображение меньше 5 МБ."],
  "Upload fehlgeschlagen: {e}": ["Upload failed: {e}", "Ошибка загрузки: {e}"],
  "Öffentliches Profil": ["Public profile", "Публичный профиль"],
  "Geschlecht": ["Gender", "Пол"],
  "(optional)": ["(optional)", "(необязательно)"],
  "Männlich": ["Male", "Мужской"],
  "Weiblich": ["Female", "Женский"],
  "Divers": ["Diverse", "Другой"],
  "Profilbild": ["Profile picture", "Фото профиля"],
  "Bio": ["Bio", "О себе"],
  "Riot ID": ["Riot ID", "Riot ID"],
  "Discord": ["Discord", "Discord"],
  "Agent-Mains": ["Agent mains", "Мейны"],
  // Public profile
  "Kostenlos starten": ["Get started free", "Начать бесплатно"],
  "Stats": ["Stats", "Статистика"],
  "Keine Stats verknüpft.": ["No stats linked.", "Статистика не привязана."],
  "Agents & Sprachen": ["Agents & languages", "Агенты и языки"],
  "Keine Angaben.": ["Not specified.", "Не указано."],
  "Mit {name} spielen?": ["Play with {name}?", "Сыграть с {name}?"],
  "Erstelle ein kostenloses Profil und finde dein Duo.": ["Create a free profile and find your duo.", "Создай бесплатный профиль и найди дуо."],
  "Zum Duo-Finder": ["Open duo finder", "К поиску дуо"],
  "Sprache": ["Language", "Язык"],
  "Rang-Bereich": ["Rank range", "Диапазон рангов"],
  "Zurücksetzen": ["Reset", "Сбросить"],
  "Filter anwenden": ["Apply filters", "Применить"],
  "Jetzt schreiben": ["Message now", "Написать сейчас"],
  "Weiter swipen": ["Keep swiping", "Продолжить свайпать"],
  // Landing
  "Swipes insgesamt": ["Total swipes", "Всего свайпов"],
}

const IDX = { en: 0, ru: 1 } as const

export function translate(locale: string, de: string, vars?: Record<string, string | number>) {
  const row = DICT[de]
  let s = locale === "de" || !row ? de : row[IDX[locale as keyof typeof IDX] ?? 0]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export function useTr() {
  const { locale } = useLanguage()
  return (de: string, vars?: Record<string, string | number>) => translate(locale, de, vars)
}
