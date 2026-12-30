// 앱 잠금은 iPhone의 화면 사용 시간 기능으로만 할 수 있습니다. 지금은 아이폰에서도 이 빈 구현을 씁니다.
// 진짜 구현은 app-lock-device.tsx에 있고, 애플의 허락을 받은 뒤 app-lock.ios.tsx로 이름을 되돌리면 아이폰에서 그 파일이 선택됩니다.
// 두 파일의 확장자(.tsx)가 같아야 합니다. 다르면 이 빈 구현이 쓰입니다.
export type ChosenApps = { count: number };
export const lockSupported = false;
export async function askLockPermission(): Promise<boolean> { return false; }
export function chosenApps(): ChosenApps { return { count: 0 }; }
export function lockNow(): void {}
export function openFor(_minutes: number): Promise<void> { return Promise.resolve(); }
export function removeLock(): void {}
export function AppPicker(_props: { onClose: () => void }) { return null; }
