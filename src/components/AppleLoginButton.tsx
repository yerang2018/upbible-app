export type AppleLoginButtonProps = {
  disabled: boolean;
  dimmed?: boolean;
  small?: boolean; // 내 계정에서는 낮은 버튼을 씁니다.
  onPress: () => Promise<void>;
};

// Apple의 네이티브 로그인 버튼은 iOS에서만 제공합니다.
export function AppleLoginButton(_props: AppleLoginButtonProps) {
  return null;
}
