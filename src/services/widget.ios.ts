import VerseWidget from '../widgets/VerseWidget';
import type { WidgetEntry } from './widget';

export const widgetSupported = true;
export function showOnWidget(entries: WidgetEntry[]): void {
  // 위젯이 없는 예전 설치본에서도 앱은 그대로 열려야 합니다.
  try { VerseWidget.updateTimeline(entries); } catch { /* 새로 설치하면 갱신됩니다. */ }
}
