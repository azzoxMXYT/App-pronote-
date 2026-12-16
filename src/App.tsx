import { useCallback, useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  Activity,
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleHelp,
  Clock3,
  CloudSun,
  Coffee,
  Download,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  TrendingUp,
  Utensils,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { demoData, defaultTasks } from './data/demo';
import { api, ApiError, type LoginPayload, type SessionInfo } from './lib/api';
import type {
  AbsenceItem,
  DashboardData,
  HomeworkItem,
  LessonItem,
  MessageItem,
  PageId,
  PersonalTask,
  RecipientItem,
  SubjectAverage,
} from './types';

const NAV_GROUPS: { title: string; items: { id: PageId; label: string; icon: LucideIcon; badge?: string }[] }[] = [
  {
    title: 'MON ESPACE',
    items: [
      { id: 'home', label: 'Aujourd’hui', icon: LayoutDashboard },
      { id: 'timetable', label: 'Emploi du temps', icon: CalendarDays },
      { id: 'homework', label: 'Travail à faire', icon: ListChecks },
      { id: 'grades', label: 'Notes & moyennes', icon: GraduationCap },
    ],
  },
  {
    title: 'VIE SCOLAIRE',
    items: [
      { id: 'messages', label: 'Messages', icon: MessageSquare },
      { id: 'attendance', label: 'Absences', icon: CalendarCheck2 },
      { id: 'canteen', label: 'Menu du self', icon: Utensils },
    ],
  },
];

const ALL_PAGES: { id: PageId; label: string; icon: LucideIcon }[] = NAV_GROUPS.flatMap((group) => group.items);
const PAGE_COPY: Record<PageId, { title: string; subtitle: string }> = {
  home: { title: 'Ton espace', subtitle: 'Un petit coup d’œil pour bien commencer.' },
  timetable: { title: 'Emploi du temps', subtitle: 'Tous tes cours, les salles et les changements au même endroit.' },
  homework: { title: 'Travail à faire', subtitle: 'Tes devoirs Pronote et tes propres rappels réunis.' },
  grades: { title: 'Notes & moyennes', subtitle: 'Ta progression, matière par matière.' },
  messages: { title: 'Messages', subtitle: 'Reste en contact avec ton établissement.' },
  attendance: { title: 'Absences', subtitle: 'Un suivi clair de ta présence en cours.' },
  canteen: { title: 'Menu du self', subtitle: 'Jette un œil à ce qu’il y a au menu cette semaine.' },
  settings: { title: 'Réglages', subtitle: 'Personnalise NOVA comme tu en as envie.' },
};

const ENT_OPTIONS = [
  { id: 'direct', label: 'Accès direct PRONOTE' },
  { id: 'ileDeFrance', label: 'ENT Île-de-France' },
  { id: 'essonne', label: 'ENT Essonne' },
  { id: 'ent77', label: 'ENT Seine-et-Marne' },
  { id: 'valDeMarne', label: 'ENT Val-de-Marne' },
  { id: 'monbureaunumerique', label: 'Mon Bureau Numérique' },
  { id: 'entHdf', label: 'ENT Hauts-de-France' },
  { id: 'eclatBfc', label: 'ÉCLAT-BFC' },
  { id: 'acReims', label: 'ENT Grand Est / Reims' },
  { id: 'occitanieMontpellier', label: 'ENT Occitanie' },
  { id: 'atriumSud', label: 'Atrium Sud' },
  { id: 'lyceeconnecteAquitaine', label: 'Lycée Connecté' },
];

const localDateKey = (value: string | Date) => {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const dateAtMidnight = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};
const startOfWeek = (date: Date) => {
  const result = dateAtMidnight(date);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};
const addDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
const addWeeks = (date: Date, weeks: number) => addDays(date, weeks * 7);
const formatTime = (value: string | Date) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const formatLongDate = (value: string | Date, includeYear = false) => {
  const text = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', ...(includeYear ? { year: 'numeric' as const } : {}),
  }).format(new Date(value));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const formatShortDate = (value: string | Date) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(value));
