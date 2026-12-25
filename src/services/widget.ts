import type { VerseWidgetProps } from '../widgets/VerseWidget';
// 첫 화면 위젯은 iPhone 앱에서만 있습니다. 구현은 widget.ios.ts에 있습니다.
export type WidgetEntry = { date: Date; props: VerseWidgetProps };
export const widgetSupported = false;
export function showOnWidget(_entries: WidgetEntry[]): void {}
