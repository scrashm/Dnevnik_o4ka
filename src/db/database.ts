import * as SQLite from 'expo-sqlite';
import type { CalendarTask, DayCounter, DiaryEntry, DiaryEntryType } from '@/types';
import { DEFAULT_TASK_COLOR } from '@/types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndInitDatabase().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

async function openAndInitDatabase(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync('dnevnik.db');
  await initDatabase(database);
  await migrateDatabase(database);
  return database;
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
    createdAt: row.created_at,
  };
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
  return result.lastInsertRowId;
}

export async function toggleTask(id: number, done: boolean): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('UPDATE calendar_tasks SET done = ? WHERE id = ?', [done ? 1 : 0, id]);
}

export async function deleteTask(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM calendar_tasks WHERE id = ?', [id]);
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
  const rows = type
    ? await database.getAllAsync<DiaryRow>(
        'SELECT * FROM diary_entries WHERE type = ? ORDER BY date DESC, updated_at DESC LIMIT ?',
        [type, limit]
      )
    : await database.getAllAsync<DiaryRow>(
        'SELECT * FROM diary_entries ORDER BY date DESC, updated_at DESC LIMIT ?',
        [limit]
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
