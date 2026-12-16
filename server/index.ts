import { randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { Client, ParentClient, type ENTFunction } from 'pronotets';
import {
  acReims,
  atriumSud,
  eclatBfc,
  ent77,
  entEssonne,
  entHdf,
  ileDeFrance,
  lyceeconnecteAquitaine,
  monbureaunumerique,
  occitanieMontpellier,
  valDeMarne,
} from 'pronotets/ent';
import type {
  AbsenceItem,
  DashboardData,
  GradeItem,
  HomeworkItem,
  LessonItem,
  MenuDay,
  MessageItem,
  NoticeItem,
  RecipientItem,
  SubjectAverage,
} from '../src/types.js';

type PronoteClient = Client | ParentClient;
interface SessionRecord {
  id: string;
  client: PronoteClient;
  accountType: 'student' | 'parent';
  createdAt: number;
  lastSeen: number;
  selectedChild?: string;
}
interface ChildOption {
  id: string;
  name: string;
  className: string;
}

const app = express();
const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; startedAt: number }>();
const sessionCookie = 'nova_session';
const sessionTtl = 12 * 60 * 60 * 1000;
const production = process.env.NODE_ENV === 'production';
const providers: Record<string, ENTFunction | undefined> = {
  direct: undefined,
  ileDeFrance,
  essonne: entEssonne,
  ent77,
  valDeMarne,
  monbureaunumerique,
  entHdf,
  eclatBfc,
  acReims,
  occitanieMontpellier,
  atriumSud,
  lyceeconnecteAquitaine,
};

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

const nativeOrigins = ['capacitor://localhost', 'https://localhost'];
const configuredOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...nativeOrigins, ...configuredOrigins]);
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!origin) return next();
  let allowed = allowedOrigins.has(origin);
  try {
    const parsedOrigin = new URL(origin);
    const requestProtocol = req.secure || req.get('x-forwarded-proto') === 'https' ? 'https:' : 'http:';
    const requestOrigin = `${requestProtocol}//${req.get('host')}`;
    allowed ||= parsedOrigin.origin === requestOrigin;
    if (!production) allowed ||= parsedOrigin.hostname === 'e2b.app' || parsedOrigin.hostname.endsWith('.e2b.app');
  } catch { /* rejected below */ }
  if (!allowed) return jsonError(res, 403, 'Origine non autorisée.');
  return cors({ origin: true, credentials: true, methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type'] })(req, res, next);
});
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

function readCookie(req: Request, name: string): string | undefined {
  const cookies = req.headers.cookie?.split(';') ?? [];
  const pair = cookies.map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
  return pair ? pair.slice(name.length + 1) : undefined;
}

function isCrossOriginRequest(req: Request): boolean {
  const origin = req.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host !== req.get('host');
  } catch {
    return true;
  }
}

function secureRequest(req: Request): boolean {
  return production || req.secure || req.get('x-forwarded-proto') === 'https' || req.get('origin')?.startsWith('https://') === true;
}

function setSessionCookie(req: Request, res: Response, id: string): void {
  const crossOrigin = isCrossOriginRequest(req);
  const secure = secureRequest(req);
  res.cookie(sessionCookie, id, {
    httpOnly: true,
    secure,
    sameSite: crossOrigin ? 'none' : 'strict',
    path: '/',
    maxAge: sessionTtl,
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const crossOrigin = isCrossOriginRequest(req);
  const secure = secureRequest(req);
  res.clearCookie(sessionCookie, {
    httpOnly: true,
    secure,
    sameSite: crossOrigin ? 'none' : 'strict',
    path: '/',
  });
}

function sessionFor(req: Request, res: Response): SessionRecord | undefined {
  const id = readCookie(req, sessionCookie);
  if (!id) return undefined;
  const session = sessions.get(id);
  if (!session) return undefined;
  if (Date.now() - session.createdAt > sessionTtl) {
    sessions.delete(id);
    clearSessionCookie(req, res);
    return undefined;
  }
  session.lastSeen = Date.now();
  return session;
}

function jsonError(res: Response, status: number, error: string): void {
  res.status(status).json({ error });
}

function stringField(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return undefined;
  return trimmed;
}

function publicIPv4(value: string): boolean {
  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 192 && b === 0 && c === 0) return false;
  if (a === 192 && b === 0 && c === 2) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a === 255) return false;
  return true;
}

