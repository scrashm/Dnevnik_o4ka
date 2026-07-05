import * as SQLite from 'expo-sqlite';
import { addDays, eachDayOfInterval, format, parseISO } from 'date-fns';
import {
  cancelTaskNotification,
  rescheduleTaskNotification,
  scheduleTaskNotification,
} from '@/services/notifications';
import type { CalendarTask, DayCounter, DiaryEntry, DiaryEntryType, RecurringTask } from '@/types';
import { DEFAULT_TASK_COLOR } from '@/types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function sqlLimit(limit: number): number {
  return Math.max(1, Math.min(500, Math.floor(limit)));
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndInitDatabase().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

async function initDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS calendar_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '${DEFAULT_TASK_COLOR}',
      time TEXT,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS day_counters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      start_date TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS counter_excluded_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      counter_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      UNIQUE(counter_id, date),
      FOREIGN KEY(counter_id) REFERENCES day_counters(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS diary_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      mood INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS recurring_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '${DEFAULT_TASK_COLOR}',
      time TEXT,
      weekdays TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS idx_tasks_date ON calendar_tasks(date)',
    'CREATE INDEX IF NOT EXISTS idx_diary_date ON diary_entries(date)',
    'CREATE INDEX IF NOT EXISTS idx_diary_type ON diary_entries(type)',
    'CREATE INDEX IF NOT EXISTS idx_excluded_counter ON counter_excluded_days(counter_id)',
  ];

  for (const statement of statements) {
    await database.execAsync(statement);
  }
}

async function migrateDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  const columns = await database.getAllAsync<{ name: string }>(
    'PRAGMA table_info(calendar_tasks)'
  );
  const names = new Set(columns.map((c) => c.name));

  if (!names.has('color')) {
    await database.execAsync(
      `ALTER TABLE calendar_tasks ADD COLUMN color TEXT NOT NULL DEFAULT '${DEFAULT_TASK_COLOR}'`
    );
  }
  if (!names.has('time')) {
    await database.execAsync('ALTER TABLE calendar_tasks ADD COLUMN time TEXT');
  }
  if (!names.has('notification_id')) {
    await database.execAsync('ALTER TABLE calendar_tasks ADD COLUMN notification_id TEXT');
  }
  if (!names.has('recurrence_id')) {
    await database.execAsync('ALTER TABLE calendar_tasks ADD COLUMN recurrence_id INTEGER');
  }

  await database.execAsync(
    `CREATE TABLE IF NOT EXISTS recurring_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '${DEFAULT_TASK_COLOR}',
      time TEXT,
      weekdays TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`
  );
  await database.execAsync(
    'CREATE INDEX IF NOT EXISTS idx_tasks_recurrence ON calendar_tasks(recurrence_id)'
  );
}

interface RecurringTaskRow {
  id: number;
  title: string;
  color: string;
  time: string | null;
  weekdays: string;
  created_at: string;
}

function isoWeekday(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

async function expandRecurringTasksInternal(database: SQLite.SQLiteDatabase): Promise<void> {
  const templates = await database.getAllAsync<RecurringTaskRow>('SELECT * FROM recurring_tasks');
  if (templates.length === 0) return;

  const start = addDays(new Date(), -7);
  start.setHours(0, 0, 0, 0);
  const end = addDays(new Date(), 120);
  const days = eachDayOfInterval({ start, end });

  for (const template of templates) {
    const weekdaySet = new Set(template.weekdays.split(',').map(Number));
    for (const day of days) {
      if (!weekdaySet.has(isoWeekday(day))) continue;
      const dateStr = format(day, 'yyyy-MM-dd');
      const existing = await database.getFirstAsync<{ id: number }>(
        'SELECT id FROM calendar_tasks WHERE recurrence_id = ? AND date = ?',
        [template.id, dateStr]
      );
      if (existing) continue;

      await database.runAsync(
        'INSERT INTO calendar_tasks (date, title, done, color, time, recurrence_id, created_at) VALUES (?, ?, 0, ?, ?, ?, ?)',
        [dateStr, template.title, template.color, template.time, template.id, new Date().toISOString()]
      );
    }
  }
}

async function openAndInitDatabase(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync('dnevnik.db');
  await initDatabase(database);
  await migrateDatabase(database);
  await expandRecurringTasksInternal(database);
  return database;
}

// --- Settings ---

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

// --- Calendar Tasks ---

interface TaskRow {
  id: number;
  date: string;
  title: string;
  done: number;
  color: string | null;
  time: string | null;
  notification_id: string | null;
  recurrence_id: number | null;
  created_at: string;
}

function mapTaskRow(row: TaskRow): CalendarTask {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    done: row.done === 1,
    color: row.color ?? DEFAULT_TASK_COLOR,
    time: row.time,
    notificationId: row.notification_id,
    recurrenceId: row.recurrence_id,
    createdAt: row.created_at,
  };
}