const formatDayName = (value: string | Date, short = false) => new Intl.DateTimeFormat('fr-FR', { weekday: short ? 'short' : 'long' }).format(new Date(value));
const formatMonth = (value: string | Date) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(value));
const formatNumber = (value: string | number) => {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};
const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
};
const schoolYearLabel = (() => {
  const now = new Date();
  const start = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}–${start + 1}`;
})();
const relativeDue = (value: string) => {
  const due = dateAtMidnight(new Date(value));
  const today = dateAtMidnight(new Date());
  const delta = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (delta < 0) return 'En retard';
  if (delta === 0) return 'À rendre aujourd’hui';
  if (delta === 1) return 'À rendre demain';
  return `Pour le ${formatShortDate(value)}`;
};
const fullDateTime = (value: string) => `${formatLongDate(value)} · ${formatTime(value)}`;
const colorStyle = (color: string): CSSProperties => ({ '--item-color': color } as CSSProperties);

function readStoredTasks(): PersonalTask[] {
  try {
    const value = localStorage.getItem('nova-personal-tasks');
    if (value) return JSON.parse(value) as PersonalTask[];
  } catch {
    // Local planner data is optional; fall back to the examples.
  }
  return defaultTasks;
}
function readStoredGoal(): number {
  try {
    const value = Number(localStorage.getItem('nova-grade-goal'));
    return value >= 1 && value <= 20 ? value : 16;
  } catch {
    return 16;
  }
}
function readStoredTheme(): boolean {
  try { return localStorage.getItem('nova-theme') === 'dark'; } catch { return false; }
}

function App() {
  const [page, setPage] = useState<PageId>('home');
  const [data, setData] = useState<DashboardData>(demoData);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(Math.min((new Date().getDay() + 6) % 7, 4));
  const [tasks, setTasks] = useState<PersonalTask[]>(readStoredTasks);
  const [goal, setGoal] = useState(readStoredGoal);
  const [darkMode, setDarkMode] = useState(readStoredTheme);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [showConnection, setShowConnection] = useState(false);
  const [showCompose, setShowCompose] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showFocus, setShowFocus] = useState(false);
  const [childOptions, setChildOptions] = useState<SessionInfo['children']>([]);
  const [showChildPicker, setShowChildPicker] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [homeworkFilter, setHomeworkFilter] = useState<'all' | 'open' | 'done'>('all');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const notify = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
    window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try { localStorage.setItem('nova-theme', darkMode ? 'dark' : 'light'); } catch { /* no-op */ }
  }, [darkMode]);

  useEffect(() => {
    try { localStorage.setItem('nova-personal-tasks', JSON.stringify(tasks)); } catch { /* no-op */ }
  }, [tasks]);

  useEffect(() => {
    try { localStorage.setItem('nova-grade-goal', String(goal)); } catch { /* no-op */ }
  }, [goal]);

  useEffect(() => {
    let active = true;
    api.session()
      .then(async (session) => {
        if (!active || !session.connected) return;
        setConnected(true);
        setChildOptions(session.children ?? []);
        setSelectedChildId(session.selectedChild ?? '');
        const freshData = await api.dashboard();
        if (active) setData(freshData);
      })
      .catch(() => undefined)
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!activeConversation && data.messages.length) setActiveConversation(data.messages[0].id);
    else if (activeConversation && !data.messages.some((message) => message.id === activeConversation)) {
      setActiveConversation(data.messages[0]?.id ?? null);
    }
  }, [activeConversation, data.messages]);

  useEffect(() => {
    const handler = (event: Event) => {
      const prompt = event as BeforeInstallPromptEvent;
      prompt.preventDefault();
      setInstallPrompt(prompt);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const displayData = useMemo(() => {
    if (connected || weekOffset === 0) return data;
    const shiftDate = (value: string) => new Date(new Date(value).getTime() + weekOffset * 7 * 86_400_000).toISOString();
    return {
      ...data,
      lessons: data.lessons.map((lesson) => ({ ...lesson, start: shiftDate(lesson.start), end: shiftDate(lesson.end) })),
      homework: data.homework.map((item) => ({ ...item, due: shiftDate(item.due) })),
      menus: data.menus.map((menu) => ({ ...menu, date: shiftDate(menu.date) })),
    };
  }, [connected, data, weekOffset]);

  const unreadCount = data.messages.filter((message) => message.unread).length + data.notices.filter((notice) => !notice.read).length;
  const activeMessage = data.messages.find((message) => message.id === activeConversation) ?? null;

  const navigate = (nextPage: PageId) => {
    setPage(nextPage);
    setMobileMoreOpen(false);
    setNoticeOpen(false);
    setProfileOpen(false);
    if (nextPage === 'timetable') setSelectedDay(Math.min((new Date().getDay() + 6) % 7, 4));
    if (nextPage === 'home' && weekOffset !== 0) {
      setWeekOffset(0);
      if (connected) api.dashboard(0).then(setData).catch(() => undefined);
    }
  };

  const changeWeek = async (nextOffset: number) => {
    const safeOffset = Math.max(-10, Math.min(10, nextOffset));
    setWeekOffset(safeOffset);
    if (connected) {
      try { setData(await api.dashboard(safeOffset)); }
      catch { notify('Impossible de charger cette semaine pour le moment.', 'error'); }
    }
  };

  const handleConnect = async (payload: LoginPayload) => {
    const session = await api.login(payload);
    setConnected(true);
    setWeekOffset(0);
    setChildOptions(session.children ?? []);
    setSelectedChildId(session.selectedChild ?? '');
    let dataLoaded = true;
    try {
      setData(await api.dashboard(0));
    } catch {
      dataLoaded = false;
    }
    setShowConnection(false);
    setPage('home');
    if (session.children && session.children.length > 1) setShowChildPicker(true);
    notify(dataLoaded ? 'Compte Pronote connecté. Bienvenue dans NOVA !' : 'Connexion réussie, mais les données n’ont pas pu être chargées. Réessaie dans un instant.', dataLoaded ? 'success' : 'error');
  };

  const handleSelectChild = async (childId: string) => {
    try {
      const session = await api.selectChild(childId);
      setSelectedChildId(childId);
      setWeekOffset(0);
      setShowChildPicker(false);
      setData(await api.dashboard(0));
      notify(`Profil de ${session.children?.find((child) => child.id === childId)?.name ?? 'l’élève'} sélectionné.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Impossible de changer de profil.', 'error');
    }
  };

  const handleLogout = async () => {
    try { await api.logout(); } catch { /* local demo still opens if the API is offline */ }
    setConnected(false);
    setData(demoData);
    setWeekOffset(0);
    setChildOptions([]);
    setSelectedChildId('');
    setActiveConversation(null);
    setProfileOpen(false);
    notify('Session terminée. Tu es repassé·e en mode découverte.');
  };

  const toggleHomework = async (item: HomeworkItem) => {
    const nextDone = !item.done;
    const previous = data;
    setData((current) => ({
      ...current,
      homework: current.homework.map((entry) => entry.id === item.id ? { ...entry, done: nextDone } : entry),
    }));
    if (connected) {
      try {
        await api.setHomeworkStatus(item.id, nextDone);
        notify(nextDone ? 'Devoir marqué comme terminé.' : 'Devoir remis dans ta liste.');
      } catch (error) {
        setData(previous);
        notify(error instanceof Error ? error.message : 'La mise à jour a échoué.', 'error');
      }
    }
  };

  const togglePersonalTask = (taskId: string) => {
    setTasks((current) => current.map((task) => task.id === taskId ? { ...task, done: !task.done } : task));
  };

  const addPersonalTask = (task: Omit<PersonalTask, 'id' | 'done'>) => {
    setTasks((current) => [{ ...task, id: `personal-${crypto.randomUUID()}`, done: false }, ...current]);
    setShowTaskModal(false);
    notify('Rappel ajouté à ton planning.');
  };

  const saveGoal = (nextGoal: number) => {
    setGoal(nextGoal);
    setShowGoalModal(false);
    notify(`Objectif mis à jour : ${nextGoal}/20.`);
  };

  const markMessageRead = async (message: MessageItem) => {
    setActiveConversation(message.id);
    if (message.unread) {
      setData((current) => ({
        ...current,
        messages: current.messages.map((item) => item.id === message.id ? { ...item, unread: false } : item),
      }));
      if (connected) {
        try { await api.markRead(message.id); } catch { /* unread state remains local */ }
      }
    }
  };

  const sendReply = async (messageId: string, content: string) => {
    if (!content.trim()) return;
    if (connected) {
      await api.reply(messageId, content.trim());
      const refreshed = await api.dashboard(weekOffset);
      setData(refreshed);
    } else {
      const now = new Date().toISOString();
      setData((current) => ({
        ...current,
        messages: current.messages.map((item) => item.id === messageId ? {
          ...item,
          preview: content.trim(),
          date: now,
          messages: [...(item.messages ?? []), { id: `local-${Date.now()}`, author: current.profile.name, content: content.trim(), created: now, own: true }],
        } : item),
      }));
    }
    notify('Message envoyé.');
  };

  const sendNewDiscussion = async (subject: string, content: string, recipient: RecipientItem) => {
    if (connected) {
      await api.newDiscussion(subject, content, [recipient.id]);
      setData(await api.dashboard(weekOffset));
    } else {
      const now = new Date().toISOString();
      const newMessage: MessageItem = {
        id: `local-${Date.now()}`,
        subject,
        person: recipient.name,
        preview: content,
        date: now,
        unread: false,
        messages: [{ id: `local-msg-${Date.now()}`, author: data.profile.name, content, created: now, own: true }],
      };
      setData((current) => ({ ...current, messages: [newMessage, ...current.messages] }));
      setActiveConversation(newMessage.id);
    }
    setShowCompose(false);
    navigate('messages');
    notify('Nouvelle conversation envoyée.');
  };

  const exportCalendar = async () => {
    try {
      let content: string;
      if (connected) content = await api.exportIcal();
      else {
        const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
        const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const events = displayData.lessons.map((lesson) => [
          'BEGIN:VEVENT', `UID:${lesson.id}@nova`, `DTSTART:${stamp(lesson.start)}`, `DTEND:${stamp(lesson.end)}`,
          `SUMMARY:${escapeIcs(lesson.subject)}`, `LOCATION:${escapeIcs(lesson.room)}`, `DESCRIPTION:${escapeIcs(lesson.teacher)}`, 'END:VEVENT',
        ].join('\r\n')).join('\r\n');
        content = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NOVA//FR\r\nCALSCALE:GREGORIAN\r\n${events}\r\nEND:VCALENDAR`;
      }
      const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'nova-emploi-du-temps.ics';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Calendrier exporté au format .ics.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Impossible d’exporter le calendrier.', 'error');
    }
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      notify('Les notifications ne sont pas prises en charge sur ce navigateur.', 'error');
      return;
    }
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    const enabled = permission === 'granted';
    setNotificationsEnabled(enabled);
    if (enabled) {
      new Notification('NOVA est prête !', { body: 'Les notifications de ce navigateur sont activées.' });
      notify('Notifications activées sur cet appareil.');
    } else {
      notify('Autorisation refusée dans les réglages du navigateur.', 'error');
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      notify('Dans ton navigateur, choisis « Ajouter à l’écran d’accueil » ou « Installer NOVA ».');
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const searchResults = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return ALL_PAGES.slice(0, 4).map((item) => ({ label: item.label, detail: 'Ouvrir la rubrique', page: item.id }));
    const pages = ALL_PAGES.filter((item) => item.label.toLowerCase().includes(query)).map((item) => ({ label: item.label, detail: 'Rubrique', page: item.id }));
    const homework = data.homework.filter((item) => `${item.subject} ${item.title}`.toLowerCase().includes(query)).slice(0, 3).map((item) => ({ label: item.title, detail: item.subject, page: 'homework' as PageId }));
    return [...pages, ...homework].slice(0, 6);
  }, [data.homework, searchTerm]);

  const renderPage = () => {
    const common = { data: displayData, connected, navigate, notify };
    switch (page) {
      case 'home':
        return <HomePage {...common} tasks={tasks} onOpenConnection={() => setShowConnection(true)} onOpenFocus={() => setShowFocus(true)} />;
      case 'timetable':
        return <TimetablePage {...common} weekOffset={weekOffset} selectedDay={selectedDay} onSelectDay={setSelectedDay} onChangeWeek={changeWeek} onExport={exportCalendar} />;
      case 'homework':
        return <HomeworkPage {...common} tasks={tasks} filter={homeworkFilter} setFilter={setHomeworkFilter} onToggleHomework={toggleHomework} onToggleTask={togglePersonalTask} onAddTask={() => setShowTaskModal(true)} />;
      case 'grades':
        return <GradesPage {...common} goal={goal} onEditGoal={() => setShowGoalModal(true)} />;
      case 'messages':
        return <MessagesPage {...common} activeMessage={activeMessage} onSelectMessage={markMessageRead} onReply={sendReply} onCompose={() => setShowCompose(true)} />;
      case 'attendance':
        return <AttendancePage {...common} onMessage={() => { setShowCompose(true); }} />;
      case 'canteen':
        return <CanteenPage {...common} />;
      case 'settings':
        return <SettingsPage
          {...common}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((current) => !current)}
          notificationsEnabled={notificationsEnabled}
          onEnableNotifications={enableNotifications}
          onOpenConnection={() => setShowConnection(true)}
          onLogout={handleLogout}
          onInstall={handleInstall}
          hasInstallPrompt={Boolean(installPrompt)}
        />;
    }
  };

  const pageTitle = PAGE_COPY[page].title;
  const pageIcon = ALL_PAGES.find((item) => item.id === page)?.icon ?? Settings;
  const PageIcon = pageIcon;
  const pageCount = data.homework.filter((item) => !item.done).length + tasks.filter((task) => !task.done).length;

  return (
    <div className={`app-shell ${loading ? 'is-loading' : ''}`}>
      <aside className="sidebar">
        <div className="brand-lockup">
          <BrandMark />
          <div className="brand-text"><span>NOVA</span><small>VIE SCOLAIRE</small></div>
          <span className="brand-version">BÊTA</span>
        </div>

        <button type="button" className={`school-switcher ${childOptions && childOptions.length > 1 ? 'is-switchable' : ''}`} onClick={() => childOptions && childOptions.length > 1 && setShowChildPicker(true)} aria-label={childOptions && childOptions.length > 1 ? 'Changer de profil élève' : 'Établissement scolaire'}>
          <div className="school-avatar"><GraduationCap size={18} /></div>
          <div className="school-copy"><strong>{data.profile.establishment}</strong><span>{data.profile.className} · {schoolYearLabel}</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </button>

        <nav className="side-navigation" aria-label="Navigation principale">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-title">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.id === 'homework' ? pageCount : item.id === 'messages' ? unreadCount : 0;
                return (
                  <button className={`nav-item ${page === item.id ? 'active' : ''}`} key={item.id} onClick={() => navigate(item.id)}>
                    <Icon size={18} strokeWidth={page === item.id ? 2.3 : 1.9} />
                    <span>{item.label}</span>
                    {badge > 0 && <span className={`nav-badge ${item.id === 'messages' ? 'nav-badge-soft' : ''}`}>{badge > 9 ? '9+' : badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="focus-promo">
          <div className="focus-promo-icon"><Sparkles size={16} /></div>
          <div><strong>Un peu de concentration ?</strong><span>25 minutes rien que pour toi.</span></div>
          <button aria-label="Lancer le minuteur de concentration" onClick={() => setShowFocus(true)}><ArrowUpRight size={16} /></button>
        </div>
        <button className={`nav-item settings-link ${page === 'settings' ? 'active' : ''}`} onClick={() => navigate('settings')}>
          <Settings size={18} /><span>Réglages</span>
        </button>
        <button className="sidebar-profile" onClick={() => connected ? setProfileOpen((open) => !open) : setShowConnection(true)}>
          <Avatar name={data.profile.name} size="small" />
          <span className="sidebar-profile-copy"><strong>{data.profile.name}</strong><small>{connected ? 'Compte connecté' : 'Mode découverte'}</small></span>
          <MoreHorizontal size={18} />
        </button>
        {profileOpen && <div className="sidebar-profile-menu"><button onClick={() => navigate('settings')}><Settings size={15} /> Réglages du compte</button><button onClick={handleLogout}><LogOut size={15} /> Se déconnecter</button></div>}
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="mobile-brand"><BrandMark /><span>NOVA</span></div>
          <div className="breadcrumb"><PageIcon size={16} /><span>MON ESPACE</span><span className="breadcrumb-divider">/</span><strong>{pageTitle.toLocaleUpperCase('fr-FR')}</strong></div>
          <div className="topbar-actions">
            <div className={`top-search ${searchOpen ? 'is-open' : ''}`}>
              {searchOpen && <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} autoFocus placeholder="Rechercher…" onKeyDown={(event) => event.key === 'Escape' && setSearchOpen(false)} />}
              <button className="top-icon" aria-label={searchOpen ? 'Fermer la recherche' : 'Rechercher'} onClick={() => { setSearchOpen((open) => !open); setSearchTerm(''); }}><Search size={18} /></button>
              {searchOpen && <div className="search-popover">
                <div className="popover-overline">{searchTerm ? 'RÉSULTATS' : 'ACCÈS RAPIDE'}</div>
                {searchResults.length ? searchResults.map((result, index) => {
                  const Icon = ALL_PAGES.find((item) => item.id === result.page)?.icon ?? Search;
                  return <button className="search-result" key={`${result.page}-${result.label}-${index}`} onClick={() => { navigate(result.page); setSearchOpen(false); setSearchTerm(''); }}><Icon size={16} /><span><strong>{result.label}</strong><small>{result.detail}</small></span><ArrowRight size={14} /></button>;
                }) : <div className="search-empty">Aucun résultat pour « {searchTerm} ».</div>}
              </div>}
            </div>
            <div className="notification-wrap">
              <button className={`top-icon notification-button ${noticeOpen ? 'selected' : ''}`} aria-label="Notifications" onClick={() => { setNoticeOpen((open) => !open); setProfileOpen(false); }}>
                <Bell size={18} />{unreadCount > 0 && <span className="notification-dot" />}
              </button>
              {noticeOpen && <div className="notification-popover">
                <div className="popover-header"><div><strong>À ne pas manquer</strong><span>{unreadCount ? `${unreadCount} nouveauté${unreadCount > 1 ? 's' : ''}` : 'Tout est à jour'}</span></div><button className="plain-icon" aria-label="Fermer" onClick={() => setNoticeOpen(false)}><X size={16} /></button></div>
                {[...data.notices.filter((notice) => !notice.read).map((notice) => ({ id: notice.id, title: notice.title, detail: notice.category, date: notice.date, kind: 'notice' as const })), ...data.messages.filter((message) => message.unread).map((message) => ({ id: message.id, title: message.subject, detail: message.person, date: message.date, kind: 'message' as const }))].slice(0, 5).map((item) => (
                  <button className="notice-row" key={`${item.kind}-${item.id}`} onClick={() => {
                    if (item.kind === 'message') { setPage('messages'); void markMessageRead(data.messages.find((message) => message.id === item.id)!); }
                    else { setData((current) => ({ ...current, notices: current.notices.map((notice) => notice.id === item.id ? { ...notice, read: true } : notice) })); setPage('home'); }
                    setNoticeOpen(false);
                  }}><span className={`notice-icon ${item.kind}`}><Bell size={15} /></span><span><strong>{item.title}</strong><small>{item.detail} · {formatShortDate(item.date)}</small></span><span className="notice-unread" /></button>
                ))}
                {unreadCount === 0 && <div className="notification-empty"><CheckCircle2 size={26} /><span>Tes notifications sont à jour.</span></div>}
                <button className="popover-footer" onClick={() => { navigate('messages'); setNoticeOpen(false); }}>Ouvrir la messagerie <ArrowRight size={14} /></button>
              </div>}
            </div>
            <div className="topbar-separator" />
            <div className="top-profile-wrap">
              <button className="top-profile" onClick={() => { setProfileOpen((open) => !open); setNoticeOpen(false); }}>
                <Avatar name={data.profile.name} size="small" /><span>{data.profile.firstName}</span><ChevronDown size={14} />
              </button>
              {profileOpen && <div className="profile-popover"><div className="profile-popover-person"><Avatar name={data.profile.name} /><span><strong>{data.profile.name}</strong><small>{data.profile.className}</small></span></div><button onClick={() => { navigate('settings'); setProfileOpen(false); }}><Settings size={15} /> Réglages</button>{connected ? <button onClick={handleLogout}><LogOut size={15} /> Se déconnecter</button> : <button onClick={() => { setShowConnection(true); setProfileOpen(false); }}><LogIn size={15} /> Connecter Pronote</button>}</div>}
            </div>
          </div>
        </header>

        <div className="main-content">
          {!connected && <div className="demo-notice"><span className="demo-indicator"><span /></span><strong>Mode découverte</strong><span>Les exemples affichés sont fictifs.</span><button onClick={() => setShowConnection(true)}>Connecter Pronote <ArrowRight size={14} /></button></div>}
          {loading ? <LoadingState /> : renderPage()}
          <footer className="app-footer"><span>© 2026 NOVA · Ton espace, tes repères.</span><span><ShieldCheck size={13} /> Tes identifiants ne sont jamais stockés sur cet appareil.</span></footer>
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Navigation mobile">
        {[
          { id: 'home' as PageId, icon: LayoutDashboard, label: 'Accueil' },
          { id: 'timetable' as PageId, icon: CalendarDays, label: 'Planning' },
          { id: 'homework' as PageId, icon: ListChecks, label: 'Devoirs' },
          { id: 'grades' as PageId, icon: GraduationCap, label: 'Notes' },
          { id: 'messages' as PageId, icon: MessageSquare, label: 'Messages' },
        ].map((item) => {
          const Icon = item.icon;
          return <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => navigate(item.id)}><Icon size={19} /><span>{item.label}</span>{item.id === 'messages' && unreadCount > 0 && <i />}</button>;
        })}
        <button className="mobile-more-button" onClick={() => setMobileMoreOpen((open) => !open)}><MoreHorizontal size={20} /><span>Plus</span></button>
      </nav>
      {mobileMoreOpen && <>
        <button className="mobile-sheet-backdrop" aria-label="Fermer le menu" onClick={() => setMobileMoreOpen(false)} />
        <div className="mobile-more-sheet">
          <div className="sheet-handle" /><div className="mobile-sheet-title">Plus de rubriques</div>
          <div className="mobile-sheet-grid">{[
            { id: 'attendance' as PageId, label: 'Absences', icon: CalendarCheck2 },
            { id: 'canteen' as PageId, label: 'Menu du self', icon: Utensils },
            { id: 'settings' as PageId, label: 'Réglages', icon: Settings },
          ].map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => navigate(item.id)}><span><Icon size={20} /></span>{item.label}</button>; })}</div>
        </div>
      </>}

      {showConnection && <ConnectionModal onClose={() => setShowConnection(false)} onConnect={handleConnect} />}
      {showCompose && <ComposeModal recipients={data.recipients} onClose={() => setShowCompose(false)} onSend={sendNewDiscussion} />}
      {showTaskModal && <TaskModal onClose={() => setShowTaskModal(false)} onSave={addPersonalTask} />}
      {showGoalModal && <GoalModal currentGoal={goal} onClose={() => setShowGoalModal(false)} onSave={saveGoal} />}
      {showFocus && <FocusModal onClose={() => setShowFocus(false)} />}
      {showChildPicker && childOptions && childOptions.length > 1 && <ChildPickerModal options={childOptions} selectedId={selectedChildId} onSelect={handleSelectChild} onClose={() => setShowChildPicker(false)} />}
      {toast && <div className={`toast toast-${toast.kind}`} role="status"><span>{toast.kind === 'success' ? <CheckCircle2 size={18} /> : <CircleHelp size={18} />}</span><strong>{toast.text}</strong><button aria-label="Fermer" onClick={() => setToast(null)}><X size={15} /></button></div>}
    </div>
  );
}

