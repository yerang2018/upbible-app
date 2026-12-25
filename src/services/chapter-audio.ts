import { Directory, File, Paths } from 'expo-file-system';

// 녹음된 소리 파일은 먼저 휴대폰에 받아 두고 틉니다.
// 아이폰은 파일 종류 표시 없이 오는 소리를 인터넷에서 바로 틀지 못하기 때문입니다.
// 한 번 받은 장은 다시 받지 않고, 자리가 모자라면 휴대폰이 알아서 지웁니다.
const waiting = new Map<string, Promise<string>>();

export function localAudio(url: string, name: string): Promise<string> {
  const running = waiting.get(name);
  if (running) return running;
  const task = download(url, name).finally(() => waiting.delete(name));
  waiting.set(name, task);
  return task;
}

async function download(url: string, name: string) {
  const folder = new Directory(Paths.cache, 'listening');
  folder.create({ idempotent: true, intermediates: true });
  const file = new File(folder, name);
  if (file.exists && file.size > 2000) return file.uri;
  // 받다가 끊긴 파일을 틀지 않도록, 다 받은 뒤에 제 이름으로 바꿉니다.
  const partial = new File(folder, `${name}.part`);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 60000);
  try {
    await File.downloadFileAsync(url, partial, { idempotent: true, signal: stop.signal });
    if (partial.size <= 2000) throw new Error('소리 파일이 비어 있습니다.');
    if (file.exists) file.delete();
    partial.moveSync(file);
    return file.uri;
  } catch (error) {
    if (partial.exists) partial.delete();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
