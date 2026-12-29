import { Link, Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';

import { AppText as Text, AppTextInput as TextInput } from '../components/AppText';
import { BigLamp, Lamp } from '../components/Lamp';
import { BigButton, Raised } from '../components/Raised';
import { frame, ScreenFrame } from '../components/ScreenFrame';
import { Pressable } from '../components/Touch';
import { features } from '../config/features';
import { accountClient } from '../services/account';
import { createGroup, joinGroup, leaveGroup, loadGroups, shareProgress } from '../services/groups';
import type { GroupMember, ReadingGroup } from '../services/groups';
import { nudgeText, readToday, streakNow, togetherDays } from '../domain/group-together';
import { useDailyReading } from '../state/DailyReading';
import { useReader } from '../state/ReaderState';
import { rememberJoined, useProgress } from '../state/useShareProgress';
import { useTint } from '../state/Tint';
import { useToday } from '../state/useToday';
import { colors } from '../theme';


export default function Groups() {
  const { userId, ready: readerReady } = useReader(), { ready: dailyReady } = useDailyReading();
  const ready = readerReady && dailyReady, progress = useProgress();
  const today = useToday();
  const tint = useTint();
  const [groups, setGroups] = useState<ReadingGroup[] | null>(null);
  const [form, setForm] = useState<'create' | 'join' | null>(null);
  const [nickname, setNickname] = useState('');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [leaving, setLeaving] = useState<{ group: string; member?: GroupMember } | null>(null);
  const [managing, setManaging] = useState<string | null>(null); // 방장이 사람을 내보내려고 연 방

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
    {groups?.map(group => {
      const all = group.members.length, read = group.members.filter(member => readToday(member, today)).length, together = togetherDays(group.members, today);
      const owning = group.isOwner && all > 1, removing = owning && managing === group.id;
      return <View key={group.id} style={[frame.card, styles.group]}>
        <Text style={frame.cardHeading}>{group.name}</Text>
        {/* 모두가 끊기지 않고 이어 온 날과, 오늘 몇 명이 읽었는지를 먼저 보여 줍니다. */}
        <View style={styles.summary}>
          <BigLamp size={96} lit={together > 0} quiet />
          <Text style={[styles.together, { color: tint.mainDeep }]}>{all > 1 ? `함께 ${together}일` : '친구를 초대해 보세요'}</Text>
          <Text style={frame.body}>{all < 2 ? '둘 이상이 되면 함께 이어 온 날을 셉니다.' : read === all ? `오늘 ${all}명 모두 읽었어요` : `오늘 ${all}명 중 ${read}명이 읽었어요`}</Text>
        </View>
        {[...group.members].sort((first, second) => streakNow(second, today) - streakNow(first, today)).map(member => {
          const done = readToday(member, today), streak = streakNow(member, today);
          return <View key={member.id} style={styles.member}>
            <Lamp size={32} lit={done} />
            <View style={styles.who}>
              <Text numberOfLines={1} style={styles.name}>{member.nickname}{member.me ? ' (나)' : ''}</Text>
              <Text style={frame.small}>{done ? `${streak}일 연속 · 오늘 ${member.today}절` : '아직 안 읽었어요'}</Text>
            </View>
            {removing && !member.me ? <Pressable accessibilityRole="button" accessibilityLabel={`${member.nickname} 내보내기`} style={styles.textButton}
              onPress={() => setLeaving({ group: group.id, member })}><Text style={frame.small}>내보내기</Text></Pressable>
              : !done && !member.me && <Raised radius={14} depth={4} accessibilityLabel={`${member.nickname} 님에게 같이 읽자고 보내기`} faceStyle={styles.nudge}
                onPress={() => { Share.share({ message: nudgeText(member.nickname, group.name) }).catch(() => {}); }}>
                <Text style={[styles.nudgeText, { color: tint.mainDeep }]}>같이 읽어요</Text>
              </Raised>}
          </View>;
        })}
        <Text style={frame.small}>초대 코드 {group.code}</Text>
        <BigButton quiet label="초대 코드 보내기" onPress={() => { Share.share({ message: `업바이블에서 성경을 함께 읽어요.\n${group.name}\n초대 코드: ${group.code}\nhttps://apps.apple.com/kr/app/id6837369014` }).catch(() => {}); }} />
        {leaving?.group === group.id ? <View style={styles.line}>
          <Text style={frame.notice}>{leaving.member ? `${leaving.member.nickname} 님을 내보낼까요? 이 방에 다시 들어올 수 없습니다.` : '이 방에서 나갈까요?'}</Text>
          <View style={styles.pair}>
            <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setLeaving(null)}><Text style={frame.body}>취소</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={busy} style={styles.textButton} onPress={() => { const target = leaving; setLeaving(null); if (client) void run(() => leaveGroup(client, target.group, target.member?.id)); }}><Text style={styles.name}>{leaving.member ? '내보내기' : '나가기'}</Text></Pressable>
          </View>
        </View> : <View style={[styles.pair, styles.leave]}>
          <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setLeaving({ group: group.id })}><Text style={frame.small}>방 나가기</Text></Pressable>
          {owning && <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setManaging(removing ? null : group.id)}><Text style={frame.small}>{removing ? '내보내기 닫기' : '사람 내보내기'}</Text></Pressable>}
        </View>}
      </View>;
    })}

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
  group: { marginTop: 8, marginBottom: 8 }, leave: { marginBottom: -16, justifyContent: 'center' },
  summary: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  together: { fontSize: 22, lineHeight: 30, fontWeight: '800' },
  member: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }, who: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 14, lineHeight: 21, fontWeight: '700', color: colors.navy }, pair: { flexDirection: 'row' },
  nudge: { minHeight: 36, paddingHorizontal: 16 }, nudgeText: { fontSize: 13, fontWeight: '700' },
  textButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
});