function BrandMark() {
  return <div className="brand-mark" aria-hidden="true"><span>N</span><i /></div>;
}

function Avatar({ name, size = 'normal' }: { name: string; size?: 'small' | 'normal' | 'large' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'N';
  return <span className={`avatar avatar-${size}`} aria-label={name}>{initials}</span>;
}

function LoadingState() {
  return <div className="loading-state"><span className="loading-orbit" /><strong>On prépare ton espace…</strong><small>Une seconde, ça arrive.</small></div>;
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow ?? 'TON ESPACE'}</div><h1>{title}</h1><p>{subtitle}</p></div>{action && <div className="page-heading-action">{action}</div>}</div>;
}

function MetricCard({ icon: Icon, label, value, suffix, foot, tone, emphasis }: { icon: LucideIcon; label: string; value: string | number; suffix?: string; foot: string; tone: string; emphasis?: string }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18} /></div><div className="metric-label">{label}</div><div className="metric-value">{value}{suffix && <small>{suffix}</small>}</div><div className="metric-foot">{emphasis && <span className="metric-emphasis">{emphasis}</span>}{foot}</div></article>;
}

function HomePage({ data, connected, tasks, navigate, onOpenConnection, onOpenFocus }: {
  data: DashboardData; connected: boolean; tasks: PersonalTask[]; navigate: (page: PageId) => void; onOpenConnection: () => void; onOpenFocus: () => void;
}) {
  const todayLessons = data.lessons.filter((lesson) => localDateKey(lesson.start) === localDateKey(new Date())).sort((a, b) => a.start.localeCompare(b.start));
  const upcomingLesson = data.lessons.filter((lesson) => new Date(lesson.start).getTime() >= Date.now() && !lesson.canceled).sort((a, b) => a.start.localeCompare(b.start))[0];
  const openHomework = data.homework.filter((item) => !item.done).sort((a, b) => a.due.localeCompare(b.due));
  const nextTask = tasks.filter((task) => !task.done).sort((a, b) => a.due.localeCompare(b.due))[0];
  const unreadMessages = data.messages.filter((message) => message.unread);
  const averageValue = formatNumber(data.overallAverage);
  const dayTitle = formatLongDate(new Date(), true);
  const hello = greeting();

  return <>
    <div className="home-intro-row">
      <div className="home-intro-copy"><div className="eyebrow">{dayTitle.toLocaleUpperCase('fr-FR')} <span>·</span> {data.periodName.toLocaleUpperCase('fr-FR')}</div><h1>{hello}, {data.profile.firstName}<span className="hello-dot">.</span></h1><p>Voici ton tableau de bord pour démarrer du bon pied.</p></div>
      <div className="home-intro-actions"><div className={`connection-status ${connected ? 'is-connected' : 'is-demo'}`}><span />{connected ? 'Pronote synchronisé' : 'Mode découverte'}</div><button className="button button-quiet" onClick={onOpenFocus}><AlarmClock size={16} /> Mode focus</button></div>
    </div>

    <section className="welcome-banner">
      <div className="welcome-copy">
        <span className="welcome-kicker"><Sparkles size={13} /> {connected ? 'TON ESPACE EST À JOUR' : 'UN ESPACE PENSÉ POUR TOI'}</span>
        <h2>La journée est<br /><em>à toi.</em></h2>
        <p>{upcomingLesson ? `Ton prochain cours est ${upcomingLesson.subject}, à ${formatTime(upcomingLesson.start)}.` : 'Retrouve ton planning, tes devoirs et tes notes sans changer d’application.'}</p>
        {!connected ? <button className="button button-white" onClick={onOpenConnection}>Connecter mon compte <ArrowRight size={16} /></button> : <button className="button button-white" onClick={() => navigate('timetable')}>Voir mon planning <ArrowRight size={16} /></button>}
      </div>
      <div className="welcome-art" aria-hidden="true">
        <span className="art-orbit art-orbit-one" /><span className="art-orbit art-orbit-two" />
        <div className="art-sun"><span>{new Date().getDate()}</span><small>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date()).replace('.', '').toUpperCase()}</small></div>
        <div className="art-note"><CalendarCheck2 size={16} /><span><strong>{todayLessons.length} cours</strong><small>au programme</small></span><i /></div>
        <div className="art-star art-star-one">✦</div><div className="art-star art-star-two">✦</div>
      </div>
      <div className="welcome-bottom-note"><span className="welcome-dot" /> Un peu mieux organisé·e, un jour à la fois.</div>
    </section>

    <div className="metrics-grid">
      <MetricCard icon={TrendingUp} label="Moyenne générale" value={data.overallAverage || '—'} suffix="/20" foot="Ce trimestre" tone="metric-blue" emphasis={data.overallAverage !== '—' && data.classAverage !== '—' && averageValue >= formatNumber(data.classAverage) ? `+${(averageValue - formatNumber(data.classAverage)).toFixed(1).replace('.', ',')} pts` : undefined} />
      <MetricCard icon={CalendarDays} label="Cours aujourd’hui" value={todayLessons.length} foot={todayLessons.length ? 'Tout est dans le planning' : 'Journée plutôt calme'} tone="metric-violet" />
      <MetricCard icon={BookOpen} label="Devoirs à venir" value={openHomework.length} foot={openHomework.length ? 'Pense à les planifier' : 'Tu es à jour'} tone="metric-amber" />
      <MetricCard icon={CalendarCheck2} label="À justifier" value={data.absences.filter((item) => !item.justified).length} foot="Absences en attente" tone="metric-mint" />
    </div>

    <div className="dashboard-grid">
      <section className="surface schedule-preview">
        <SectionHeader title="Aujourd’hui" eyebrow="TON PLANNING" action={<button className="text-link" onClick={() => navigate('timetable')}>Tout voir <ArrowRight size={14} /></button>} />
        {todayLessons.length ? <div className="lesson-list compact-lesson-list">
          {todayLessons.slice(0, 5).map((lesson) => <LessonRow key={lesson.id} lesson={lesson} compact />)}
          {todayLessons.length > 5 && <button className="show-more-link" onClick={() => navigate('timetable')}>+ {todayLessons.length - 5} autres cours</button>}
        </div> : <EmptyState icon={CloudSun} title="Pas de cours aujourd’hui" detail="Profite de cette journée un peu plus légère." />}
      </section>

      <section className="surface homework-preview">
        <SectionHeader title="À garder en tête" eyebrow="TES DEVOIRS" action={<button className="text-link" onClick={() => navigate('homework')}>Tout voir <ArrowRight size={14} /></button>} />
        {openHomework.slice(0, 3).map((item) => <HomeworkMini key={item.id} item={item} />)}
        {openHomework.length === 0 && <EmptyState icon={CheckCheck} title="Tout est fait !" detail="Tu peux souffler un peu." />}
        {nextTask && <div className="personal-reminder"><span><Sparkles size={14} /></span><div><small>TON RAPPEL PERSO</small><strong>{nextTask.title}</strong></div></div>}
        <div className="homework-progress"><div><span>Ta semaine</span><strong>{data.homework.filter((item) => item.done).length + tasks.filter((task) => task.done).length}/{data.homework.length + tasks.length} faits</strong></div><ProgressBar value={(data.homework.filter((item) => item.done).length + tasks.filter((task) => task.done).length) / Math.max(1, data.homework.length + tasks.length) * 100} color="#5b7cfa" /></div>
      </section>
    </div>

    <div className="dashboard-grid dashboard-grid-bottom">
      <section className="surface average-preview">
        <SectionHeader title="Ça progresse" eyebrow="TES MOYENNES" action={<button className="text-link" onClick={() => navigate('grades')}>Voir mes notes <ArrowRight size={14} /></button>} />
        <div className="average-list">
          {data.averages.slice(0, 4).map((average) => <AverageRow key={average.subject} average={average} />)}
        </div>
      </section>
      <section className="surface messages-preview">
        <SectionHeader title="Dans ta messagerie" eyebrow="À LIRE" action={<button className="text-link" onClick={() => navigate('messages')}>Tout voir <ArrowRight size={14} /></button>} />
        {(unreadMessages.length ? unreadMessages : data.messages).slice(0, 3).map((message) => <MessageMini key={message.id} message={message} onClick={() => navigate('messages')} />)}
        {!data.messages.length && <EmptyState icon={Mail} title="Ta boîte est tranquille" detail="Les nouveaux messages apparaîtront ici." />}
      </section>
    </div>

    <div className="home-extra-row"><button className="extra-tile" onClick={() => navigate('canteen')}><span className="extra-tile-icon extra-self"><Utensils size={18} /></span><span><small>À LA PAUSE</small><strong>Voir le menu du self</strong></span><ArrowRight size={16} /></button><button className="extra-tile" onClick={() => navigate('attendance')}><span className="extra-tile-icon extra-attendance"><CalendarCheck2 size={18} /></span><span><small>VIE SCOLAIRE</small><strong>Suivre mes absences</strong></span><ArrowRight size={16} /></button></div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Les notes et informations ci-dessus sont des exemples, pas des données Pronote.</p>}
  </>;
}

