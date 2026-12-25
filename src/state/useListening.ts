import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { audioUrl } from '../config/features';
import { bookNumber } from '../data/bible';
import { feedPositionOf, feedVerses } from '../data/reading-scope';
import type { Verse } from '../domain/bible-model';
import { chapterAudio, deviceRate, isUnread, readTimings, verseAt, voiceOf } from '../domain/listening';
import type { Speed, VoiceId } from '../domain/listening';
import { betterVoice, speechText } from '../domain/speech-text';
import { localAudio } from '../services/chapter-audio';
import { useListeningChoice } from './ListeningChoice';

const awakeTag = 'upbible-listening';
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// 절 시작 시각은 책마다 한 번만 받아 옵니다. 받지 못했으면 다음에 다시 시도합니다.
const timings = new Map<string, Promise<number[][] | null>>();
function loadTimings(url: string) {
  const known = timings.get(url);
  if (known) return known;
  const task = Promise.race([
    fetch(url).then(response => response.ok ? response.json() : null).then(readTimings),
    wait(15000).then(() => null),
  ]).catch(() => null);
  timings.set(url, task);
  void task.then(found => { if (!found) timings.delete(url); });
  return task;
}
const sourceOf = (voice: string, verse: Verse) => {
  const book = bookNumber(verse.bookId);
  const name = `${voice.toLowerCase()}-${String(book).padStart(2, '0')}-${String(verse.chapter).padStart(3, '0')}.m4a`;
  return { ...chapterAudio(audioUrl, voice, book, verse.chapter), name };
};