async function setTaskNotificationId(id: number, notificationId: string | null): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('UPDATE calendar_tasks SET notification_id = ? WHERE id = ?', [
    notificationId,
    id,
  ]);
}

async function syncTaskNotification(task: CalendarTask): Promise<void> {
  const notificationId = await rescheduleTaskNotification(task, task.notificationId);
  if (notificationId !== task.notificationId) {
    await setTaskNotificationId(task.id, notificationId);
  }
}

export async function getTaskById(id: number): Promise<CalendarTask | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<TaskRow>('SELECT * FROM calendar_tasks WHERE id = ?', [
    id,
  ]);
  return row ? mapTaskRow(row) : null;
}

export async function getTasksByDate(date: string): Promise<CalendarTask[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE date = ? ORDER BY time IS NULL, time, created_at',
    [date]
  );
  return rows.map(mapTaskRow);
}

export async function getTaskMarkersInMonth(
  year: number,
  month: number
): Promise<Record<string, { color: string }[]>> {
  const database = await getDatabase();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const rows = await database.getAllAsync<{ date: string; color: string | null }>(
    'SELECT date, color FROM calendar_tasks WHERE date LIKE ? ORDER BY date, created_at',
    [`${prefix}%`]
  );

  const map: Record<string, { color: string }[]> = {};
  for (const row of rows) {
    if (!map[row.date]) map[row.date] = [];
    map[row.date].push({ color: row.color ?? DEFAULT_TASK_COLOR });
  }
  return map;
}

export async function getTasksInMonth(year: number, month: number): Promise<CalendarTask[]> {
  const database = await getDatabase();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const rows = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE date LIKE ? ORDER BY date, time IS NULL, time, created_at',
    [`${prefix}%`]
  );
  return rows.map(mapTaskRow);
}

export async function addTask(
  date: string,
  title: string,
  color: string,
  time: string | null = null
): Promise<number> {
  const database = await getDatabase();
  const result = await database.runAsync(
    'INSERT INTO calendar_tasks (date, title, done, color, time, created_at) VALUES (?, ?, 0, ?, ?, ?)',
    [date, title.trim(), color, time, new Date().toISOString()]
  );
  const id = result.lastInsertRowId;
  const task = await getTaskById(id);
  if (task) await syncTaskNotification(task);
  return id;
}

export async function updateTask(
  id: number,
  fields: {
    date?: string;
    title?: string;
    color?: string;
    time?: string | null;
    done?: boolean;
  }
): Promise<void> {
  const database = await getDatabase();
  const existing = await getTaskById(id);
  if (!existing) return;

  const date = fields.date ?? existing.date;
  const title = fields.title?.trim() ?? existing.title;
  const color = fields.color ?? existing.color;
  const time = fields.time !== undefined ? fields.time : existing.time;
  const done = fields.done ?? existing.done;

  await database.runAsync(
    'UPDATE calendar_tasks SET date = ?, title = ?, color = ?, time = ?, done = ? WHERE id = ?',
    [date, title, color, time, done ? 1 : 0, id]
  );

  const updated = await getTaskById(id);
  if (updated) await syncTaskNotification(updated);
}

