import type { DashboardData, LessonItem, MenuDay, PersonalTask } from '../types';

const palette = {
  blue: '#5b7cfa',
  violet: '#a283e8',
  amber: '#efb257',
  mint: '#62b99f',
  rose: '#ea8297',
  teal: '#55a9bc',
};

const startOfWeek = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
};

const at = (base: Date, day: number, hour: number, minute = 0) => {
  const d = new Date(base);
  d.setDate(d.getDate() + day);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const week = startOfWeek(new Date());
const today = new Date();
today.setHours(0, 0, 0, 0);
const dueAt = (offset: number, hour = 18) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const weekdayLessons: Omit<LessonItem, 'id' | 'start' | 'end'>[][] = [
  [
    { subject: 'Français', teacher: 'Mme Delmas', room: 'B204', color: palette.violet },
    { subject: 'Anglais LV1', teacher: 'M. Robert', room: 'C108', color: palette.blue },
    { subject: 'Histoire-géo', teacher: 'Mme Benali', room: 'A312', color: palette.amber },
    { subject: 'EPS', teacher: 'M. Leclerc', room: 'Gymnase', color: palette.mint },
  ],
  [
    { subject: 'Mathématiques', teacher: 'M. Garnier', room: 'A301', color: palette.blue },
    { subject: 'SVT', teacher: 'Mme Petit', room: 'Labo 2', color: palette.mint },
    { subject: 'Espagnol LV2', teacher: 'Mme Ortega', room: 'C203', color: palette.rose },
    { subject: 'Physique-chimie', teacher: 'M. Simon', room: 'Labo 1', color: palette.teal },
  ],
  [
    { subject: 'Mathématiques', teacher: 'M. Garnier', room: 'A301', color: palette.blue },
    { subject: 'Français', teacher: 'Mme Delmas', room: 'B204', color: palette.violet },
    { subject: 'Histoire-géo', teacher: 'Mme Benali', room: 'A312', color: palette.amber },
    { subject: 'EMC', teacher: 'Mme Benali', room: 'A312', color: palette.amber },
  ],
  [
    { subject: 'Anglais LV1', teacher: 'M. Robert', room: 'C108', color: palette.blue },
    { subject: 'Physique-chimie', teacher: 'M. Simon', room: 'Labo 1', color: palette.teal },
    { subject: 'Arts plastiques', teacher: 'Mme Nguyen', room: 'D012', color: palette.rose },
    { subject: 'SVT', teacher: 'Mme Petit', room: 'Labo 2', color: palette.mint },
  ],
  [
    { subject: 'Espagnol LV2', teacher: 'Mme Ortega', room: 'C203', color: palette.rose },
    { subject: 'Mathématiques', teacher: 'M. Garnier', room: 'A301', color: palette.blue },
    { subject: 'Français', teacher: 'Mme Delmas', room: 'B204', color: palette.violet },
  ],
];

const timeSlots = [
  [8, 30, 9, 25],
  [9, 35, 10, 30],
  [10, 45, 11, 40],
  [13, 30, 14, 25],
  [14, 35, 15, 30],
];

const lessons: LessonItem[] = weekdayLessons.flatMap((dayLessons, day) =>
  dayLessons.map((lesson, index) => {
    const [startHour, startMinute, endHour, endMinute] = timeSlots[index];
    const canceled = day === 3 && index === 1;
    return {
      ...lesson,
      id: `demo-lesson-${day}-${index}`,
      start: at(week, day, startHour, startMinute),
      end: at(week, day, endHour, endMinute),
      canceled,
      test: day === 2 && index === 0,
      memo: canceled ? 'Cours annulé par l’établissement' : undefined,
    };
  }),
);

const menuFor = (offset: number): MenuDay => {
  const date = new Date(today);
  date.setDate(date.getDate() + offset);
  return {
    date: date.toISOString(),
    title: offset === 0 ? 'Aujourd’hui au self' : 'Menu du jour',
    meals: [
      { category: 'Entrée', items: ['Salade de lentilles', 'Carottes râpées au citron'] },
      { category: 'Plat', items: ['Poulet rôti, jus aux herbes', 'Gratin de courgettes'] },
      { category: 'Accompagnement', items: ['Riz pilaf', 'Haricots verts'] },
      { category: 'Dessert', items: ['Yaourt fermier', 'Pomme de saison'] },
    ],
  };
};

export const demoData: DashboardData = {
  profile: {
    name: 'Lina Martin',
    firstName: 'Lina',
    className: '2nde 4',
    establishment: 'Lycée des Lumières',
    connected: false,
  },
  overallAverage: '15,8',
  classAverage: '13,9',
  periodName: 'Trimestre 1',
  periodStart: at(week, -11, 0),
  periodEnd: at(week, 4, 0),
  lessons,
  homework: [
    {
      id: 'demo-hw-1', subject: 'Mathématiques', title: 'Exercices 42 à 48 — fonctions',
      due: dueAt(1), done: false, priority: 'haute', minutes: 35, color: palette.blue,
    },
    {
      id: 'demo-hw-2', subject: 'Français', title: 'Lire les chapitres 6 et 7',
      due: dueAt(2), done: false, priority: 'normale', minutes: 25, color: palette.violet,
    },
    {
      id: 'demo-hw-3', subject: 'Histoire-géo', title: 'Carte : les métropoles européennes',
      due: dueAt(3), done: false, priority: 'normale', minutes: 40, color: palette.amber,
    },
    {
      id: 'demo-hw-4', subject: 'Anglais LV1', title: 'Préparer le dialogue en binôme',
      due: dueAt(4), done: true, priority: 'basse', minutes: 20, color: palette.blue,
    },
    {
      id: 'demo-hw-5', subject: 'SVT', title: 'Schéma de la cellule à légender',
      due: dueAt(-1), done: false, priority: 'haute', minutes: 30, color: palette.mint,
    },
  ],
  grades: [
    { id: 'g-1', subject: 'Anglais LV1', grade: '18', outOf: '20', date: at(week, -1, 11), comment: 'Très bonne participation', color: palette.blue },
    { id: 'g-2', subject: 'Français', grade: '16,5', outOf: '20', date: at(week, -2, 10), color: palette.violet },
    { id: 'g-3', subject: 'Physique-chimie', grade: '14', outOf: '20', date: at(week, -4, 9), comment: 'Interrogation écrite', color: palette.teal },
    { id: 'g-4', subject: 'Mathématiques', grade: '15', outOf: '20', date: at(week, -6, 14), comment: 'Contrôle sur les fonctions', color: palette.blue },
    { id: 'g-5', subject: 'SVT', grade: '17', outOf: '20', date: at(week, -8, 13), color: palette.mint },
    { id: 'g-6', subject: 'Histoire-géo', grade: '13,5', outOf: '20', date: at(week, -10, 11), color: palette.amber },
  ],
  averages: [
    { subject: 'Anglais LV1', average: '18,2', classAverage: '14,9', color: palette.blue, trend: [12, 14, 13, 16, 18, 18] },
    { subject: 'Français', average: '16,4', classAverage: '13,6', color: palette.violet, trend: [12, 13, 14, 13, 15, 16] },
    { subject: 'SVT', average: '15,3', classAverage: '13,8', color: palette.mint, trend: [11, 14, 13, 15, 15, 15] },
    { subject: 'Physique-chimie', average: '15,1', classAverage: '13,2', color: palette.teal, trend: [12, 12, 14, 15, 14, 15] },
    { subject: 'Mathématiques', average: '14,8', classAverage: '12,9', color: palette.blue, trend: [10, 12, 12, 14, 14, 15] },
    { subject: 'Histoire-géo', average: '12,9', classAverage: '12,8', color: palette.amber, trend: [13, 10, 12, 12, 13, 13] },
  ],
  messages: [
    {
      id: 'demo-message-1', subject: 'Sortie au musée — autorisation', person: 'Mme Benali · Histoire-géo',
      preview: 'Bonjour, pensez à rapporter le formulaire signé avant vendredi…', date: at(week, 0, 9), unread: true,
      messages: [
        { id: 'm1', author: 'Mme Benali', content: 'Bonjour, pensez à rapporter le formulaire signé avant vendredi. La sortie au musée aura lieu la semaine prochaine.', created: at(week, 0, 9), own: false },
      ],
    },
    {
      id: 'demo-message-2', subject: 'Révision du contrôle', person: 'M. Garnier · Mathématiques',
      preview: 'Les exercices corrigés sont disponibles dans le cahier de textes.', date: at(week, -1, 16), unread: false,
      messages: [
        { id: 'm2', author: 'M. Garnier', content: 'Les exercices corrigés sont disponibles dans le cahier de textes. Bon courage pour les révisions !', created: at(week, -1, 16), own: false },
      ],
    },
    {
      id: 'demo-message-3', subject: 'Re: Projet de lecture', person: 'Mme Delmas · Français',
      preview: 'Merci Lina, c’est bien noté.', date: at(week, -2, 12), unread: false,
      messages: [
        { id: 'm3', author: 'Mme Delmas', content: 'Merci Lina, c’est bien noté. À bientôt.', created: at(week, -2, 12), own: false },
      ],
    },
  ],
  absences: [
    { id: 'a-1', date: at(week, -13, 8), duration: '1 h 55', reason: 'Rendez-vous médical', justified: true },
    { id: 'a-2', date: at(week, -27, 13), duration: '55 min', reason: 'Motif en attente', justified: false },
  ],
  menus: [0, 1, 2, 3, 4].map(menuFor),
  notices: [
    { id: 'n-1', title: 'Conseil de classe', content: 'Le conseil de classe du trimestre aura lieu le jeudi 18 décembre à 17 h 30.', date: at(week, -1, 10), category: 'Vie du lycée', read: false },
    { id: 'n-2', title: 'Rappel : sortie au musée', content: 'Pensez à remettre votre autorisation signée avant vendredi.', date: at(week, -2, 9), category: 'Histoire-géo', read: true },
  ],
  recipients: [
    { id: 'demo-recipient-1', name: 'Mme Benali · Histoire-géo', type: 'teacher' },
    { id: 'demo-recipient-2', name: 'M. Garnier · Mathématiques', type: 'teacher' },
    { id: 'demo-recipient-3', name: 'Vie scolaire', type: 'staff' },
  ],
};

export const defaultTasks: PersonalTask[] = [
  { id: 'task-1', title: 'Préparer mon sac de sport', subject: 'Personnel', due: at(week, 3, 8), done: false },
  { id: 'task-2', title: 'Réviser le vocabulaire anglais', subject: 'Anglais LV1', due: at(week, 1, 18), done: false },
];

export const demoMenus = (date = new Date()): MenuDay[] => {
  const base = new Date(date);
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: 5 }, (_, index) => {
    const d = new Date(base);
    d.setDate(d.getDate() + index);
    const source = demoData.menus[index % demoData.menus.length];
    return { ...source, date: d.toISOString() };
  });
};
