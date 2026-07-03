import { useCallback, useEffect, useState } from 'react';
import { getAllCounters, getDiaryEntries, getExcludedDaysMap, getTasksByDate } from '@/db/database';
import type { DayCounter, DiaryEntry } from '@/types';
import { toDateString } from '@/utils/dates';

export function useCounters() {
  const [counters, setCounters] = useState<DayCounter[]>([]);
  const [excludedMap, setExcludedMap] = useState<Record<number, string[]>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [data, excluded] = await Promise.all([getAllCounters(), getExcludedDaysMap()]);
      setCounters(data);
      setExcludedMap(excluded);
    } catch (error) {
      console.error('Failed to load counters:', error);
      setCounters([]);
      setExcludedMap({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { counters, excludedMap, loading, refresh };
}

export function useDiaryEntries(type?: DiaryEntry['type']) {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDiaryEntries(type);
      setEntries(data);
    } catch (error) {
      console.error('Failed to load diary entries:', error);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { entries, loading, refresh };
}

export function useTodayTasks() {
  const [tasks, setTasks] = useState<
    { id: number; title: string; done: boolean; color: string; time: string | null }[]
  >([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTasksByDate(toDateString());
      setTasks(data);
    } catch (error) {
      console.error('Failed to load tasks:', error);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { tasks, loading, refresh };
}