export async function toggleTask(id: number, done: boolean): Promise<void> {
  await updateTask(id, { done });
}

export async function deleteTask(id: number): Promise<void> {
  const task = await getTaskById(id);
  if (!task) return;

  if (task.recurrenceId) {
    await deleteRecurringTask(task.recurrenceId);
    return;
  }

  await cancelTaskNotification(task.notificationId);
  const database = await getDatabase();
  await database.runAsync('DELETE FROM calendar_tasks WHERE id = ?', [id]);
}

export async function searchTasks(query: string, limit = 40): Promise<CalendarTask[]> {
  const database = await getDatabase();
  const pattern = `%${query.trim()}%`;
  const rows = await database.getAllAsync<TaskRow>(
    `SELECT * FROM calendar_tasks WHERE title LIKE ? ORDER BY date DESC, time IS NULL, time LIMIT ${sqlLimit(limit)}`,
    [pattern]
  );
  return rows.map(mapTaskRow);
}

export async function searchDiaryEntries(query: string, limit = 40): Promise<DiaryEntry[]> {
  const database = await getDatabase();
  const pattern = `%${query.trim()}%`;
  const rows = await database.getAllAsync<DiaryRow>(
    `SELECT * FROM diary_entries
     WHERE title LIKE ? OR content LIKE ?
     ORDER BY date DESC, updated_at DESC LIMIT ${sqlLimit(limit)}`,
    [pattern, pattern]
  );
  return rows.map(mapDiaryRow);
}

export async function syncTaskNotifications(): Promise<void> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE time IS NOT NULL AND done = 0'
  );
  for (const row of rows) {
    const task = mapTaskRow(row);
    await syncTaskNotification(task);
  }
}

// --- Day Counters ---

export async function getAllCounters(): Promise<DayCounter[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{
    id: number;
    title: string;
    start_date: string;
    color: string;
    icon: string;
    created_at: string;
  }>('SELECT * FROM day_counters ORDER BY created_at DESC');

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    startDate: row.start_date,
    color: row.color,
    icon: row.icon,
    createdAt: row.created_at,
  }));
}

export async function getExcludedDaysMap(): Promise<Record<number, string[]>> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ counter_id: number; date: string }>(
    'SELECT counter_id, date FROM counter_excluded_days ORDER BY date'
  );

  const map: Record<number, string[]> = {};
  for (const row of rows) {
    if (!map[row.counter_id]) map[row.counter_id] = [];
    map[row.counter_id].push(row.date);
  }
  return map;
}

export async function getExcludedDaysForCounter(counterId: number): Promise<string[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ date: string }>(
    'SELECT date FROM counter_excluded_days WHERE counter_id = ? ORDER BY date',
    [counterId]
  );
  return rows.map((r) => r.date);
}

export async function toggleCounterExcludedDay(
  counterId: number,
  date: string
): Promise<boolean> {
  const database = await getDatabase();
  const existing = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM counter_excluded_days WHERE counter_id = ? AND date = ?',
    [counterId, date]
  );

  if (existing) {
    await database.runAsync(
      'DELETE FROM counter_excluded_days WHERE counter_id = ? AND date = ?',
      [counterId, date]
    );
    return false;
  }

  await database.runAsync(
    'INSERT INTO counter_excluded_days (counter_id, date) VALUES (?, ?)',
    [counterId, date]
  );
  return true;
}

export async function addCounter(
  title: string,
  startDate: string,
  color: string,
  icon: string
): Promise<number> {
  const database = await getDatabase();
  const result = await database.runAsync(
    'INSERT INTO day_counters (title, start_date, color, icon, created_at) VALUES (?, ?, ?, ?, ?)',
    [title.trim(), startDate, color, icon, new Date().toISOString()]
  );
  return result.lastInsertRowId;
}

export async function deleteCounter(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM counter_excluded_days WHERE counter_id = ?', [id]);
  await database.runAsync('DELETE FROM day_counters WHERE id = ?', [id]);
}