function publicAddress(value: string): boolean {
  const family = isIP(value);
  if (family === 4) return publicIPv4(value);
  if (family !== 6) return false;
  const ip = value.toLowerCase();
  if (ip === '::' || ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd')) return false;
  if (/^fe[89ab]/.test(ip) || ip.startsWith('ff')) return false;
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    return isIP(mapped) === 4 && publicIPv4(mapped);
  }
  return true;
}

async function safePronoteUrl(value: string): Promise<string | undefined> {
  let url: URL;
  try {
    url = new URL(value.includes('://') ? value : `https://${value}`);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || (url.port && url.port !== '443')) return undefined;
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    return undefined;
  }
  if (isIP(hostname)) return publicAddress(hostname) ? url.toString() : undefined;
  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    if (!addresses.length || addresses.some(({ address }) => !publicAddress(address))) return undefined;
  } catch {
    return undefined;
  }
  return url.toString();
}

function childOptions(client: PronoteClient): ChildOption[] {
  if (!(client instanceof ParentClient)) return [];
  return client.children.map((child) => ({
    id: child.id,
    name: child.name,
    className: child.className,
  }));
}

function profileFor(client: PronoteClient): DashboardData['profile'] {
  const name = client.info?.name || 'Élève';
  return {
    name,
    firstName: name.split(/\s+/)[0] || 'Élève',
    className: client.info?.className || 'Ma classe',
    establishment: client.info?.establishment || 'Mon établissement',
    connected: true,
  };
}

function sessionPayload(session: SessionRecord) {
  return {
    connected: true,
    profile: profileFor(session.client),
    children: childOptions(session.client),
    selectedChild: session.selectedChild,
  };
}

function cleanDate(value: unknown, fallback = new Date()): string {
  const date = value instanceof Date ? value : value ? new Date(value as string | number) : fallback;
  return Number.isNaN(date.getTime()) ? fallback.toISOString() : date.toISOString();
}

function subjectColor(name: string): string {
  const colors = ['#5b7cfa', '#a283e8', '#efb257', '#62b99f', '#ea8297', '#55a9bc'];
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return colors[Math.abs(hash) % colors.length];
}