function SectionHeader({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return <div className="section-header"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div>{action}</div>;
}

function EmptyState({ icon: Icon, title, detail, action }: { icon: LucideIcon; title: string; detail: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={21} /></span><strong>{title}</strong><p>{detail}</p>{action}</div>;
}

function ProgressBar({ value, color = '#5b7cfa' }: { value: number; color?: string }) {
  return <div className="progress-track"><span style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} /></div>;
}

function LessonRow({ lesson, compact = false }: { lesson: LessonItem; compact?: boolean }) {
  return <div className={`lesson-row ${compact ? 'lesson-row-compact' : ''} ${lesson.canceled ? 'lesson-canceled' : ''}`} style={colorStyle(lesson.color)}>
    <div className="lesson-time"><strong>{formatTime(lesson.start)}</strong><span>{formatTime(lesson.end)}</span></div>
    <div className="lesson-timeline"><span className="lesson-dot" /><span className="lesson-line" /></div>
    <div className="lesson-detail"><div className="lesson-title-row"><strong>{lesson.subject}</strong>{lesson.test && <span className="lesson-chip">Évaluation</span>}{lesson.canceled && <span className="lesson-chip canceled-chip">Annulé</span>}</div><div className="lesson-meta"><span>{lesson.teacher}</span><span className="meta-divider">·</span><span><MapPin size={12} /> {lesson.room}</span></div></div>
    {lesson.memo && !lesson.canceled && !compact && <div className="lesson-memo">{lesson.memo}</div>}
  </div>;
}

function HomeworkMini({ item }: { item: HomeworkItem }) {
  return <div className="homework-mini" style={colorStyle(item.color)}><span className="homework-mini-bar" /><span className="homework-mini-copy"><strong>{item.title}</strong><small>{item.subject}</small></span><span className={`due-tag ${relativeDue(item.due) === 'En retard' ? 'due-overdue' : ''}`}>{relativeDue(item.due).replace('À rendre ', '')}</span></div>;
}

function AverageRow({ average }: { average: SubjectAverage }) {
  const score = Math.min(100, Math.max(0, formatNumber(average.average) * 5));
  return <div className="average-row" style={colorStyle(average.color)}><span className="average-color-dot" /><span className="average-subject">{average.subject}</span><div className="average-bar"><span style={{ width: `${score}%` }} /></div><strong className="average-score">{average.average}<small>/20</small></strong></div>;
}

function MessageMini({ message, onClick }: { message: MessageItem; onClick: () => void }) {
  return <button className="message-mini" onClick={onClick}><Avatar name={message.person} size="small" /><span className="message-mini-copy"><strong>{message.subject}</strong><small>{message.person}</small><em>{message.preview}</em></span><span className="message-mini-date">{formatShortDate(message.date)}{message.unread && <i />}</span></button>;
}

function TimetablePage({ data, connected, weekOffset, selectedDay, onSelectDay, onChangeWeek, onExport }: {
  data: DashboardData; connected: boolean; weekOffset: number; selectedDay: number; onSelectDay: (day: number) => void; onChangeWeek: (offset: number) => void; onExport: () => void;
}) {
  const monday = addWeeks(startOfWeek(new Date()), weekOffset);
  const weekDays = Array.from({ length: 5 }, (_, index) => addDays(monday, index));
  const activeDate = weekDays[selectedDay] ?? weekDays[0];
  const todaysLessons = data.lessons.filter((lesson) => localDateKey(lesson.start) === localDateKey(activeDate)).sort((a, b) => a.start.localeCompare(b.start));
  const activeHours = todaysLessons.filter((lesson) => !lesson.canceled).reduce((total, lesson) => total + (new Date(lesson.end).getTime() - new Date(lesson.start).getTime()) / 3_600_000, 0);
  const allWeekLessons = data.lessons.filter((lesson) => localDateKey(lesson.start) >= localDateKey(monday) && localDateKey(lesson.start) <= localDateKey(addDays(monday, 6)));
  const mondayLabel = formatShortDate(monday);
  const fridayLabel = formatShortDate(addDays(monday, 4));

  return <>
    <PageHeading eyebrow="TON ORGANISATION" title="Emploi du temps" subtitle="Tous tes cours, les salles et les changements au même endroit." action={<button className="button button-outline" onClick={onExport}><Download size={16} /> Exporter .ics</button>} />
    <section className="surface schedule-page-card">
      <div className="schedule-toolbar"><div className="week-switcher"><button className="plain-icon" aria-label="Semaine précédente" onClick={() => onChangeWeek(weekOffset - 1)}><ChevronLeft size={18} /></button><div><strong>{mondayLabel} – {fridayLabel}</strong><small>{formatMonth(monday)}</small></div><button className="plain-icon" aria-label="Semaine suivante" onClick={() => onChangeWeek(weekOffset + 1)}><ChevronRight size={18} /></button></div><button className="button button-small button-quiet" onClick={() => onChangeWeek(0)}>Cette semaine</button></div>
      <div className="week-day-tabs">{weekDays.map((day, index) => {
        const lessonsCount = data.lessons.filter((lesson) => localDateKey(lesson.start) === localDateKey(day)).length;
        const active = index === selectedDay;
        const isToday = localDateKey(day) === localDateKey(new Date());
        return <button key={day.toISOString()} className={`week-day-tab ${active ? 'active' : ''} ${isToday ? 'is-today' : ''}`} onClick={() => onSelectDay(index)}><span>{formatDayName(day, true).replace('.', '')}</span><strong>{day.getDate()}</strong><small>{lessonsCount ? `${lessonsCount} cours` : 'Libre'}</small></button>;
      })}</div>
      <div className="schedule-selected-date"><div><span className="selected-date-dot" />{formatLongDate(activeDate)}</div><span>{todaysLessons.filter((lesson) => !lesson.canceled).length} cours · {activeHours.toFixed(1).replace('.', ',')} h</span></div>
      {todaysLessons.length ? <div className="schedule-timeline">{todaysLessons.map((lesson) => <LessonRow key={lesson.id} lesson={lesson} />)}</div> : <EmptyState icon={CloudSun} title="Aucun cours prévu" detail="Tu n’as rien à afficher pour cette journée." />}
      {connected && !data.lessons.length && <div className="integration-note"><ShieldCheck size={15} /> Si ton planning reste vide, vérifie que l’accès Emploi du temps est activé dans Pronote.</div>}
    </section>
    <div className="schedule-footer-grid"><div className="surface schedule-tip"><span className="tip-icon"><Sparkles size={17} /></span><div><strong>Astuce planning</strong><p>Ajoute NOVA à ton calendrier pour retrouver tes cours partout.</p></div><button className="text-link" onClick={onExport}>Exporter <ArrowRight size={14} /></button></div><div className="surface schedule-week-summary"><div><span className="eyebrow">CETTE SEMAINE</span><strong>{allWeekLessons.filter((lesson) => !lesson.canceled).length} <small>cours</small></strong><span>{connected ? 'Synchronisé avec Pronote' : 'Exemple de planning'}</span></div><CalendarDays size={24} /></div></div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Planning fictif pour la démonstration.</p>}
  </>;
}

