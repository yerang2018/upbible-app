import { Link, Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';

import { AppText as Text, AppTextInput as TextInput } from '../components/AppText';
import { BigButton } from '../components/Raised';
import { frame, ScreenFrame } from '../components/ScreenFrame';
import { Pressable } from '../components/Touch';
import { features } from '../config/features';
import { accountClient } from '../services/account';
import { createGroup, joinGroup, leaveGroup, loadGroups, shareProgress } from '../services/groups';
import type { GroupMember, ReadingGroup } from '../services/groups';
import { daysBetween } from '../domain/year-plan';
import { useDailyReading } from '../state/DailyReading';
import { useReader } from '../state/ReaderState';
import { rememberJoined, useProgress } from '../state/useShareProgress';
import { useToday } from '../state/useToday';
import { colors } from '../theme';

// 며칠째 앱을 열지 않은 사람은 연속이 끊긴 것으로 봅니다. 하루는 지켜 주는 기회가 있어 이틀까지 기다립니다.
const streakNow = (member: GroupMember, today: string) => member.date && daysBetween(member.date, today) <= 2 ? member.day : 0;

export default function Groups() {
  const { userId, ready: readerReady } = useReader(), { ready: dailyReady } = useDailyReading();
  const ready = readerReady && dailyReady, progress = useProgress();
  const today = useToday();
  const [groups, setGroups] = useState<ReadingGroup[] | null>(null);
  const [form, setForm] = useState<'create' | 'join' | null>(null);
  const [nickname, setNickname] = useState('');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [leaving, setLeaving] = useState<{ group: string; member?: GroupMember } | null>(null);

  const reload = useCallback(async () => {
    const client = accountClient();
    if (!client || !userId) return;
    const loaded = await loadGroups(client);
    await rememberJoined(userId, loaded.length > 0);
    if (!loaded.length) { setGroups(loaded); return; }
    await shareProgress(client, progress);
    setGroups(await loadGroups(client));
  }, [userId, progress]);
  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true); setMessage('');
    try { await work(); await reload(); return true; }
    catch (error) { setMessage(error instanceof Error ? error.message : '연결하지 못했습니다.'); return false; }
    finally { setBusy(false); }
  }, [reload]);
  useEffect(() => {
    if (!features.groups || !ready || !userId) return;
    queueMicrotask(() => { void run(async () => {}); });
  }, [ready, userId, run]);

  if (!features.groups) return <Redirect href="/my" />;
  const client = accountClient();
  if (ready && (!userId || !client)) return <ScreenFrame title="함께 통독"><Text style={frame.body}>함께 통독은 로그인한 뒤에 쓸 수 있습니다.</Text></ScreenFrame>;

  const submit = async () => {
    if (!client || !form) return;
    const done = await run(() => form === 'create' ? createGroup(client, value.trim(), nickname.trim()) : joinGroup(client, value.trim(), nickname.trim()));
    if (done) { setForm(null); setValue(''); }
  };
  const open = (next: 'create' | 'join') => { setForm(next); setValue(''); setMessage(''); };

  return <ScreenFrame title="함께 통독">
    <Text style={frame.body}>친구나 소그룹과 방을 만들어 서로 며칠째 이어 읽는지 봅니다. 같은 방 사람에게는 별명, 연속 일수, 오늘 읽은 절 수만 보입니다.</Text>
    {groups === null && busy && <ActivityIndicator color={colors.navy} accessibilityLabel="방 불러오는 중" />}
    {groups?.map(group => <View key={group.id} style={[frame.card, styles.group]}>
      <Text style={frame.cardHeading}>{group.name}</Text>
      {[...group.members].sort((first, second) => streakNow(second, today) - streakNow(first, today)).map(member => <View key={member.id} style={styles.member}>
        <View style={styles.line}>
          <Text style={styles.name}>{member.nickname}{member.me ? ' (나)' : ''}</Text>
          <Text style={frame.small}>{streakNow(member, today)}일 연속{member.date === today ? ` · 오늘 ${member.today}절` : ''}</Text>
        </View>
        {group.isOwner && !member.me && <Pressable accessibilityRole="button" accessibilityLabel={`${member.nickname} 내보내기`} hitSlop={8}
          onPress={() => setLeaving({ group: group.id, member })}><Text style={frame.small}>내보내기</Text></Pressable>}
      </View>)}
      <Text style={frame.small}>초대 코드 {group.code}</Text>
      <BigButton quiet label="초대 코드 보내기" onPress={() => { Share.share({ message: `업바이블에서 성경을 함께 읽어요.\n${group.name}\n초대 코드: ${group.code}\nhttps://apps.apple.com/kr/app/id6837369014` }).catch(() => {}); }} />
      {leaving?.group === group.id ? <View style={styles.line}>
        <Text style={frame.notice}>{leaving.member ? `${leaving.member.nickname} 님을 내보낼까요? 이 방에 다시 들어올 수 없습니다.` : '이 방에서 나갈까요?'}</Text>
        <View style={styles.pair}>
          <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setLeaving(null)}><Text style={frame.body}>취소</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} style={styles.textButton} onPress={() => { const target = leaving; setLeaving(null); if (client) void run(() => leaveGroup(client, target.group, target.member?.id)); }}><Text style={styles.name}>{leaving.member ? '내보내기' : '나가기'}</Text></Pressable>
        </View>
      </View> : <Pressable accessibilityRole="button" style={[styles.textButton, styles.leave]} onPress={() => setLeaving({ group: group.id })}><Text style={frame.small}>방 나가기</Text></Pressable>}
    </View>)}

    {form ? <View style={[frame.card, styles.group]}>
      <Text style={frame.cardHeading}>{form === 'create' ? '새 방 만들기' : '초대 코드로 들어가기'}</Text>
      <TextInput accessibilityLabel={form === 'create' ? '방 이름' : '초대 코드'} placeholder={form === 'create' ? '방 이름 (20자까지)' : '초대 코드 10자리'}
        placeholderTextColor={colors.faint} value={value} onChangeText={setValue} maxLength={form === 'create' ? 20 : 12}
        autoCapitalize={form === 'join' ? 'characters' : 'none'} autoCorrect={false} style={frame.input} />
      <TextInput accessibilityLabel="방에서 쓸 별명" placeholder="방에서 쓸 별명 (12자까지)" placeholderTextColor={colors.faint}
        value={nickname} onChangeText={setNickname} maxLength={12} autoCorrect={false} style={frame.input} />
      <BigButton disabled={busy || !value.trim() || !nickname.trim()} label={busy ? '확인 중…' : form === 'create' ? '만들기' : '들어가기'} onPress={() => { void submit(); }} />
      <BigButton quiet label="취소" onPress={() => setForm(null)} />
    </View> : groups && <>
      <BigButton label="새 방 만들기" onPress={() => open('create')} />
      <BigButton quiet label="초대 코드로 들어가기" onPress={() => open('join')} />
    </>}
    {message ? <Text role="alert" style={frame.notice}>{message}</Text> : null}
    {groups === null && !busy && <BigButton quiet label="다시 불러오기" onPress={() => { void run(async () => {}); }} />}
    <Link href="/support" asChild><Pressable accessibilityRole="link" style={styles.textButton}><Text style={frame.small}>불쾌한 별명이나 방 이름 신고하기</Text></Pressable></Link>
  </ScreenFrame>;
}
const styles = StyleSheet.create({
  group: { marginTop: 8, marginBottom: 8 }, leave: { marginBottom: -16 },
  member: { gap: 8, paddingVertical: 8 }, line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 14, fontWeight: '700', color: colors.navy }, pair: { flexDirection: 'row' },
  textButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
});
