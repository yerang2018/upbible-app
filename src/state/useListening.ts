import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Verse } from '../domain/bible-model';
import { betterVoice, speechText } from '../domain/speech-text';

const awakeTag = 'upbible-listening';
// 한 절을 다 들려주면 다음 절로 넘깁니다. 듣는 동안에는 화면이 꺼지지 않게 합니다.
export function useListening(onDone: (id: string) => Verse | null) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const turn = useRef(0); // 멈추거나 다른 절로 옮긴 뒤 늦게 오는 신호를 무시합니다.
  const id = useRef<string | null>(null);
  const next = useRef(onDone);
  const better = useRef<Promise<string | undefined> | null>(null); // 받아 둔 고급 목소리는 한 번만 찾습니다.
  useEffect(() => { next.current = onDone; }, [onDone]);

  const stop = useCallback(() => {
    if (id.current === null) return;
    turn.current += 1; id.current = null;
    setPlaying(false);
    void Speech.stop();
    deactivateKeepAwake(awakeTag).catch(() => {});
  }, []);
  const play = useCallback((start: Verse) => {
    let voice: string | undefined;
    const say = (verse: Verse, first: boolean) => {
      const mine = ++turn.current;
      id.current = verse.id;
      Speech.speak(speechText(verse, first), { language: 'ko-KR', rate: 0.95, voice,
        onDone: () => {
          if (turn.current !== mine) return;
          const following = next.current(verse.id);
          if (following) say(following, false); else stop();
        },
        onError: () => { if (turn.current === mine) { stop(); setError(true); } } });
    };
    setError(false); setPlaying(true);
    activateKeepAwakeAsync(awakeTag).catch(() => {});
    const mine = ++turn.current;
    id.current = start.id;
    // 준비하는 사이에 멈추거나 다른 절로 옮겼으면 읽지 않습니다.
    const lookup = (better.current ??= Speech.getAvailableVoicesAsync().then(betterVoice, () => undefined));
    void Speech.stop().then(() => lookup).then(found => {
      if (turn.current !== mine) return;
      voice = found;
      say(start, true);
    });
  }, [stop]);
  // 듣는 중에 손으로 넘기면 넘긴 절부터 이어서 들려줍니다.
  const follow = useCallback((verse: Verse) => { if (id.current !== null && id.current !== verse.id) play(verse); }, [play]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state === 'background') stop(); });
    return () => { subscription.remove(); stop(); };
  }, [stop]);
  return { playing, error, play, stop, follow };
}