function HomeworkPage({ data, connected, tasks, filter, setFilter, onToggleHomework, onToggleTask, onAddTask }: {
  data: DashboardData; connected: boolean; tasks: PersonalTask[]; filter: 'all' | 'open' | 'done'; setFilter: (value: 'all' | 'open' | 'done') => void; onToggleHomework: (item: HomeworkItem) => void; onToggleTask: (id: string) => void; onAddTask: () => void;
}) {
  const combined = [
    ...data.homework.map((item) => ({ ...item, personal: false as const })),
    ...tasks.map((task) => ({
      id: task.id, subject: task.subject, title: task.title, due: task.due, done: task.done,
      priority: 'normale' as const, minutes: undefined, color: '#62b99f', personal: true as const,
    })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  const visible = combined.filter((item) => filter === 'all' || (filter === 'open' ? !item.done : item.done));
  const completed = combined.filter((item) => item.done).length;
  const progress = combined.length ? completed / combined.length * 100 : 0;

  return <>
    <PageHeading eyebrow="TON ORGANISATION" title="Travail à faire" subtitle="Tes devoirs Pronote et tes propres rappels réunis." action={<button className="button button-primary" onClick={onAddTask}><Plus size={17} /> Ajouter un rappel</button>} />
    <div className="homework-overview-row"><div className="homework-overview-card"><span className="overview-icon blue"><ListChecks size={18} /></span><div><small>À FAIRE</small><strong>{combined.length - completed}</strong><span>devoirs & rappels</span></div></div><div className="homework-overview-card"><span className="overview-icon green"><CheckCheck size={18} /></span><div><small>TERMINÉS</small><strong>{completed}</strong><span>tu avances bien</span></div></div><div className="homework-progress-card"><div><span className="eyebrow">TON AVANCEMENT</span><strong>{Math.round(progress)}<small>%</small></strong></div><ProgressBar value={progress} color="#5b7cfa" /><p>Chaque petite étape compte.</p></div></div>
    <div className="homework-list-toolbar"><div className="filter-tabs"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Tout <span>{combined.length}</span></button><button className={filter === 'open' ? 'active' : ''} onClick={() => setFilter('open')}>À faire <span>{combined.length - completed}</span></button><button className={filter === 'done' ? 'active' : ''} onClick={() => setFilter('done')}>Terminés <span>{completed}</span></button></div><span className="homework-list-caption">Triés par date d’échéance</span></div>
    <section className="homework-card-list">
      {visible.map((item) => {
        const overdue = !item.done && relativeDue(item.due) === 'En retard';
        return <article className={`homework-card ${item.done ? 'is-done' : ''} ${overdue ? 'is-overdue' : ''}`} key={item.id} style={colorStyle(item.color)}>
          <button className={`task-check ${item.done ? 'checked' : ''}`} aria-label={item.done ? 'Marquer comme à faire' : 'Marquer comme terminé'} onClick={() => item.personal ? onToggleTask(item.id) : onToggleHomework(item)}>{item.done ? <Check size={16} /> : <Circle size={21} />}</button>
          <div className="homework-card-main"><div className="homework-card-top"><span className="subject-chip"><i />{item.subject}{item.personal && <em>Perso</em>}</span><span className={`priority-tag priority-${item.priority}`}>{item.priority === 'haute' ? 'À prioriser' : item.personal ? 'Rappel perso' : 'Devoir'}</span></div><h3>{item.title}</h3><div className="homework-card-meta"><span className={overdue ? 'text-danger' : ''}><Clock3 size={14} /> {relativeDue(item.due)}</span><span><AlarmClock size={14} /> {item.minutes ? `${item.minutes} min` : 'À ton rythme'}</span><span>{formatLongDate(item.due)}</span></div></div>
          <span className="homework-card-arrow" aria-hidden="true"><ArrowRight size={17} /></span>
        </article>;
      })}
      {!visible.length && <div className="surface"><EmptyState icon={filter === 'done' ? CheckCheck : Sparkles} title={filter === 'done' ? 'Rien de terminé pour l’instant' : 'Ta liste est toute légère'} detail={filter === 'done' ? 'Les tâches terminées apparaîtront ici.' : 'Ajoute un rappel perso ou profite de ton temps libre.'} action={filter !== 'done' ? <button className="button button-small button-outline" onClick={onAddTask}><Plus size={14} /> Ajouter un rappel</button> : undefined} /></div>}
    </section>
    <div className="homework-note"><Sparkles size={16} /><span><strong>Petit conseil :</strong> commence par le devoir qui te semble le plus simple. Cocher une première case aide souvent à se lancer.</span></div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Les devoirs sont des exemples. Les rappels que tu ajoutes restent enregistrés uniquement dans ce navigateur.</p>}
  </>;
}

function GradesPage({ data, connected, goal, onEditGoal }: { data: DashboardData; connected: boolean; goal: number; onEditGoal: () => void }) {
  const overall = formatNumber(data.overallAverage);
  const classAverage = formatNumber(data.classAverage);
  const best = [...data.averages].sort((a, b) => formatNumber(b.average) - formatNumber(a.average))[0];
  const recentGrades = [...data.grades].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const goalProgress = Math.min(100, Math.max(0, overall / Math.max(goal, 1) * 100));

  return <>
    <PageHeading eyebrow="TA PROGRESSION" title="Notes & moyennes" subtitle="Ta progression, matière par matière." action={<button className="button button-outline" onClick={onEditGoal}><Target size={16} /> Mon objectif</button>} />
    <div className="grades-summary-grid">
      <section className="grade-hero-card"><div className="grade-hero-top"><div><span className="welcome-kicker"><GraduationCap size={14} /> {data.periodName.toLocaleUpperCase('fr-FR')}</span><h2>Tu avances<br /><em>à ton rythme.</em></h2></div><span className="grade-orb"><strong>{data.overallAverage || '—'}</strong><small>/20</small></span></div><div className="grade-hero-bottom"><div><small>MOYENNE DE CLASSE</small><strong>{data.classAverage || '—'}<span>/20</span></strong></div>{data.classAverage !== '—' && <div className="grade-difference"><TrendingUp size={15} /> {overall >= classAverage ? '+' : ''}{(overall - classAverage).toFixed(1).replace('.', ',')} pts <small>vs. classe</small></div>}<div className="grade-goal-mini"><div><span>Objectif {goal}/20</span><strong>{Math.round(goalProgress)}%</strong></div><ProgressBar value={goalProgress} color="#c9f27a" /></div></div></section>
      <section className="surface grade-insight"><span className="insight-icon"><Sparkles size={18} /></span><div className="eyebrow">TON PETIT POINT FORT</div><h3>{best?.subject ?? 'Une belle progression'}</h3><p>{best ? `Avec ${best.average}/20, c’est ta moyenne la plus haute pour le moment. Continue comme ça !` : 'Tes résultats apparaîtront ici dès que Pronote sera connecté.'}</p><div className="insight-bottom"><span>Chaque matière a son rythme.</span><Star size={16} /></div></section>
    </div>
    <div className="grades-grid">
      <section className="surface subjects-card"><SectionHeader title="Par matière" eyebrow="TES MOYENNES" /><div className="subjects-list">{data.averages.map((average) => <SubjectGradeRow key={average.subject} average={average} />)}{!data.averages.length && <EmptyState icon={GraduationCap} title="Pas encore de moyennes" detail="Elles s’afficheront ici quand Pronote les partagera." />}</div></section>
      <section className="surface recent-grades-card"><SectionHeader title="Dernières notes" eyebrow="RÉSULTATS RÉCENTS" /><div className="recent-grades-list">{recentGrades.map((item) => <div className="recent-grade-row" key={item.id} style={colorStyle(item.color)}><span className="grade-subject-marker" /><div><strong>{item.subject}</strong><small>{item.comment || 'Évaluation'} · {formatShortDate(item.date)}</small></div><span className={`grade-mark ${formatNumber(item.grade) < 10 ? 'grade-low' : ''}`}>{item.grade}<small>/{item.outOf}</small></span></div>)}{!recentGrades.length && <EmptyState icon={FileText} title="Aucune note récente" detail="Tes prochaines évaluations apparaîtront ici." />}</div><div className="recent-grades-footer"><span><ShieldCheck size={14} /> Tes résultats restent privés.</span><span>{data.periodName}</span></div></section>
    </div>
    <div className="grade-footnote"><Activity size={15} /><span>Les moyennes sont fournies par Pronote et peuvent dépendre des coefficients définis par ton établissement.</span></div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Résultats entièrement fictifs pour la démonstration.</p>}
  </>;
}