function mondayOf(date: Date): Date {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function menuMeals(menu: any): MenuDay['meals'] {
  const fields: [string, any][] = [
    ['Entrée', menu.firstMeal],
    ['Plat', menu.mainMeal],
    ['Accompagnement', menu.sideMeal],
    ['Au choix', menu.otherMeal],
    ['Fromage', menu.cheese],
    ['Dessert', menu.dessert],
  ];
  return fields
    .map(([category, items]) => ({
      category,
      items: Array.isArray(items) ? items.map((item: any) => String(item?.name ?? '')).filter(Boolean) : [],
    }))
    .filter((meal) => meal.items.length > 0);
}

async function dashboardFor(client: PronoteClient, weekOffset = 0): Promise<DashboardData> {
  const monday = mondayOf(new Date());
  monday.setDate(monday.getDate() + Math.max(-10, Math.min(10, weekOffset)) * 7);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  const homeworkEnd = new Date(sunday);
  homeworkEnd.setDate(homeworkEnd.getDate() + 21);
  const safe = async <T>(work: () => Promise<T>, fallback: T): Promise<T> => {
    try { return await work(); } catch { return fallback; }
  };

  const period = await safe(() => client.currentPeriod(), client.periods[0] ?? null);
  const [rawLessons, rawHomework, rawMenus, rawDiscussions, rawNotices, rawRecipients, rawGrades, rawAverages, rawAbsences, average, classAverage] = await Promise.all([
    safe(() => client.lessons(monday, sunday), [] as any[]),
    safe(() => client.homework(monday, homeworkEnd), [] as any[]),
    safe(() => client.menus(monday, sunday), [] as any[]),
    safe(() => client.discussions(), [] as any[]),
    safe(() => client.informationAndSurveys({ dateFrom: monday, dateTo: sunday }), [] as any[]),
    safe(() => client.getRecipients(), [] as any[]),
    period ? safe(() => period.grades(), [] as any[]) : Promise.resolve([] as any[]),
    period ? safe(() => period.averages(), [] as any[]) : Promise.resolve([] as any[]),
    period ? safe(() => period.absences(), [] as any[]) : Promise.resolve([] as any[]),
    period ? safe(() => period.overallAverage(), '—') : Promise.resolve('—'),
    period ? safe(() => period.classOverallAverage(), '—') : Promise.resolve('—'),
  ]);

  const lessons: LessonItem[] = rawLessons.map((lesson: any) => {
    const subject = lesson.subject?.name || (lesson.detention ? 'Retenue' : 'Cours');
    return {
      id: String(lesson.id),
      subject,
      teacher: lesson.teacherName || lesson.teacherNames?.join(', ') || 'Équipe pédagogique',
      room: lesson.classroom || lesson.classrooms?.join(', ') || 'Salle à confirmer',
      start: cleanDate(lesson.start),
      end: cleanDate(lesson.end),
      color: subjectColor(subject),
      canceled: Boolean(lesson.canceled),
      test: Boolean(lesson.test),
      memo: lesson.memo || lesson.status || undefined,
    };
  }).sort((a, b) => a.start.localeCompare(b.start));

  const homework: HomeworkItem[] = rawHomework.map((item: any) => ({
    id: String(item.id),
    subject: item.subject?.name || 'Devoir',
    title: String(item.description || 'Consigne à consulter'),
    due: cleanDate(item.date),
    done: Boolean(item.done),
    priority: 'normale' as const,
    color: subjectColor(item.subject?.name || 'Devoir'),
  })).sort((a, b) => a.due.localeCompare(b.due));

  const grades: GradeItem[] = rawGrades.map((grade: any) => ({
    id: String(grade.id),
    subject: grade.subject?.name || 'Évaluation',
    grade: String(grade.grade ?? '—'),
    outOf: String(grade.outOf ?? '20'),
    date: cleanDate(grade.date),
    comment: grade.comment || undefined,
    color: subjectColor(grade.subject?.name || 'Évaluation'),
  })).sort((a, b) => b.date.localeCompare(a.date));

  const averages: SubjectAverage[] = rawAverages.map((item: any) => ({
    subject: item.subject?.name || 'Matière',
    average: String(item.student ?? '—'),
    classAverage: String(item.classAverage ?? '—'),
    color: item.backgroundColor || subjectColor(item.subject?.name || 'Matière'),
    trend: [],
  })).sort((a, b) => Number.parseFloat(b.average.replace(',', '.')) - Number.parseFloat(a.average.replace(',', '.')));

  const discussionsWithMessages = await Promise.all(rawDiscussions.slice(0, 15).map(async (discussion: any) => {
    const messages = await safe(() => discussion.messages(), [] as any[]);
    const mapped = messages.map((message: any) => ({
      id: String(message.id),
      author: message.author || 'Correspondant',
      content: String(message.content || ''),
      created: cleanDate(message.created ?? message.date),
      own: message.author === client.info?.name,
    }));
    const latest = mapped[mapped.length - 1];
    return {
      id: String(discussion.id),
      subject: String(discussion.subject || 'Conversation'),
      person: discussion.creator || mapped.find((message) => !message.own)?.author || 'Équipe pédagogique',
      preview: (latest?.content || '').replace(/\s+/g, ' ').slice(0, 180),
      date: latest?.created || cleanDate(await safe(() => discussion.date(), new Date())),
      unread: Number(discussion.unread || 0) > 0,
      messages: mapped,
    } satisfies MessageItem;
  }));

  const menus: MenuDay[] = rawMenus.map((menu: any) => ({
    date: cleanDate(menu.date),
    title: menu.name || (menu.isLunch ? 'Déjeuner' : menu.isDinner ? 'Dîner' : 'Menu du jour'),
    meals: menuMeals(menu),
  })).sort((a, b) => a.date.localeCompare(b.date));

  const notices: NoticeItem[] = await Promise.all(rawNotices.slice(0, 15).map(async (item: any) => ({
    id: String(item.id),
    title: String(item.title || 'Information'),
    content: String(await safe(() => item.content(), '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500),
    date: cleanDate(item.creationDate),
    category: String(item.category || 'Établissement'),
    read: Boolean(item.read),
  })));

  const absences: AbsenceItem[] = rawAbsences.map((absence: any) => ({
    id: String(absence.id),
    date: cleanDate(absence.fromDate),
    duration: absence.hours || (absence.days ? `${absence.days} jour${absence.days > 1 ? 's' : ''}` : '—'),
    reason: absence.reasons?.join(', ') || 'Motif non précisé',
    justified: Boolean(absence.justified),
  })).sort((a, b) => b.date.localeCompare(a.date));

  const recipients: RecipientItem[] = rawRecipients.map((recipient: any) => ({
    id: String(recipient.id),
    name: String(recipient.name),
    type: recipient.type,
  }));

  return {
    profile: profileFor(client),
    overallAverage: String(average || '—'),
    classAverage: String(classAverage || '—'),
    periodName: period?.name || 'Période en cours',
    periodStart: cleanDate(period?.start),
    periodEnd: cleanDate(period?.end),
    lessons,
    homework,
    grades,
    averages,
    messages: discussionsWithMessages,
    absences,
    menus,
    notices,
    recipients,
  };
}

function loginRateLimited(req: Request): boolean {
  const address = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const current = loginAttempts.get(address);
  if (!current || now - current.startedAt > windowMs) {
    loginAttempts.set(address, { count: 1, startedAt: now });
    return false;
  }
  current.count += 1;
  return current.count > 8;
}

function authErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'MFAError') return 'PRONOTE demande une validation supplémentaire. Vérifie la demande sur ton appareil ou réessaie avec ton code PIN.';
  if (name === 'ChildNotFound') return 'Ce profil parent ne donne accès à aucun élève.';
  return 'Connexion refusée. Vérifie l’adresse PRONOTE, le compte, le mot de passe et l’ENT sélectionné.';
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/session', (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return res.json({ connected: false });
  return res.json(sessionPayload(session));
});

