// 쇼츠 잠금의 아이폰 구현입니다. 애플의 Family Controls 허락을 받기 전까지는 앱에 넣지 않습니다.
// 이 파일을 불러오는 곳이 있으면 애플의 Screen Time 부품이 앱에 들어가고, 허락 없이 내면 자동 심사에서 반려됩니다(2026-12-30).
// 켤 때는 docs/release/플러스_준비.md 2번대로 이 파일 이름을 app-lock.ios.tsx로 되돌립니다.
import * as DeviceActivity from 'react-native-device-activity';
import { openMinutes, versesToOpen } from '../domain/app-lock';
import type { ChosenApps } from './app-lock';

const selectionId = 'upbible-lock';
const activityName = 'upbible-lock-open';

export const lockSupported = DeviceActivity.isAvailable();

export async function askLockPermission(): Promise<boolean> {
  await DeviceActivity.requestAuthorization('individual');
  return await DeviceActivity.pollAuthorizationStatus({ maxAttempts: 10, pollIntervalMs: 300 }) === DeviceActivity.AuthorizationStatus.approved;
}

// 어떤 앱을 골랐는지는 애플이 알려 주지 않습니다. 개수만 알 수 있습니다.
export function chosenApps(): ChosenApps {
  if (!DeviceActivity.getFamilyActivitySelectionId(selectionId)) return { count: 0 };
  const chosen = DeviceActivity.activitySelectionMetadata({ activitySelectionId: selectionId });
  return { count: (chosen?.applicationCount ?? 0) + (chosen?.categoryCount ?? 0) + (chosen?.webDomainCount ?? 0) };
}

function dressShield() {
  const navy = { red: 31, green: 42, blue: 68 };
  DeviceActivity.updateShield({
    title: '말씀 먼저, 쇼츠는 나중에',
    subtitle: `업바이블에서 말씀 ${versesToOpen}절을 읽으면\n${openMinutes}분 동안 열립니다.`,
    primaryButtonLabel: '말씀 읽으러 가기',
    secondaryButtonLabel: '닫기',
    iconSystemName: 'book.fill',
    backgroundColor: { red: 255, green: 255, blue: 255 },
    titleColor: navy, subtitleColor: { red: 107, green: 114, blue: 128 }, iconTint: navy,
    primaryButtonBackgroundColor: navy, primaryButtonLabelColor: { red: 255, green: 255, blue: 255 },
    secondaryButtonLabelColor: navy,
  }, {
    // 잠금 화면에서 앱을 바로 여는 방법은 애플이 막아 두어, 누르면 업바이블로 가는 알림을 띄웁니다.
    primary: { behavior: 'close', actions: [{ type: 'sendNotification', payload: {
      title: '업바이블', body: `여기를 눌러 말씀 ${versesToOpen}절을 읽어 보세요.`, sound: 'default', identifier: 'upbible-lock' } }] },
    secondary: { behavior: 'close' },
  });
}

export function lockNow(): void {
  DeviceActivity.stopMonitoring([activityName]);
  dressShield();
  DeviceActivity.blockSelection({ activitySelectionId: selectionId });
}

const parts = (time: number) => {
  const date = new Date(time);
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
    hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() };
};

// 업바이블을 닫아도 시간이 지나면 아이폰이 스스로 다시 잠그도록 먼저 예약하고, 예약이 되면 엽니다.
export async function openFor(minutes: number): Promise<void> {
  const now = Date.now();
  DeviceActivity.configureActions({ activityName, callbackName: 'intervalDidEnd',
    actions: [{ type: 'blockSelection', familyActivitySelectionId: selectionId }] });
  // 애플은 15분보다 짧은 예약을 받지 않아, 시작을 1분 앞당겨 둡니다.
  await DeviceActivity.startMonitoring(activityName,
    { intervalStart: parts(now - 60000), intervalEnd: parts(now + minutes * 60000), repeats: false }, []);
  DeviceActivity.unblockSelection({ activitySelectionId: selectionId });
}

export function removeLock(): void {
  DeviceActivity.stopMonitoring([activityName]);
  DeviceActivity.resetBlocks();
}

export function AppPicker({ onClose }: { onClose: () => void }) {
  return <DeviceActivity.DeviceActivitySelectionSheetViewPersisted familyActivitySelectionId={selectionId}
    style={{ width: 1, height: 1, position: 'absolute' }} onSelectionChange={() => {}} onDismissRequest={onClose} />;
}
