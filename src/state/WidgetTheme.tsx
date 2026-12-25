import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { bible } from '../data/bible';
import { topics } from '../data/topics';
import { reference } from '../domain/bible-model';
import { dailyVerseId, upcomingDates } from '../domain/daily-verse';
import { shuffled } from '../domain/feed-order';
import { widgetThemeOf } from '../domain/widget-themes';
import type { WidgetThemeId } from '../domain/widget-themes';
import { planStatus } from '../domain/year-plan';
import { showOnWidget, widgetSupported } from '../services/widget';
import { usePremium } from './Premium';
import { useReader } from './ReaderState';
import { useToday } from './useToday';

const themeKey = 'upbible:widget-theme:v1';
// 위젯은 좁으므로 짧은 말씀만 씁니다. 순서는 섞되 모든 기기에서 같습니다.
const widgetVerses = shuffled([...new Set(topics.flatMap(topic => topic.verses))]
  .filter(id => (bible.find(id)?.text.length ?? 999) <= 60), 2026);

const Context = createContext<{ theme: WidgetThemeId; setTheme: (id: WidgetThemeId) => void } | null>(null);

export function WidgetProvider({ children }: PropsWithChildren) {
  const { plan, ready } = useReader();
  const premium = usePremium();
  const today = useToday();
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => { AsyncStorage.getItem(themeKey).then(setSaved).catch(() => {}); }, []);
  const theme = widgetThemeOf(saved, premium.active);

  const planLines = useMemo(() => upcomingDates(today, 14).map(date => {
    if (!plan) return '';
    const status = planStatus(plan, date, bible.verses.length);
    return status.phase === 'active' ? `통독 ${status.dayNumber}일째 · 오늘 ${status.todayRead}/${status.todayGoal}절` : '';
  }), [plan, today]);

  useEffect(() => {
    if (!widgetSupported || !ready) return;
    // 넘길 때마다 위젯을 고치지 않도록 잠시 멈췄을 때 한 번만 보냅니다.
    const timer = setTimeout(() => showOnWidget(upcomingDates(today, 14).flatMap((date, index) => {
      const verse = bible.find(dailyVerseId(widgetVerses, date));
      if (!verse) return [];
      const [year, month, day] = date.split('-').map(Number);
      return [{ date: new Date(year, month - 1, day), props: { text: verse.text, reference: reference(verse), plan: planLines[index],
        background: theme.background, color: theme.text, sub: theme.sub } }];
    })), 1500);
    return () => clearTimeout(timer);
  }, [ready, today, planLines, theme]);

  const setTheme = useCallback((id: WidgetThemeId) => { setSaved(id); AsyncStorage.setItem(themeKey, id).catch(() => {}); }, []);
  return <Context.Provider value={{ theme: theme.id, setTheme }}>{children}</Context.Provider>;
}
export function useWidgetTheme() {
  const state = useContext(Context);
  if (!state) throw new Error('위젯 설정을 불러올 수 없습니다.');
  return state;
}
