import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { audioUrl } from '../config/features';
import { restoreChoice } from '../domain/listening';
import type { ListeningChoice, Speed, VoiceId } from '../domain/listening';

const key = 'upbible:listening:v1';
// 녹음된 목소리는 소리 파일을 둔 곳이 정해진 앱에서만 고를 수 있습니다.
export const recordedVoices = audioUrl !== '';

const Context = createContext<ListeningChoice & { setVoice: (voice: VoiceId) => void; setSpeed: (speed: Speed) => void }>({
  ...restoreChoice(null, recordedVoices), setVoice: () => {}, setSpeed: () => {},
});

// 고른 목소리와 속도를 이 기기에 기억합니다.
export function ListeningChoiceProvider({ children }: PropsWithChildren) {
  const [choice, setChoice] = useState(() => restoreChoice(null, recordedVoices));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then(saved => { if (active) setChoice(restoreChoice(saved, recordedVoices)); })
      .catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  const update = useCallback((change: Partial<ListeningChoice>) => {
    if (!ready) return;
    setChoice(previous => {
      const next = { ...previous, ...change };
      void AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [ready]);
  const value = useMemo(() => ({ ...choice, setVoice: (voice: VoiceId) => update({ voice }), setSpeed: (speed: Speed) => update({ speed }) }), [choice, update]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useListeningChoice = () => useContext(Context);