app.post('/api/auth/login', async (req, res) => {
  const requestHost = (req.get('host') ?? '').split(':')[0].toLowerCase();
  if (requestHost.endsWith('.e2b.app')) {
    return jsonError(res, 403, 'Pour protéger tes identifiants, la connexion est désactivée dans cet aperçu. Déploie NOVA sur une instance HTTPS de confiance.');
  }
  if (loginRateLimited(req)) return jsonError(res, 429, 'Trop de tentatives. Réessaie dans quelques minutes.');

  const urlInput = stringField(req.body?.url, 500);
  const username = stringField(req.body?.username, 200);
  const password = typeof req.body?.password === 'string' && req.body.password.length <= 500 ? req.body.password : undefined;
  const accountType = req.body?.accountType === 'parent' ? 'parent' : req.body?.accountType === 'student' ? 'student' : undefined;
  const providerId = stringField(req.body?.provider, 40) ?? 'direct';
  const accountPin = typeof req.body?.accountPin === 'string' ? req.body.accountPin.trim().slice(0, 32) : undefined;
  if (!urlInput || !username || password === undefined || !password || !accountType || !providers[providerId] && providerId !== 'direct') {
    return jsonError(res, 400, 'Renseigne une adresse, un identifiant, un mot de passe et un mode d’accès valides.');
  }
  const pronoteUrl = await safePronoteUrl(urlInput);
  if (!pronoteUrl) return jsonError(res, 400, 'Utilise le lien HTTPS public fourni par ton établissement.');

  try {
    const options = {
      ...(providers[providerId] ? { ent: providers[providerId] } : {}),
      ...(accountPin ? { accountPin } : {}),
      uuid: randomUUID(),
      clientIdentifier: 'NOVA',
      deviceName: 'NOVA — Vie scolaire',
    };
    const client = accountType === 'parent'
      ? await ParentClient.login(pronoteUrl, username, password, options)
      : await Client.login(pronoteUrl, username, password, options);
    const children = childOptions(client);
    const selectedChild = children.length ? children[0].id : undefined;
    if (client instanceof ParentClient && children.length) client.setChild(children[0].id);

    const previousId = readCookie(req, sessionCookie);
    if (previousId) sessions.delete(previousId);
    for (const [id, record] of sessions) {
      if (Date.now() - record.lastSeen > sessionTtl) sessions.delete(id);
    }
    if (sessions.size >= 200) {
      const oldest = [...sessions.values()].sort((a, b) => a.lastSeen - b.lastSeen)[0];
      if (oldest) sessions.delete(oldest.id);
    }

    const id = randomUUID();
    const now = Date.now();
    const session: SessionRecord = { id, client, accountType, createdAt: now, lastSeen: now, selectedChild };
    sessions.set(id, session);
    setSessionCookie(req, res, id);
    return res.json(sessionPayload(session));
  } catch (error) {
    return jsonError(res, 401, authErrorMessage(error));
  }
});

app.post('/api/auth/child', (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  if (!(session.client instanceof ParentClient)) return jsonError(res, 400, 'Ce compte ne permet pas de changer de profil.');
  const childId = stringField(req.body?.childId, 200);
  const child = session.client.children.find((item) => item.id === childId);
  if (!child) return jsonError(res, 404, 'Profil élève introuvable.');
  session.client.setChild(child);
  session.selectedChild = child.id;
  return res.json(sessionPayload(session));
});

