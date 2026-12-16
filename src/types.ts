export type PageId =
  | 'home'
  | 'timetable'
  | 'homework'
  | 'grades'
  | 'messages'
  | 'attendance'
  | 'canteen'
  | 'settings';

export interface Profile {
  name: string;
  firstName: string;
  className: string;
  establishment: string;
  connected?: boolean;
}

export interface LessonItem {
  id: string;
  subject: string;
  teacher: string;
  room: string;
  start: string;
  end: string;
  color: string;
  canceled?: boolean;
  test?: boolean;
  memo?: string;
}

export interface HomeworkItem {
  id: string;
  subject: string;
  title: string;
  due: string;
  done: boolean;
  priority: 'haute' | 'normale' | 'basse';
  minutes?: number;
  color: string;
}

export interface GradeItem {
  id: string;
  subject: string;
  grade: string;
  outOf: string;
  date: string;
  comment?: string;
  color: string;
}

export interface SubjectAverage {
  subject: string;
  average: string;
  classAverage: string;
  color: string;
  trend: number[];
}

export interface MessageItem {
  id: string;
  subject: string;
  person: string;
  preview: string;
  date: string;
  unread: boolean;
  messages?: { id: string; author: string; content: string; created: string; own: boolean }[];
}

export interface AbsenceItem {
  id: string;
  date: string;
  duration: string;
  reason: string;
  justified: boolean;
}

export interface Meal {
  category: string;
  items: string[];
}

export interface MenuDay {
  date: string;
  title: string;
  meals: Meal[];
}

export interface NoticeItem {
  id: string;
  title: string;
  content: string;
  date: string;
  category: string;
  read: boolean;
}

export interface RecipientItem {
  id: string;
  name: string;
  type?: string;
}

export interface DashboardData {
  profile: Profile;
  overallAverage: string;
  classAverage: string;
  periodName: string;
  periodStart: string;
  periodEnd: string;
  lessons: LessonItem[];
  homework: HomeworkItem[];
  grades: GradeItem[];
  averages: SubjectAverage[];
  messages: MessageItem[];
  absences: AbsenceItem[];
  menus: MenuDay[];
  notices: NoticeItem[];
  recipients: RecipientItem[];
}

export interface PersonalTask {
  id: string;
  title: string;
  subject: string;
  due: string;
  done: boolean;
}