function SubjectGradeRow({ average }: { average: SubjectAverage }) {
  const progress = Math.min(100, Math.max(0, formatNumber(average.average) * 5));
  const points = average.trend.length > 1
    ? average.trend.map((value, index) => `${(index / (average.trend.length - 1)) * 58},${22 - Math.min(20, Math.max(0, value))}`).join(' ')
    : '';
  return <div className="subject-grade-row" style={colorStyle(average.color)}><span className="subject-color-mark" /><div className="subject-grade-name"><strong>{average.subject}</strong><small>Classe : {average.classAverage}/20</small></div><div className="subject-sparkline">{points ? <svg viewBox="0 0 58 24" role="img" aria-label="Tendance de la moyenne"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : <span className="sparkline-empty" aria-hidden="true" />}</div><div className="subject-progress"><ProgressBar value={progress} color={average.color} /></div><strong className="subject-grade-average">{average.average}<small>/20</small></strong></div>;
}

function MessagesPage({ data, connected, activeMessage, onSelectMessage, onReply, onCompose }: {
  data: DashboardData; connected: boolean; activeMessage: MessageItem | null; onSelectMessage: (message: MessageItem) => void; onReply: (id: string, content: string) => Promise<void>; onCompose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [mobileShowingThread, setMobileShowingThread] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => { setDraft(''); }, [activeMessage?.id]);
  const messages = data.messages.filter((message) => filter === 'all' || message.unread);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeMessage || !draft.trim()) return;
    setSending(true);
    try { await onReply(activeMessage.id, draft); setDraft(''); }
    finally { setSending(false); }
  };

  return <>
    <PageHeading eyebrow="VIE SCOLAIRE" title="Messages" subtitle="Reste en contact avec ton établissement." action={<button className="button button-primary" onClick={onCompose}><Plus size={17} /> Nouveau message</button>} />
    <div className="message-toolbar"><div className="filter-tabs message-filters"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Tous les messages <span>{data.messages.length}</span></button><button className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>Non lus <span>{data.messages.filter((message) => message.unread).length}</span></button></div><span className="message-security"><ShieldCheck size={14} /> Messagerie privée</span></div>
    <section className={`surface messages-workspace ${mobileShowingThread ? 'mobile-show-thread' : ''}`}>
      <aside className="conversation-list">
        <div className="conversation-list-head"><div><strong>Boîte de réception</strong><small>{messages.length} conversation{messages.length > 1 ? 's' : ''}</small></div><button className="plain-icon" aria-label="Nouveau message" onClick={onCompose}><Plus size={18} /></button></div>
        <div className="conversation-items">{messages.map((message) => <button key={message.id} className={`conversation-item ${activeMessage?.id === message.id ? 'active' : ''} ${message.unread ? 'unread' : ''}`} onClick={() => { onSelectMessage(message); setMobileShowingThread(true); }}><Avatar name={message.person} size="normal" /><div className="conversation-copy"><div className="conversation-copy-top"><strong>{message.person.split(' · ')[0]}</strong><small>{formatShortDate(message.date)}</small></div><b>{message.subject}</b><span>{message.preview}</span></div>{message.unread && <i className="conversation-unread-dot" />}</button>)}{!messages.length && <EmptyState icon={Mail} title={filter === 'unread' ? 'Aucun message non lu' : 'Ta boîte est vide'} detail="Les nouvelles conversations apparaîtront ici." />}</div>
      </aside>
      <div className="conversation-thread">
        {activeMessage ? <>
          <div className="thread-header"><button className="thread-back plain-icon" aria-label="Retour aux conversations" onClick={() => setMobileShowingThread(false)}><ChevronLeft size={18} /></button><div><span className="eyebrow">CONVERSATION</span><h2>{activeMessage.subject}</h2><span className="thread-participant"><Avatar name={activeMessage.person} size="small" />{activeMessage.person}</span></div><button className="plain-icon" aria-label="Nouveau message" onClick={onCompose}><Plus size={18} /></button></div>
          <div className="thread-body">{(activeMessage.messages ?? []).map((message, index) => <div className={`thread-message ${message.own ? 'own' : ''}`} key={message.id || index}><div className="thread-author"><Avatar name={message.own ? data.profile.name : message.author} size="small" /><strong>{message.own ? 'Toi' : message.author}</strong><span>{fullDateTime(message.created)}</span></div><div className="thread-bubble">{message.content}</div></div>)}{!activeMessage.messages?.length && <div className="thread-bubble">{activeMessage.preview}</div>}</div>
          <form className="reply-box" onSubmit={send}><textarea aria-label="Écrire une réponse" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Écrire une réponse…" rows={3} maxLength={3000} /><div className="reply-box-bottom"><span>{connected ? 'Envoyé via Pronote' : 'Mode découverte · réponse simulée'}</span><button className="button button-primary button-small" type="submit" disabled={!draft.trim() || sending}>{sending ? 'Envoi…' : 'Répondre'} <Send size={14} /></button></div></form>
        </> : <EmptyState icon={MessageCircle} title="Choisis une conversation" detail="Tes échanges apparaîtront ici." action={<button className="button button-small button-outline" onClick={onCompose}><Plus size={14} /> Nouveau message</button>} />}
      </div>
    </section>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Messagerie de démonstration : aucun message n’est envoyé à ton établissement.</p>}
  </>;
}