export async function resetCounter(id: number, startDate: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM counter_excluded_days WHERE counter_id = ?', [id]);
  await database.runAsync('UPDATE day_counters SET start_date = ? WHERE id = ?', [startDate, id]);
}

// --- Diary Entries ---

export async function getDiaryEntries(
  type?: DiaryEntryType,
  limit = 50
): Promise<DiaryEntry[]> {
  const database = await getDatabase();
  const safeLimit = sqlLimit(limit);
  const rows = type
    ? await database.getAllAsync<DiaryRow>(
        `SELECT * FROM diary_entries WHERE type = ? ORDER BY date DESC, updated_at DESC LIMIT ${safeLimit}`,
        [type]
      )
    : await database.getAllAsync<DiaryRow>(
        `SELECT * FROM diary_entries ORDER BY date DESC, updated_at DESC LIMIT ${safeLimit}`
      );

  return rows.map(mapDiaryRow);
}

export async function getDiaryEntryByDate(
  date: string,
  type: DiaryEntryType
): Promise<DiaryEntry | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<DiaryRow>(
    'SELECT * FROM diary_entries WHERE date = ? AND type = ?',
    [date, type]
  );
  return row ? mapDiaryRow(row) : null;
}

export async function saveDiaryEntry(
  entry: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: number }
): Promise<number> {
  const database = await getDatabase();
  const now = new Date().toISOString();

  if (entry.id) {
    await database.runAsync(
      'UPDATE diary_entries SET date = ?, type = ?, title = ?, content = ?, mood = ?, updated_at = ? WHERE id = ?',
      [entry.date, entry.type, entry.title, entry.content, entry.mood ?? null, now, entry.id]
    );
    return entry.id;
  }

  const result = await database.runAsync(
    'INSERT INTO diary_entries (date, type, title, content, mood, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [entry.date, entry.type, entry.title, entry.content, entry.mood ?? null, now, now]
  );
  return result.lastInsertRowId;
}

export async function deleteDiaryEntry(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM diary_entries WHERE id = ?', [id]);
}

interface DiaryRow {
  id: number;
  date: string;
  type: string;
  title: string;
  content: string;
  mood: number | null;
  created_at: string;
  updated_at: string;
}

function mapDiaryRow(row: DiaryRow): DiaryEntry {
  return {
    id: row.id,
    date: row.date,
    type: row.type as DiaryEntryType,
    title: row.title,
    content: row.content,
    mood: row.mood ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// --- Recurring Tasks ---

function mapRecurringRow(row: RecurringTaskRow): RecurringTask {
  return {
    id: row.id,
    title: row.title,
    color: row.color,
    time: row.time,
    weekdays: row.weekdays.split(',').map(Number).filter((n) => n >= 1 && n <= 7),
    createdAt: row.created_at,
  };
}

export async function getAllRecurringTasks(): Promise<RecurringTask[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<RecurringTaskRow>(
    'SELECT * FROM recurring_tasks ORDER BY created_at DESC'
  );
  return rows.map(mapRecurringRow);
}

export async function getRecurringTaskById(id: number): Promise<RecurringTask | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<RecurringTaskRow>(
    'SELECT * FROM recurring_tasks WHERE id = ?',
    [id]
  );
  return row ? mapRecurringRow(row) : null;
}

export async function updateRecurringTask(
  id: number,
  fields: {
    title?: string;
    color?: string;
    time?: string | null;
    weekdays?: number[];
  }
): Promise<void> {
  const database = await getDatabase();
  const existing = await database.getFirstAsync<RecurringTaskRow>(
    'SELECT * FROM recurring_tasks WHERE id = ?',
    [id]
  );
  if (!existing) return;

  const title = fields.title?.trim() ?? existing.title;
  const color = fields.color ?? existing.color;
  const time = fields.time !== undefined ? fields.time : existing.time;
  const weekdays = fields.weekdays
    ? [...new Set(fields.weekdays.filter((d) => d >= 1 && d <= 7))].sort((a, b) => a - b).join(',')
    : existing.weekdays;

  await database.runAsync(
    'UPDATE recurring_tasks SET title = ?, color = ?, time = ?, weekdays = ? WHERE id = ?',
    [title, color, time, weekdays, id]
  );

  const instances = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE recurrence_id = ?',
    [id]
  );

  for (const row of instances) {
    await cancelTaskNotification(row.notification_id);
  }

  await database.runAsync(
    'UPDATE calendar_tasks SET title = ?, color = ?, time = ? WHERE recurrence_id = ?',
    [title, color, time, id]
  );

  if (fields.weekdays) {
    const weekdaySet = new Set(fields.weekdays.filter((d) => d >= 1 && d <= 7));
    for (const row of instances) {
      const day = parseISO(row.date);
      if (!weekdaySet.has(isoWeekday(day))) {
        await database.runAsync('DELETE FROM calendar_tasks WHERE id = ?', [row.id]);
      }
    }
    await expandRecurringTasksInternal(database);
  }

  const updatedInstances = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE recurrence_id = ?',
    [id]
  );
  for (const row of updatedInstances) {
    await syncTaskNotification(mapTaskRow(row));
  }
}