app.post('/api/auth/logout', (req, res) => {
  const id = readCookie(req, sessionCookie);
  if (id) sessions.delete(id);
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

app.get('/api/dashboard', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi pour consulter tes données.');
  const parsedWeek = Number(req.query.week ?? 0);
  const weekOffset = Number.isFinite(parsedWeek) ? Math.max(-10, Math.min(10, Math.trunc(parsedWeek))) : 0;
  try {
    return res.json(await dashboardFor(session.client, weekOffset));
  } catch {
    return jsonError(res, 502, 'Les données de PRONOTE ne sont pas disponibles pour le moment.');
  }
});

app.post('/api/homework/:id/status', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  const id = stringField(req.params.id, 200);
  const done = req.body?.done;
  if (!id || typeof done !== 'boolean') return jsonError(res, 400, 'Statut de devoir invalide.');
  try {
    const from = new Date();
    from.setDate(from.getDate() - 30);
    const to = new Date();
    to.setDate(to.getDate() + 120);
    const item = (await session.client.homework(from, to)).find((homework) => homework.id === id);
    if (!item) return jsonError(res, 404, 'Devoir introuvable.');
    await item.setDone(done);
    return res.json({ ok: true });
  } catch {
    return jsonError(res, 502, 'Le statut du devoir n’a pas pu être mis à jour.');
  }
});

app.post('/api/discussions/:id/read', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  const id = stringField(req.params.id, 200);
  if (!id) return jsonError(res, 400, 'Conversation invalide.');
  try {
    const discussion = (await session.client.discussions()).find((item) => item.id === id);
    if (!discussion) return jsonError(res, 404, 'Conversation introuvable.');
    await discussion.markAs(true);
    return res.json({ ok: true });
  } catch {
    return jsonError(res, 502, 'La conversation n’a pas pu être marquée comme lue.');
  }
});

app.post('/api/discussions/:id/reply', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  const id = stringField(req.params.id, 200);
  const content = stringField(req.body?.content, 3000);
  if (!id || !content) return jsonError(res, 400, 'Le message ne peut pas être vide.');
  try {
    const discussion = (await session.client.discussions()).find((item) => item.id === id);
    if (!discussion) return jsonError(res, 404, 'Conversation introuvable.');
    await discussion.reply(content);
    return res.json({ ok: true });
  } catch {
    return jsonError(res, 502, 'Le message n’a pas pu être envoyé.');
  }
});

app.post('/api/discussions', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  const subject = stringField(req.body?.subject, 180);
  const content = stringField(req.body?.content, 3000);
  const recipientIds = Array.isArray(req.body?.recipientIds)
    ? req.body.recipientIds.filter((id: unknown): id is string => typeof id === 'string').slice(0, 20)
    : [];
  if (!subject || !content || !recipientIds.length) return jsonError(res, 400, 'Ajoute un objet, un message et au moins un destinataire.');
  try {
    const recipients = await session.client.getRecipients();
    const selected = recipients.filter((recipient) => recipientIds.includes(recipient.id));
    if (!selected.length) return jsonError(res, 400, 'Destinataire introuvable.');
    await session.client.newDiscussion(subject, content, selected);
    return res.json({ ok: true });
  } catch {
    return jsonError(res, 502, 'Le message n’a pas pu être envoyé.');
  }
});

app.get('/api/timetable/ical', async (req, res) => {
  const session = sessionFor(req, res);
  if (!session) return jsonError(res, 401, 'Ta session a expiré. Reconnecte-toi.');
  try {
    const calendar = await session.client.exportIcal();
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nova-emploi-du-temps.ics"');
    return res.send(calendar);
  } catch {
    return jsonError(res, 502, 'L’export du calendrier n’est pas disponible sur cet établissement.');
  }
});

if (production) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dist = path.join(root, 'dist');
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.includes('.')) return next();
    return res.sendFile(path.join(dist, 'index.html'), (error) => error && next(error));
  });
}

app.use((error: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
  if (res.headersSent) return;
  const message = error instanceof Error ? error.message : 'Erreur interne.';
  if (message === 'Origin not allowed') return jsonError(res, 403, 'Origine non autorisée.');
  return jsonError(res, 500, 'Une erreur inattendue est survenue.');
});

const port = Number(process.env.API_PORT || 4174);
const host = production ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`NOVA API prête sur ${host}:${port}${production ? '' : ' (session en mémoire)'}`);
});