function AttendancePage({ data, connected, onMessage }: { data: DashboardData; connected: boolean; onMessage: () => void }) {
  const pending = data.absences.filter((absence) => !absence.justified).length;
  const justified = data.absences.filter((absence) => absence.justified).length;
  const currentMonth = data.absences.filter((absence) => {
    const date = new Date(absence.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;
  return <>
    <PageHeading eyebrow="VIE SCOLAIRE" title="Absences" subtitle="Un suivi clair de ta présence en cours." action={<button className="button button-outline" onClick={onMessage}><MessageCircle size={16} /> Contacter la vie scolaire</button>} />
    <div className="attendance-summary-grid"><MetricCard icon={CalendarCheck2} label="Événements recensés" value={data.absences.length} foot="sur la période affichée" tone="metric-blue" /><MetricCard icon={CheckCircle2} label="Justifiées" value={justified} foot="Tout est en ordre" tone="metric-mint" /><MetricCard icon={Clock3} label="À régulariser" value={pending} foot={pending ? 'À vérifier avec la vie scolaire' : 'Aucune action nécessaire'} tone="metric-amber" /><MetricCard icon={CalendarDays} label="Ce mois-ci" value={currentMonth} foot="absence(s) et retard(s)" tone="metric-violet" /></div>
    <section className="surface attendance-card"><SectionHeader eyebrow="HISTORIQUE" title="Mes absences" action={<span className="attendance-period">{data.periodName}</span>} />
      {data.absences.length ? <div className="absence-table-wrap"><table className="absence-table"><thead><tr><th>Date</th><th>Durée</th><th>Motif</th><th>Statut</th></tr></thead><tbody>{[...data.absences].sort((a, b) => b.date.localeCompare(a.date)).map((absence) => <AbsenceRow key={absence.id} absence={absence} />)}</tbody></table></div> : <EmptyState icon={CalendarCheck2} title="Aucune absence à afficher" detail="Si ton établissement partage ces informations, elles apparaîtront ici." />}
    </section>
    <div className="attendance-info"><div className="attendance-info-icon"><ShieldCheck size={18} /></div><div><strong>Une information à corriger ?</strong><p>Pour justifier une absence ou poser une question, contacte directement la vie scolaire de ton établissement.</p></div><button className="button button-quiet button-small" onClick={onMessage}>Écrire un message <ArrowRight size={14} /></button></div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Historique d’exemple, entièrement fictif.</p>}
  </>;
}

function AbsenceRow({ absence }: { absence: AbsenceItem }) {
  return <tr><td><strong>{formatLongDate(absence.date)}</strong><small>{formatTime(absence.date)}</small></td><td>{absence.duration}</td><td>{absence.reason}</td><td><span className={`absence-status ${absence.justified ? 'justified' : 'pending'}`}><i />{absence.justified ? 'Justifiée' : 'À régulariser'}</span></td></tr>;
}

function CanteenPage({ data, connected }: { data: DashboardData; connected: boolean }) {
  const menus = data.menus.length ? data.menus : [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = menus[Math.min(selectedIndex, Math.max(0, menus.length - 1))];
  const days = menus.slice(0, 5);
  const categories = selected?.meals ?? [];
  const tags = connected ? [] : ['Données fictives', 'Mode découverte'];
  return <>
    <PageHeading eyebrow="PAUSE DÉJEUNER" title="Menu du self" subtitle="Jette un œil à ce qu’il y a au menu cette semaine." action={<div className="self-open-badge"><span /> Menu de la semaine</div>} />
    <div className="canteen-layout">
      <section className="surface canteen-main-card"><div className="canteen-card-top"><div><span className="eyebrow">{selected ? formatLongDate(selected.date).toLocaleUpperCase('fr-FR') : 'MENU DE LA SEMAINE'}</span><h2>{selected?.title || 'Les menus ne sont pas disponibles'}</h2></div><span className="canteen-plate"><Utensils size={23} /></span></div>
        {selected && categories.length ? <div className="menu-categories">{categories.map((meal, index) => <div className="menu-category" key={`${meal.category}-${index}`}><span className="menu-category-icon">{index === categories.length - 1 ? <Star size={15} /> : index === 0 ? <LeafIcon /> : <Coffee size={15} />}</span><div><small>{meal.category}</small><strong>{meal.items.join(' · ')}</strong></div></div>)}</div> : <EmptyState icon={Utensils} title="Pas de menu publié" detail="Ton établissement ne partage pas encore son menu sur Pronote." />}
        <div className="canteen-tags">{tags.map((tag) => <span key={tag}><Check size={13} />{tag}</span>)}</div>
        <div className="canteen-card-footer"><span><ShieldCheck size={14} /> Menu indicatif, susceptible d’évoluer.</span><span>{connected ? 'Source : Pronote' : 'Exemple de menu'}</span></div>
      </section>
      <aside className="canteen-side">
        <section className="surface week-menu-card"><SectionHeader title="Cette semaine" eyebrow="CHOISIR UN JOUR" />{days.length ? <div className="canteen-days">{days.map((menu, index) => <button key={`${menu.date}-${index}`} className={`canteen-day ${selectedIndex === index ? 'active' : ''}`} onClick={() => setSelectedIndex(index)}><span>{formatDayName(menu.date, true).replace('.', '')}</span><strong>{new Date(menu.date).getDate()}</strong><small>{menu.meals.length ? `${menu.meals.length} services` : 'À venir'}</small><ChevronRight size={15} /></button>)}</div> : <div className="canteen-empty-side">Les menus apparaîtront ici s’ils sont disponibles dans Pronote.</div>}</section>
        <section className="canteen-note-card"><span><Sparkles size={17} /></span><div><strong>Le savais-tu ?</strong><p>Les menus sont synchronisés avec les informations partagées par ton établissement.</p></div></section>
      </aside>
    </div>
    {!connected && <p className="demo-disclaimer"><ShieldCheck size={14} /> Exemple de menu uniquement. Les menus peuvent varier selon les établissements.</p>}
  </>;
}

function LeafIcon() { return <span className="leaf-glyph">✦</span>; }

function SettingsPage({ data, connected, darkMode, onToggleDark, notificationsEnabled, onEnableNotifications, onOpenConnection, onLogout, onInstall, hasInstallPrompt }: {
  data: DashboardData; connected: boolean; darkMode: boolean; onToggleDark: () => void; notificationsEnabled: boolean; onEnableNotifications: () => void; onOpenConnection: () => void; onLogout: () => void; onInstall: () => void; hasInstallPrompt: boolean;
}) {
  return <>
    <PageHeading eyebrow="TON ESPACE" title="Réglages" subtitle="Personnalise NOVA comme tu en as envie." />
    <div className="settings-grid">
      <div className="settings-main-column">
        <section className="surface settings-card"><SectionHeader title="Mon compte" eyebrow="CONNEXION" />
          <div className="account-setting-row"><Avatar name={data.profile.name} size="large" /><div className="account-setting-copy"><strong>{data.profile.name}</strong><span>{data.profile.className} · {data.profile.establishment}</span><small className={connected ? 'setting-connected' : 'setting-demo'}><i />{connected ? 'Connecté à Pronote' : 'Mode découverte'}</small></div>{connected ? <button className="button button-outline button-small" onClick={onLogout}><LogOut size={14} /> Déconnecter</button> : <button className="button button-primary button-small" onClick={onOpenConnection}><LogIn size={14} /> Connecter</button>}</div>
          <div className="settings-divider" />
          <div className="privacy-box"><ShieldCheck size={17} /><div><strong>Confidentialité d’abord</strong><p>Les identifiants ne sont jamais enregistrés dans le navigateur. La session Pronote est conservée en mémoire côté serveur jusqu’à la déconnexion ou son expiration.</p></div></div>
        </section>
        <section className="surface settings-card"><SectionHeader title="Préférences" eyebrow="TON CONFORT" />
          <SettingRow icon={darkMode ? Moon : Sun} title="Apparence" detail={darkMode ? 'Mode sombre activé' : 'Mode clair activé'} trailing={<Toggle checked={darkMode} onClick={onToggleDark} ariaLabel="Activer le mode sombre" />} />
          <SettingRow icon={Bell} title="Notifications navigateur" detail={notificationsEnabled ? 'Autorisé dans ce navigateur' : 'Autorise les alertes ponctuelles de NOVA.'} trailing={<button className="button button-outline button-small" onClick={onEnableNotifications}>{notificationsEnabled ? 'Tester' : 'Autoriser'} <ArrowRight size={13} /></button>} />
          <SettingRow icon={Download} title="Installer NOVA" detail="Ajoute l’application à ton écran d’accueil." trailing={<button className="text-link" onClick={onInstall}>{hasInstallPrompt ? 'Installer' : 'Comment faire'} <ArrowRight size={14} /></button>} />
        </section>
        <section className="surface settings-card"><SectionHeader title="Données & informations" eyebrow="À SAVOIR" />
          <div className="settings-info-row"><span className="settings-info-icon"><BookOpen size={17} /></span><div><strong>Connecteur non officiel</strong><p>NOVA utilise une bibliothèque communautaire pour lire et envoyer des données via les services de Pronote. NOVA n’est ni éditée ni approuvée par Index Éducation.</p></div></div>
          <div className="settings-info-row"><span className="settings-info-icon"><ShieldCheck size={17} /></span><div><strong>Pas de stockage permanent</strong><p>Les identifiants ne sont pas écrits dans une base de données. Les tâches personnelles et l’objectif de moyenne sont enregistrés localement dans ce navigateur.</p></div></div>
        </section>
      </div>
      <aside className="settings-side-column">
        <section className="settings-help-card"><span className="settings-help-icon"><LifeBuoy size={20} /></span><div className="eyebrow">BESOIN D’AIDE ?</div><h3>Un souci de connexion ?</h3><p>Vérifie que tu utilises l’adresse officielle de ton établissement et le bon accès ENT.</p><button className="button button-white button-small" onClick={onOpenConnection}>Reconfigurer Pronote <ArrowRight size={14} /></button></section>
        <section className="surface platform-card"><div className="eyebrow">UNE APP, PARTOUT</div><h3>À portée de main.</h3><p>NOVA s’adapte à ton navigateur, à ton téléphone et à ton ordinateur.</p><div className="platform-list"><span><span className="platform-device">W</span> Web & PWA <CheckCircle2 size={15} /></span><span><span className="platform-device">i</span> iOS <span className="platform-status">Prêt à empaqueter</span></span><span><span className="platform-device">A</span> Android <span className="platform-status">Prêt à empaqueter</span></span></div><small>Les versions natives nécessitent une compilation avec Xcode / Android Studio.</small></section>
      </aside>
    </div>
  </>;
}

function SettingRow({ icon: Icon, title, detail, trailing }: { icon: LucideIcon; title: string; detail: string; trailing: ReactNode }) {
  return <div className="setting-row"><span className="setting-icon"><Icon size={17} /></span><div className="setting-copy"><strong>{title}</strong><small>{detail}</small></div><div className="setting-trailing">{trailing}</div></div>;
}

function Toggle({ checked, onClick, ariaLabel }: { checked: boolean; onClick: () => void; ariaLabel: string }) {
  return <button className={`toggle ${checked ? 'checked' : ''}`} aria-label={ariaLabel} aria-pressed={checked} onClick={onClick}><span /></button>;
}

function ConnectionModal({ onClose, onConnect }: { onClose: () => void; onConnect: (payload: LoginPayload) => Promise<void> }) {
  const [form, setForm] = useState<LoginPayload>({ url: '', username: '', password: '', accountType: 'student', provider: 'direct', accountPin: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const hostname = window.location.hostname.toLowerCase();
  const previewOnly = hostname.endsWith('.e2b.app')
    || (hostname.endsWith('.github.io') && !import.meta.env.VITE_API_BASE_URL);
  const change = (key: keyof LoginPayload, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (previewOnly) {
      setError('La connexion PRONOTE n’est pas configurée sur cet hébergement de démonstration. N’entre pas ton mot de passe ici.');
      return;
    }
    setError('');
    setSubmitting(true);
    try { await onConnect(form); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Connexion impossible. Vérifie tes informations et réessaie.'); }
    finally { setSubmitting(false); }
  };
  return <ModalFrame onClose={onClose} className="connection-modal">
    <div className="connection-visual"><BrandMark /><span className="connection-glow" /><div className="connection-visual-copy"><span className="welcome-kicker"><Sparkles size={13} /> UN SEUL ESPACE, TOUTE TA VIE SCOLAIRE</span><h2>Retrouve tes<br />repères.</h2><p>Planning, notes, devoirs et messages réunis dans NOVA.</p><div className="connection-feature"><CheckCircle2 size={16} /><span>Connexion sécurisée à ton établissement</span></div><div className="connection-feature"><CheckCircle2 size={16} /><span>Pas de mot de passe enregistré dans le navigateur</span></div></div><span className="connection-visual-caption">NOVA · VIE SCOLAIRE</span></div>
    <div className="connection-form-side"><button className="modal-close" aria-label="Fermer" onClick={onClose}><X size={19} /></button><div className="connection-form-head"><div className="eyebrow">BIENVENUE SUR NOVA</div><h2>Connecter Pronote</h2><p>Utilise les informations de connexion fournies par ton établissement.</p></div>
      {previewOnly && <div className="preview-auth-warning"><ShieldCheck size={17} /><span><strong>Connexion PRONOTE non configurée</strong> Cet hébergement statique ne contient pas l’API NOVA. N’entre pas ton mot de passe ; configure d’abord une API HTTPS de confiance.</span></div>}
      <form className="connect-form" onSubmit={submit}>
        <div className="account-type-tabs"><button type="button" className={form.accountType === 'student' ? 'active' : ''} onClick={() => change('accountType', 'student')}><GraduationCap size={16} /> Élève</button><button type="button" className={form.accountType === 'parent' ? 'active' : ''} onClick={() => change('accountType', 'parent')}><Users size={16} /> Parent</button></div>
        <label className="field-label">Adresse de ton espace Pronote<input value={form.url} onChange={(event) => change('url', event.target.value)} placeholder="https://…/pronote/eleve.html" autoComplete="url" inputMode="url" required /></label>
        <label className="field-label">Espace de connexion<select value={form.provider} onChange={(event) => change('provider', event.target.value)}>{ENT_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select><small>Choisis ton ENT si ton établissement te redirige vers un portail régional.</small></label>
        <label className="field-label">Identifiant<input value={form.username} onChange={(event) => change('username', event.target.value)} placeholder="Ton identifiant Pronote ou ENT" autoComplete="username" required /></label>
        <label className="field-label">Mot de passe<span className="password-input"><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => change('password', event.target.value)} placeholder="Ton mot de passe" autoComplete="current-password" required /><button type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
        <details className="optional-pin"><summary>Code PIN de l’application (si demandé)</summary><label className="field-label">Code PIN<input value={form.accountPin ?? ''} onChange={(event) => change('accountPin', event.target.value)} placeholder="Optionnel" autoComplete="one-time-code" /></label></details>
        {error && <div className="form-error"><CircleHelp size={16} /><span>{error}</span></div>}
        <div className="credential-note"><ShieldCheck size={16} /><span>{previewOnly ? 'Aucun identifiant ne sera envoyé depuis cette démo. GitHub Pages ne fait qu’héberger le site ; une API NOVA HTTPS de confiance est requise pour connecter PRONOTE.' : 'Les identifiants sont transmis au serveur NOVA pour ouvrir la session Pronote. Ils ne sont pas enregistrés durablement. Connecte-toi uniquement depuis une version de confiance.'}</span></div>
        <button className="button button-primary button-full" type="submit" disabled={submitting || previewOnly}>{previewOnly ? <>API requise pour se connecter <ArrowRight size={16} /></> : submitting ? <><span className="button-spinner" /> Connexion en cours…</> : <>Se connecter <ArrowRight size={16} /></>}</button>
        <div className="connection-disclaimer">Connecteur non officiel · NOVA n’est pas affiliée à Index Éducation.</div>
      </form>
    </div>
  </ModalFrame>;
}

function ModalFrame({ children, onClose, className = '' }: { children: ReactNode; onClose: () => void; className?: string }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className={`modal-frame ${className}`} role="dialog" aria-modal="true">{children}</div></div>;
}

function ComposeModal({ recipients, onClose, onSend }: { recipients: RecipientItem[]; onClose: () => void; onSend: (subject: string, content: string, recipient: RecipientItem) => Promise<void> }) {
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [recipientId, setRecipientId] = useState(recipients[0]?.id ?? '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const recipient = recipients.find((item) => item.id === recipientId);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!recipient) { setError('Aucun destinataire disponible.'); return; }
    setSending(true); setError('');
    try { await onSend(subject, content, recipient); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Le message n’a pas pu être envoyé.'); }
    finally { setSending(false); }
  };
  return <ModalFrame onClose={onClose} className="compose-modal"><div className="modal-heading"><span className="compose-icon"><MessageSquare size={19} /></span><button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button><div className="eyebrow">MESSAGERIE</div><h2>Nouveau message</h2><p>Écris à un membre de ton établissement.</p></div><form className="compose-form" onSubmit={submit}><label className="field-label">Destinataire<select value={recipientId} onChange={(event) => setRecipientId(event.target.value)} required>{recipients.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label className="field-label">Objet<input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Le sujet de ton message" maxLength={180} required /></label><label className="field-label">Message<textarea value={content} onChange={(event) => setContent(event.target.value)} rows={5} placeholder="Bonjour…" maxLength={3000} required /></label>{error && <div className="form-error"><CircleHelp size={16} />{error}</div>}<div className="compose-footer"><span><ShieldCheck size={14} />{recipients.length ? `${recipients.length} destinataire${recipients.length > 1 ? 's' : ''} disponible${recipients.length > 1 ? 's' : ''}` : 'Aucun destinataire'}</span><button className="button button-primary" type="submit" disabled={sending || !recipients.length}>{sending ? 'Envoi…' : 'Envoyer'} <Send size={15} /></button></div></form></ModalFrame>;
}

function TaskModal({ onClose, onSave }: { onClose: () => void; onSave: (task: Omit<PersonalTask, 'id' | 'done'>) => void }) {
  const today = new Date();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Personnel');
  const [dueDate, setDueDate] = useState(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const due = new Date(`${dueDate}T18:00:00`).toISOString();
    onSave({ title: title.trim(), subject: subject.trim() || 'Personnel', due });
  };
  return <ModalFrame onClose={onClose} className="small-modal"><div className="modal-heading"><span className="compose-icon task-modal-icon"><ListChecks size={19} /></span><button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button><div className="eyebrow">ORGANISATION PERSO</div><h2>Ajouter un rappel</h2><p>Ce rappel est enregistré uniquement sur cet appareil.</p></div><form className="compose-form" onSubmit={submit}><label className="field-label">À faire<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. Réviser les verbes irréguliers" maxLength={160} required /></label><label className="field-label">Matière / catégorie<input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Personnel" maxLength={50} /></label><label className="field-label">Date prévue<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required /></label><div className="compose-footer"><span><ShieldCheck size={14} /> Stockage local uniquement</span><button className="button button-primary" type="submit"><Plus size={15} /> Ajouter</button></div></form></ModalFrame>;
}

function GoalModal({ currentGoal, onClose, onSave }: { currentGoal: number; onClose: () => void; onSave: (goal: number) => void }) {
  const [value, setValue] = useState(String(currentGoal));
  const submit = (event: FormEvent) => { event.preventDefault(); onSave(Math.min(20, Math.max(1, Number(value.replace(',', '.')) || currentGoal))); };
  return <ModalFrame onClose={onClose} className="small-modal"><div className="modal-heading"><span className="compose-icon goal-modal-icon"><Target size={19} /></span><button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button><div className="eyebrow">UN CAP QUI TE RESSEMBLE</div><h2>Définir mon objectif</h2><p>Choisis une moyenne que tu aimerais atteindre.</p></div><form className="compose-form" onSubmit={submit}><label className="field-label">Objectif de moyenne<input type="number" min="1" max="20" step="0.1" value={value} onChange={(event) => setValue(event.target.value)} autoFocus required /><small>Sur 20 · Cet objectif est enregistré uniquement sur cet appareil.</small></label><div className="goal-presets">{[12, 14, 16, 18].map((preset) => <button type="button" className={Number.parseFloat(value.replace(',', '.')) === preset ? 'active' : ''} key={preset} onClick={() => setValue(String(preset))}>{preset}/20</button>)}</div><div className="compose-footer"><span><Sparkles size={14} /> Un objectif à ton rythme</span><button className="button button-primary" type="submit">Enregistrer <Check size={15} /></button></div></form></ModalFrame>;
}

function ChildPickerModal({ options, selectedId, onSelect, onClose }: { options: NonNullable<SessionInfo['children']>; selectedId: string; onSelect: (id: string) => void; onClose: () => void }) {
  return <ModalFrame onClose={onClose} className="small-modal child-picker-modal"><div className="modal-heading"><span className="compose-icon child-modal-icon"><Users size={19} /></span><button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button><div className="eyebrow">COMPTE PARENT</div><h2>Choisir un profil</h2><p>Sélectionne l’élève dont tu veux consulter les informations.</p></div><div className="child-picker-list">{options.map((child) => <button key={child.id} className={child.id === selectedId ? 'selected' : ''} onClick={() => onSelect(child.id)}><Avatar name={child.name} /><span><strong>{child.name}</strong><small>{child.className}</small></span>{child.id === selectedId ? <CheckCircle2 size={18} /> : <ArrowRight size={17} />}</button>)}</div></ModalFrame>;
}

function FocusModal({ onClose }: { onClose: () => void }) {
  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setRemaining((current) => {
      if (current <= 1) { window.clearInterval(id); setRunning(false); setFinished(true); return 0; }
      return current - 1;
    }), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const changeDuration = (minutes: number) => { setDuration(minutes * 60); setRemaining(minutes * 60); setFinished(false); setRunning(false); };
  const progress = 1 - remaining / duration;
  return <ModalFrame onClose={onClose} className="focus-modal"><button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button><span className="focus-moon"><Sparkles size={18} /></span><div className="eyebrow">UNE PETITE PAUSE CONCENTRÉE</div><h2>{finished ? 'Bien joué !' : 'Mode focus'}</h2><p>{finished ? 'Tu viens de faire un pas de plus. Prends une petite pause.' : 'Mets le reste de côté et avance à ton rythme.'}</p><div className="focus-timer" style={{ '--focus-progress': `${progress * 100}%` } as CSSProperties}><div><strong>{String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}</strong><small>{running ? 'EN COURS' : finished ? 'TERMINÉ' : 'PRÊT·E ?'}</small></div></div><div className="focus-durations">{[15, 25, 45].map((minutes) => <button key={minutes} className={duration === minutes * 60 ? 'active' : ''} onClick={() => changeDuration(minutes)}>{minutes} min</button>)}</div><button className="button button-primary focus-action" onClick={() => { if (finished) { setRemaining(duration); setFinished(false); setRunning(true); } else setRunning((value) => !value); }}>{finished ? 'Recommencer' : running ? 'Mettre en pause' : remaining !== duration ? 'Reprendre' : 'Lancer le focus'} <ArrowRight size={15} /></button><span className="focus-disclaimer">Ton minuteur reste sur cet appareil.</span></ModalFrame>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default App;