export async function deleteRecurringTask(id: number): Promise<void> {
  const database = await getDatabase();
  const instances = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks WHERE recurrence_id = ?',
    [id]
  );

  for (const row of instances) {
    await cancelTaskNotification(row.notification_id);
  }

  await database.runAsync('DELETE FROM calendar_tasks WHERE recurrence_id = ?', [id]);
  await database.runAsync('DELETE FROM recurring_tasks WHERE id = ?', [id]);
}

export async function addRecurringTask(
  weekdays: number[],
  title: string,
  color: string,
  time: string | null = null
): Promise<number> {
  const database = await getDatabase();
  const sortedDays = [...new Set(weekdays.filter((d) => d >= 1 && d <= 7))].sort((a, b) => a - b);
  const result = await database.runAsync(
    'INSERT INTO recurring_tasks (title, color, time, weekdays, created_at) VALUES (?, ?, ?, ?, ?)',
    [title.trim(), color, time, sortedDays.join(','), new Date().toISOString()]
  );
  await expandRecurringTasks();
  await syncTaskNotifications();
  return result.lastInsertRowId;
}

export async function expandRecurringTasks(): Promise<void> {
  const database = await getDatabase();
  await expandRecurringTasksInternal(database);
}

// --- Statistics ---

export interface TaskCompletionStats {
  total: number;
  done: number;
  monthTotal: number;
  monthDone: number;
}

export async function getTaskCompletionStats(): Promise<TaskCompletionStats> {
  const database = await getDatabase();
  const all = await database.getFirstAsync<{ total: number; done: number | null }>(
    'SELECT COUNT(*) AS total, SUM(done) AS done FROM calendar_tasks'
  );
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = await database.getFirstAsync<{ total: number; done: number | null }>(
    'SELECT COUNT(*) AS total, SUM(done) AS done FROM calendar_tasks WHERE date LIKE ?',
    [`${prefix}%`]
  );
  return {
    total: all?.total ?? 0,
    done: all?.done ?? 0,
    monthTotal: month?.total ?? 0,
    monthDone: month?.done ?? 0,
  };
}

export interface MoodPoint {
  date: string;
  mood: number;
}

export async function getMoodHistory(limit = 30): Promise<MoodPoint[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ date: string; mood: number }>(
    `SELECT date, mood FROM diary_entries
     WHERE type = 'daily' AND mood IS NOT NULL
     ORDER BY date DESC LIMIT ${sqlLimit(limit)}`
  );
  return rows.reverse();
}

// --- Backup / export ---

export interface DnevnikBackup {
  version: 1;
  exportedAt: string;
  tasks: CalendarTask[];
  recurringTasks: RecurringTask[];
  counters: DayCounter[];
  counterExcludedDays: { counterId: number; date: string }[];
  diaryEntries: DiaryEntry[];
  settings: Record<string, string>;
}