// 고른 목소리로 성경을 들려주고, 한 절이 끝나면 다음 절로 넘깁니다. 듣는 동안에는 화면이 꺼지지 않게 합니다.
// 녹음된 목소리(AI)는 장마다 소리 파일 하나를 틀고, 절 시작 시각을 보고 화면을 넘깁니다.
// 기본 목소리는 휴대폰이 한 절씩 읽습니다. 녹음을 불러오지 못하면 그때는 기본 목소리로 읽습니다.
export function useListening(onDone: (id: string) => Verse | null) {
  const saved = useListeningChoice();
  const { voice, speed } = saved;
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [fallback, setFallback] = useState(false);
  const turn = useRef(0); // 멈추거나 다른 절로 옮긴 뒤 늦게 오는 신호를 무시합니다.
  const current = useRef<Verse | null>(null);
  const next = useRef(onDone);
  const better = useRef<Promise<string | undefined> | null>(null); // 받아 둔 고급 목소리는 한 번만 찾습니다.
  const choice = useRef({ voice, speed });
  const player = useRef<AudioPlayer | null>(null);
  const loaded = useRef<{ key: string; starts: number[] } | null>(null); // 재생기에 올라와 있는 장
  const recorded = useRef(false); // 지금 녹음을 틀고 있는지, 기본 목소리로 읽고 있는지
  const seeking = useRef(false);
  const deviceOnly = useRef(false);
  const moved = useRef<{ id: string; at: number }[]>([]); // 방금 저절로 넘어간 절
  const onStatus = useRef<(status: AudioStatus) => void>(() => {});
  useEffect(() => { next.current = onDone; }, [onDone]);
  useEffect(() => { choice.current = { voice, speed }; }, [voice, speed]);

  const advance = useCallback((from: Verse) => {
    const following = next.current(from.id);
    if (following) {
      const now = Date.now();
      current.current = following;
      moved.current = [...moved.current.filter(item => now - item.at < 2000), { id: following.id, at: now }];
    }
    return following;
  }, []);

  const stop = useCallback(() => {
    if (current.current === null) return;
    turn.current += 1; current.current = null; recorded.current = false; deviceOnly.current = false;
    setPlaying(false); setLoading(false); setFallback(false);
    void Speech.stop();
    try { player.current?.pause(); } catch { /* 이미 정리된 재생기 */ }
    deactivateKeepAwake(awakeTag).catch(() => {});
  }, []);

  const speak = useCallback((start: Verse, mine: number) => {
    let found: string | undefined;
    const say = (verse: Verse, first: boolean) => {
      const mine = ++turn.current;
      current.current = verse;
      const done = () => {
        if (turn.current !== mine) return;
        const following = advance(verse);
        if (following) say(following, first && isUnread(verse.text)); else stop();
      };
      // 본문이 없는 절은 잠깐 보여 주고 넘어갑니다.
      if (isUnread(verse.text)) { setTimeout(done, 500); return; }
      Speech.speak(speechText(verse, first), { language: 'ko-KR', voice: found,
        rate: deviceRate(choice.current.speed, Platform.OS), onDone: done,
        onError: () => { if (turn.current === mine) { stop(); setError(true); } } });
    };
    recorded.current = false;
    // 준비하는 사이에 멈추거나 다른 절로 옮겼으면 읽지 않습니다.
    const lookup = (better.current ??= Speech.getAvailableVoicesAsync().then(betterVoice, () => undefined));
    void Speech.stop().then(() => lookup).then(id => {
      if (turn.current !== mine) return;
      found = id;
      say(start, true);
    });
  }, [advance, stop]);

  const playRecorded = useCallback(async (start: Verse, mine: number) => {
    const alive = () => turn.current === mine;
    const source = sourceOf(choice.current.voice, start);
    recorded.current = true;
    try {
      if (loaded.current?.key !== source.audio) {
        setLoading(true);
        loaded.current = null;
        const [chapters, uri] = await Promise.all([loadTimings(source.timings), localAudio(source.audio, source.name)]);
        if (!alive()) return;
        const starts = chapters?.[start.chapter - 1];
        if (!starts || starts.length !== start.chapterLength) throw new Error('절 시작 시각이 없습니다.');
        if (!player.current) {
          setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {});
          player.current = createAudioPlayer(null, { updateInterval: 200 });
          player.current.addListener('playbackStatusUpdate', status => onStatus.current(status));
        }
        player.current.replace({ uri });
        for (let waited = 0; ; waited += 100) {
          await wait(100);
          if (!alive()) return;
          if (player.current.isLoaded) break;
          if (waited > 12000) throw new Error('소리 파일을 열지 못했습니다.');
        }
        loaded.current = { key: source.audio, starts };
      }
      const audio = player.current, chapter = loaded.current;
      if (!audio || !chapter) throw new Error('재생기가 준비되지 않았습니다.');
      // 1절부터 들으면 "창세기 일 장." 소개부터, 중간 절은 그 절 바로 앞 쉬는 곳부터 들려줍니다.
      const from = start.verse === 1 ? 0 : Math.max(0, chapter.starts[start.verse - 1] / 1000 - 0.15);
      seeking.current = true;
      await audio.seekTo(from);
      // 원하는 절로 옮겨지지 않았으면 화면과 소리가 어긋나므로, 그대로 틀지 않고 기본 목소리로 읽습니다.
      for (let waited = 0; Math.abs(audio.currentTime - from) > 3; waited += 100) {
        if (waited >= 1500) throw new Error('소리 파일에서 그 절로 옮기지 못했습니다.');
        await wait(100);
        if (!alive()) return;
      }
      if (!alive()) return;
      seeking.current = false;
      audio.setPlaybackRate(choice.current.speed, 'high');
      audio.play();
      setLoading(false);
      // 다음 장을 미리 받아 두어 장이 바뀔 때 끊기지 않게 합니다.
      const following = feedVerses[feedPositionOf(start.id) + start.chapterLength - start.verse + 1];
      if (following) {
        const upcoming = sourceOf(choice.current.voice, following);
        void loadTimings(upcoming.timings);
        localAudio(upcoming.audio, upcoming.name).catch(() => {});
      }
    } catch {
      if (!alive()) return;
      seeking.current = false; loaded.current = null;
      setLoading(false); setFallback(true);
      deviceOnly.current = true;
      speak(start, mine);
    }
  }, [speak]);

  const play = useCallback((start: Verse) => {
    setError(false); setPlaying(true); setLoading(false);
    activateKeepAwakeAsync(awakeTag).catch(() => {});
    const mine = ++turn.current;
    current.current = start;
    void Speech.stop();
    try { player.current?.pause(); } catch { /* 이미 정리된 재생기 */ }
    if (voiceOf(choice.current.voice).recorded && audioUrl && !deviceOnly.current) void playRecorded(start, mine);
    else speak(start, mine);
  }, [playRecorded, speak]);

  // 녹음을 트는 동안, 지금 읽는 곳에 맞춰 화면을 넘깁니다.
  useEffect(() => {
    onStatus.current = status => {
      const verse = current.current, chapter = loaded.current;
      if (!verse || !chapter || !recorded.current || seeking.current) return;
      if (status.error) {
        loaded.current = null; deviceOnly.current = true; setFallback(true);
        speak(verse, ++turn.current);
        return;
      }
      if (status.didJustFinish) {
        // 장이 끝났습니다. 남은 절(본문이 없는 절)을 넘기고 다음 장으로 갑니다.
        let following = advance(verse);
        while (following && following.bookId === verse.bookId && following.chapter === verse.chapter) following = advance(following);
        if (following) play(following); else stop();
        return;
      }
      if (!status.playing) return;
      const target = verseAt(chapter.starts, status.currentTime * 1000);
      let reading: Verse | null = verse;
      while (reading && reading.verse - 1 < target) reading = advance(reading);
      if (!reading) stop();
    };
  }, [advance, play, speak, stop]);

  // 듣는 중에 손으로 넘기면 넘긴 절부터 이어서 들려줍니다.
  // 저절로 넘어간 절에 화면이 뒤늦게 멈춘 것은 손으로 넘긴 것이 아니므로 그대로 둡니다.
  const follow = useCallback((verse: Verse) => {
    if (current.current === null || current.current.id === verse.id) return;
    const now = Date.now();
    if (moved.current.some(item => item.id === verse.id && now - item.at < 2000)) return;
    play(verse);
  }, [play]);

  // 녹음은 듣는 중에 바로 빨라지고, 기본 목소리는 읽던 절을 새 속도로 다시 읽습니다.
  const { setSpeed: saveSpeed, setVoice: saveVoice } = saved;
  const setSpeed = useCallback((value: Speed) => {
    saveSpeed(value);
    choice.current = { ...choice.current, speed: value };
    if (current.current === null) return;
    if (recorded.current) { try { player.current?.setPlaybackRate(value, 'high'); } catch { /* 이미 정리된 재생기 */ } }
    else play(current.current);
  }, [saveSpeed, play]);
  const setVoice = useCallback((value: VoiceId) => {
    saveVoice(value);
    choice.current = { ...choice.current, voice: value };
    deviceOnly.current = false; setFallback(false);
    if (current.current) play(current.current);
  }, [saveVoice, play]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state === 'background') stop(); });
    return () => {
      subscription.remove(); stop();
      try { player.current?.remove(); } catch { /* 이미 정리된 재생기 */ }
      player.current = null; loaded.current = null;
    };
  }, [stop]);
  return { playing, loading, error, fallback, voice, speed, play, stop, follow, setSpeed, setVoice };
}
