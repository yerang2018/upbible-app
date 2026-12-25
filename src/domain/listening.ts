// 듣기의 목소리와 속도입니다.
// 녹음된 목소리는 장마다 소리 파일 하나와, 각 절이 그 파일의 몇 초에서 시작하는지 적은 파일을 씁니다.

export const speeds = [1, 1.25, 1.5, 1.75, 2] as const;
export type Speed = typeof speeds[number];
export const nextSpeed = (speed: Speed): Speed => speeds[(speeds.indexOf(speed) + 1) % speeds.length];
export const speedLabel = (speed: Speed) => `${speed}배`;

// 여성 1·2, 남성 1·2는 AI가 만든 목소리를 미리 녹음해 둔 것입니다. 화면에서 AI 목소리임을 밝힙니다.
export const voices = [
  { id: 'device', name: '기본 목소리', note: '휴대폰에 들어 있는 목소리', recorded: false },
  { id: 'F5', name: '여성 1', note: '부드럽고 다정한 목소리', recorded: true },
  { id: 'F1', name: '여성 2', note: '차분하고 조금 낮은 목소리', recorded: true },
  { id: 'M5', name: '남성 1', note: '따뜻하고 조용한 목소리', recorded: true },
  { id: 'M2', name: '남성 2', note: '낮고 진지한 목소리', recorded: true },
] as const;
export type VoiceId = typeof voices[number]['id'];
export const voiceOf = (id: VoiceId) => voices.find(voice => voice.id === id) ?? voices[0];

export type ListeningChoice = { voice: VoiceId; speed: Speed };
// 고른 적이 없으면, 녹음된 목소리를 쓸 수 있을 때는 여성 1로 시작합니다.
export function restoreChoice(saved: string | null, recordedAvailable: boolean): ListeningChoice {
  let value: Partial<ListeningChoice> = {};
  try { const parsed: unknown = saved ? JSON.parse(saved) : null; if (parsed && typeof parsed === 'object') value = parsed; } catch { /* 저장 값이 깨졌으면 처음 값으로 */ }
  const voice = voices.find(item => item.id === value.voice);
  return {
    voice: voice && (!voice.recorded || recordedAvailable) ? voice.id : recordedAvailable && !voice ? 'F5' : 'device',
    speed: speeds.includes(value.speed as Speed) ? value.speed as Speed : 1,
  };
}

// 기본 목소리에 넘기는 속도 값입니다. 아이폰은 값과 실제 빠르기가 비례하지 않아서,
// 유나 목소리로 직접 잰 값(1.09 → 약 1.25배, 1.37 → 약 2배)을 씁니다.
const iosRates: Record<Speed, number> = { 1: 1, 1.25: 1.09, 1.5: 1.18, 1.75: 1.26, 2: 1.37 };
export const deviceRate = (speed: Speed, platform: string) => platform === 'ios' ? iosRates[speed] : 0.95 * speed;

// 본문이 없는 절("(없음)", "(18절에 포함되어 있음)")은 소리 내어 읽지 않습니다.
export const isUnread = (text: string) => /^\((없음|\d+절에 포함되어 있음)\)$/.test(text.trim());

// 소리 파일이 있는 곳. 구약(1~39번 책)과 신약은 묶음이 다릅니다.
export function chapterAudio(base: string, voice: string, book: number, chapter: number) {
  const name = voice.toLowerCase();
  const number = String(book).padStart(2, '0');
  return {
    audio: `${base}/${name}-${book <= 39 ? 'ot' : 'nt'}/${number}-${String(chapter).padStart(3, '0')}.m4a`,
    timings: `${base}/timings/${name}-${number}.json`,
  };
}

// 받아 온 절 시작 시각이 믿을 만한 모양인지 확인합니다. 한 군데라도 이상하면 쓰지 않습니다.
export function readTimings(value: unknown): number[][] | null {
  const chapters = (value as { chapters?: unknown } | null)?.chapters;
  if (!Array.isArray(chapters) || chapters.length === 0) return null;
  const valid = chapters.every(starts => Array.isArray(starts) && starts.length > 0 &&
    starts.every((start, index) => typeof start === 'number' && Number.isFinite(start) && start >= 0 && (index === 0 || start >= starts[index - 1])));
  return valid ? chapters as number[][] : null;
}

// 지금 재생 중인 시각(밀리초)에 읽고 있는 절의 순서(0부터)입니다. 장 소개를 읽는 동안은 첫 절입니다.
export function verseAt(starts: readonly number[], ms: number) {
  let index = 0;
  while (index + 1 < starts.length && starts[index + 1] <= ms) index += 1;
  return index;
}
