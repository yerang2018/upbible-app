import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { dateKeyOf } from '../domain/reading-log';

// 화면을 다시 열거나 앱으로 돌아왔을 때 날짜가 바뀌었는지 확인합니다.
export function useToday() {
  const [today, setToday] = useState(() => dateKeyOf(new Date()));
  useFocusEffect(useCallback(() => {
    const refresh = () => setToday(dateKeyOf(new Date()));
    refresh();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => subscription.remove();
  }, []));
  return today;
}