export async function getAllTasks(): Promise<CalendarTask[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<TaskRow>(
    'SELECT * FROM calendar_tasks ORDER BY date, time IS NULL, time'
  );
  return rows.map(mapTaskRow);
}

export async function getAllDiaryEntriesUnlimited(): Promise<DiaryEntry[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<DiaryRow>(
    'SELECT * FROM diary_entries ORDER BY date DESC, updated_at DESC'
  );
  return rows.map(mapDiaryRow);
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings'
  );
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function buildBackupPayload(): Promise<DnevnikBackup> {
  const [tasks, recurringTasks, counters, excludedMap, diaryEntries, settings] = await Promise.all([
    getAllTasks(),
    getAllRecurringTasks(),
    getAllCounters(),
    getExcludedDaysMap(),
    getAllDiaryEntriesUnlimited(),
    getAllSettings(),
  ]);

  const counterExcludedDays: { counterId: number; date: string }[] = [];
  for (const [counterId, dates] of Object.entries(excludedMap)) {
    for (const date of dates) {
      counterExcludedDays.push({ counterId: Number(counterId), date });
    }
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    recurringTasks,
    counters,
    counterExcludedDays,
    diaryEntries,
    settings,
  };
}

export async function importBackupPayload(data: DnevnikBackup, replace = false): Promise<void> {
  if (data.version !== 1) throw new Error('Неподдерживаемая версия резервной копии');

  const database = await getDatabase();
  await database.execAsync('BEGIN');

  try {
    if (replace) {
      await database.execAsync('DELETE FROM calendar_tasks');
      await database.execAsync('DELETE FROM recurring_tasks');
      await database.execAsync('DELETE FROM counter_excluded_days');
      await database.execAsync('DELETE FROM day_counters');
      await database.execAsync('DELETE FROM diary_entries');
      await database.execAsync('DELETE FROM settings');
    }

    const counterIdMap = new Map<number, number>();
    for (const counter of data.counters) {
      const result = await database.runAsync(
        'INSERT INTO day_counters (title, start_date, color, icon, created_at) VALUES (?, ?, ?, ?, ?)',
        [counter.title, counter.startDate, counter.color, counter.icon, counter.createdAt]
      );
      counterIdMap.set(counter.id, result.lastInsertRowId);
    }

    for (const row of data.counterExcludedDays) {
      const newId = counterIdMap.get(row.counterId);
      if (!newId) continue;
      await database.runAsync(
        'INSERT OR IGNORE INTO counter_excluded_days (counter_id, date) VALUES (?, ?)',
        [newId, row.date]
      );
    }

    const recurrenceIdMap = new Map<number, number>();
    for (const rule of data.recurringTasks) {
      const result = await database.runAsync(
        'INSERT INTO recurring_tasks (title, color, time, weekdays, created_at) VALUES (?, ?, ?, ?, ?)',
        [rule.title, rule.color, rule.time, rule.weekdays.join(','), rule.createdAt]
      );
      recurrenceIdMap.set(rule.id, result.lastInsertRowId);
    }

    for (const task of data.tasks) {
      const recurrenceId = task.recurrenceId ? recurrenceIdMap.get(task.recurrenceId) ?? null : null;
      await database.runAsync(
        'INSERT INTO calendar_tasks (date, title, done, color, time, recurrence_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          task.date,
          task.title,
          task.done ? 1 : 0,
          task.color,
          task.time,
          recurrenceId,
          task.createdAt,
        ]
      );
    }

    for (const entry of data.diaryEntries) {
      await database.runAsync(
        'INSERT INTO diary_entries (date, type, title, content, mood, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          entry.date,
          entry.type,
          entry.title,
          entry.content,
          entry.mood ?? null,
          entry.createdAt,
          entry.updatedAt,
        ]
      );
    }

    for (const [key, value] of Object.entries(data.settings)) {
      await database.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value]
      );
    }

    await database.execAsync('COMMIT');
  } catch (error) {
    await database.execAsync('ROLLBACK');
    throw error;
  }

  await expandRecurringTasks();
  await syncTaskNotifications();
}
