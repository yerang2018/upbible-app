// 앱 잠금은 iPhone의 화면 사용 시간 기능으로만 할 수 있습니다. 구현은 app-lock.ios.tsx에 있습니다.
// 두 파일의 확장자(.tsx)가 같아야 아이폰에서 .ios 파일이 선택됩니다. 다르면 이 빈 구현이 쓰입니다.
export type ChosenApps = { count: number };
export const lockSupported = false;
export async function askLockPermission(): Promise<boolean> { return false; }
export function chosenApps(): ChosenApps { return { count: 0 }; }
export function lockNow(): void {}
export function openFor(_minutes: number): Promise<void> { return Promise.resolve(); }
export function removeLock(): void {}
export function AppPicker(_props: { onClose: () => void }) { return null; }
