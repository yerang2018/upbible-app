import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, multilineTextAlignment } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { WidgetEnvironment } from 'expo-widgets';

export type VerseWidgetProps = { text: string; reference: string; plan: string; background: string; color: string; sub: string };

// 위젯은 앱과 따로 실행되므로 필요한 값은 모두 props로 받습니다. 함수 밖의 값은 쓸 수 없습니다.
const VerseWidget = (props: VerseWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  if (environment.widgetFamily === 'accessoryRectangular') {
    return <VStack alignment="leading" spacing={2} modifiers={[containerBackground('#00000000', 'widget')]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), lineLimit(1)]}>{props.plan || props.reference}</Text>
      <Text modifiers={[font({ size: 12 }), lineLimit(2)]}>{props.text}</Text>
    </VStack>;
  }
  const small = environment.widgetFamily === 'systemSmall';
  return <VStack alignment="leading" spacing={6} modifiers={[
    frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' }), containerBackground(props.background, 'widget')]}>
    <Text modifiers={[font({ size: small ? 15 : 18, weight: 'medium', design: 'serif' }), foregroundStyle(props.color),
      multilineTextAlignment('leading'), minimumScaleFactor(0.7)]}>{props.text}</Text>
    <Spacer />
    <Text modifiers={[font({ size: 11 }), foregroundStyle(props.sub), lineLimit(1)]}>{props.reference}</Text>
    {props.plan ? <Text modifiers={[font({ size: small ? 14 : 16, weight: 'bold' }), foregroundStyle(props.color), lineLimit(1), minimumScaleFactor(0.7)]}>{props.plan}</Text> : null}
  </VStack>;
};

// 앱을 한 번도 열지 않았을 때 보이는 첫 모습입니다. 본문은 krv.json의 시편 119:105와 같습니다.
export default createWidget('VerseWidget', VerseWidget, {
  text: '“주의 말씀은 내 발에 등이요 내 길에 빛이니이다”', reference: '시편 119:105', plan: '',
  background: '#FFFFFF', color: '#1F2A44', sub: '#6B7280',
});
