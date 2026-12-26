import { Text, TextInput } from 'react-native';
import type { TextProps, TextInputProps } from 'react-native';

// 본문 크기는 VerseStory에서만 적용합니다. 화면 조작부의 크기는 고정합니다.
// 한글은 낱말 중간에서 줄이 바뀌지 않게 합니다.
export function AppText(props: TextProps) {
  return <Text lineBreakStrategyIOS="hangul-word" {...props} allowFontScaling={false} />;
}
export function AppTextInput(props: TextInputProps) {
  return <TextInput {...props} allowFontScaling={false} />;
}
