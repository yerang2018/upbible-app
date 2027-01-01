import { Pressable } from '../components/Touch';
import { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../components/AppText';
import { BackBar } from '../components/ScreenFrame';
import { LineIcon } from '../components/LineIcon';
import { AppleLoginButton } from '../components/AppleLoginButton';
import { signInWithApple } from '../services/apple-login';
import { accountClient, loginUnavailableReason, signInWithProvider } from '../services/account';
import { useReader } from '../state/ReaderState';
import { colors } from '../theme';

export default function Account() {
  const reader = useReader();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmation, setConfirmation] = useState<{ action: 'import' | 'delete'; userId: string } | null>(null);
  const confirm = confirmation?.userId === reader.userId ? confirmation.action : null;
  const setConfirm = (action: 'import' | 'delete' | null) => setConfirmation(action && reader.userId ? { action, userId: reader.userId } : null);
  const unavailable = loginUnavailableReason();
  const disabled = busy || reader.syncBusy || !reader.ready || reader.storageError;
  async function login(provider: 'custom:naver' | 'kakao') {
    setBusy(true); setMessage('');
    try { const result = await signInWithProvider(provider); if (result === 'redirecting') return; if (result === 'cancelled') setMessage('로그인을 취소했습니다.'); }
    catch { setMessage('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
    setBusy(false);
  }
  async function logout() {
    setBusy(true); setMessage('');
    try { const result = await accountClient()?.auth.signOut({ scope: 'local' }); if (result?.error) throw result.error; }
    catch { setMessage('로그아웃하지 못했습니다. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  async function appleLogin() {
    if (disabled || unavailable) return;
    setBusy(true); setMessage('');
    try { if (await signInWithApple() === 'cancelled') setMessage('로그인을 취소했습니다.'); }
    catch { setMessage('Apple 로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  async function confirmed() {
    const action = confirm; if (!action || !reader.userId) return; setConfirm(null); setBusy(true); setMessage('');
    try { if (action === 'import') await reader.importGuest(); else { await reader.deleteAccount(); setMessage('업바이블 계정과 서버 기록을 삭제했습니다. 로그인 제공자와의 연결 해제는 아래 안내에서 별도로 진행해 주세요.'); } }
    catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setMessage(detail === 'cancelled' ? '회원 탈퇴를 취소했습니다.' : `처리를 완료하지 못했습니다. 네트워크와 계정 상태를 확인해 주세요. (${detail.slice(0, 160)})`);
    }
    finally { setBusy(false); }
  }
  const blocked = disabled || Boolean(unavailable);
  // 얇은 줄 하나가 버튼 하나입니다. 로그인 버튼만 색을 채웁니다.
  const row = (label: string, action: () => void, first = false) => <Pressable key={label} feel="firm" haptic="light" accessibilityRole="button" disabled={disabled}
    onPress={action} style={[styles.row, !first && styles.divided, disabled && styles.off]}>
    <Text style={styles.rowText}>{label}</Text><LineIcon name="forward" size={12} color={colors.faint} />
  </Pressable>;
  const loginButton = (label: string, color: string, action: () => void) => <Pressable feel="firm" haptic="light" accessibilityRole="button" disabled={blocked}
    onPress={action} style={[styles.login, { backgroundColor: color }, blocked && styles.off]}><Text style={styles.loginText}>{label}</Text></Pressable>;
  const small = (label: string, action: () => void, danger = false) => <Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={[styles.textButton, disabled && styles.off]}>
    <Text style={[styles.textButtonText, danger && styles.danger]}>{label}</Text></Pressable>;
  return <SafeAreaView style={styles.screen}>
    <BackBar onPress={() => router.replace('/')} />
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>내 계정</Text>
      <Text style={styles.small}>{!reader.ready ? '계정을 확인하고 있습니다.' : reader.userId ? `좋아요 ${reader.likes.length} · 저장 ${reader.bookmarks.length} · 메모 ${reader.comments.length}` : '로그인하면 여러 기기에서 기록을 이어 볼 수 있습니다.'}</Text>
      {reader.storageError && <Text style={styles.description}>기기 기록을 읽지 못해 변경을 중단했습니다. 기존 기록을 보존하기 위해 앱을 다시 열어 주세요.</Text>}
      {!reader.userId ? <View style={styles.logins}>
        {loginButton('네이버로 로그인', '#03C75A', () => { void login('custom:naver'); })}
        {loginButton('카카오로 로그인', '#FEE500', () => { void login('kakao'); })}
        <AppleLoginButton small disabled={blocked} dimmed={blocked} onPress={appleLogin} />
        {unavailable && <Text style={styles.description}>{unavailable}</Text>}
        <Text style={styles.small}>로그인하면 이용자 식별자가 업바이블 인증 서비스(Supabase)에 전달됩니다. 기존 비로그인 기록은 자동으로 계정에 옮겨지지 않습니다.</Text>
      </View> : <>
        <View style={styles.group}>
          {row(reader.syncBusy ? '동기화 중…' : '기록 동기화', () => { void reader.syncRecords(); }, true)}
          {row('로그인 전 기록 가져오기', () => setConfirm('import'))}
        </View>
        {reader.syncChoice && <>
          <Text style={styles.description}>계정에 다른 기록이 있습니다. 어떤 기록을 사용할까요? 현재 계정의 기기 기록은 선택 전에 백업합니다.</Text>
          <View style={styles.group}>
            {row('계정 기록을 이 기기로 불러오기', () => { void reader.syncRecords('remote'); }, true)}
            {row('이 기기 기록으로 계정 기록 바꾸기', () => { void reader.syncRecords('local'); })}
          </View>
        </>}
        {reader.syncMessage && <Text accessibilityLiveRegion="polite" style={styles.description}>{reader.syncMessage}</Text>}
        <Text style={styles.small}>동기화하면 읽던 위치, 좋아요, 저장, 메모, 글자 크기, 읽기 목표, 길과 연속 일수를 계정에 저장합니다. 다른 기기에서도 같은 계정으로 로그인하고 동기화를 누르면 이어 읽을 수 있습니다. 메모는 다른 사람에게 보이지 않습니다.</Text>
      </>}
      {confirm && <View style={styles.panel}>
        <Text style={styles.description}>{confirm === 'import' ? '현재 계정의 기기 기록을 백업한 뒤, 로그인 전 기록으로 바꿉니다. 서버 기록은 동기화를 누르기 전까지 바뀌지 않습니다.' : '업바이블 계정과 서버에 동기화한 기록을 삭제합니다. 삭제는 되돌릴 수 없습니다. 비로그인 기록과 다른 기기에 남은 사본은 자동 삭제되지 않습니다. 네이버·카카오의 연결 해제는 해당 서비스에서도 별도로 진행할 수 있습니다.'}</Text>
        <View style={styles.pair}>
          {small('취소', () => setConfirm(null))}
          {small(confirm === 'delete' ? '계정과 서버 기록 삭제' : '기록 가져오기', () => { void confirmed(); }, confirm === 'delete')}
        </View>
      </View>}
      {message && <Text accessibilityLiveRegion="polite" style={styles.description}>{message}</Text>}
      <View style={styles.links}>
        {reader.userId && small('로그아웃', () => { void logout(); })}
        {reader.userId && small('회원 탈퇴', () => setConfirm('delete'), true)}
        {small('개인정보 안내', () => router.push('/privacy'))}
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  title: { fontSize: 28, fontWeight: '700', color: colors.navy, marginTop: 8 },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 8 }, description: { color: colors.navy, fontSize: 14, lineHeight: 23 }, small: { color: colors.muted, fontSize: 13, lineHeight: 21 },
  logins: { gap: 8, marginTop: 16 },
  login: { minHeight: 46, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' }, loginText: { color: '#191919', fontSize: 15, fontWeight: '600' },
  group: { marginVertical: 8, borderRadius: 14, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.fill },
  row: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16 }, divided: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  rowText: { color: colors.navy, fontSize: 15, fontWeight: '500' },
  off: { opacity: 0.5 }, danger: { color: '#A33333' },
  pair: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  links: { flexDirection: 'row', gap: 24, marginTop: 8 }, textButton: { minHeight: 44, justifyContent: 'center' }, textButtonText: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  panel: { marginTop: 8, padding: 16, gap: 8, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.fill },
});
