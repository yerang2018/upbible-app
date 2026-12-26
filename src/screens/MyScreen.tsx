import { useAppearance } from '../state/Appearance';
import { Pressable } from '../components/Touch';
import { AppText as Text } from '../components/AppText';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LineIcon } from '../components/LineIcon';
import { Segmented } from '../components/Segmented';
import { TabBarSpace, useTabSpace } from '../components/TabBarSpace';
import { YearPlanCard } from '../components/YearPlanCard';
import { features } from '../config/features';
import { bible } from '../data/bible';
import { isInReadingScope } from '../data/reading-scope';
import { reference } from '../domain/bible-model';
import type { Verse } from '../domain/bible-model';
import type { VerseComment } from '../domain/reader-preferences';
import { dateKeyOf, todayHomeCount } from '../domain/reading-log';
import { useAppLock } from '../state/AppLock';
import { useReader } from '../state/ReaderState';
import { useToday } from '../state/useToday';
import { colors } from '../theme';

type Category = 'saved' | 'liked' | 'comments';
type Row = { kind: 'verse'; verse: Verse } | { kind: 'comment'; verse: Verse; comment: VerseComment };

const filters: readonly { category: Category; label: string }[] = [
  { category: 'saved', label: '저장' },
  { category: 'liked', label: '좋아요' },
  { category: 'comments', label: '메모' },
];

const emptyMessages: Record<Category, string> = {
  saved: '저장한 말씀이 아직 없습니다.',
  liked: '좋아요한 말씀이 아직 없습니다.',
  comments: '남긴 메모가 아직 없습니다.',
};

function timeLabel(time: number) {
  const date = new Date(time);
  if (dateKeyOf(date) === dateKeyOf(new Date())) {
    return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export default function MyScreen() {
  const reader = useReader();
  const { background } = useAppearance();
  const today = useToday();
  const lock = useAppLock();
  const extras = [
    ...(lock.available ? [{ href: '/lock' as const, label: '쇼츠 잠금', note: lock.state.enabled ? '켜짐' : '말씀 먼저, 쇼츠는 나중에' }] : []),
    ...(features.groups ? [{ href: '/groups' as const, label: '함께 통독', note: '친구, 소그룹과 진도 나누기' }] : []),
    ...(features.premium ? [{ href: '/plus' as const, label: '업바이블 플러스', note: '듣기와 꾸민 위젯' }] : []),
  ];
  const [category, setCategory] = useState<Category>('saved');
  const counts: Record<Category, number> = {
    saved: reader.bookmarks.filter(isInReadingScope).length, liked: reader.likes.filter(isInReadingScope).length, comments: reader.comments.length,
  };
  // 메모는 최신순으로 모으고, 누르면 그 구절이 읽기 탭에 열립니다.
  const rows = useMemo<Row[]>(() => {
    if (category === 'comments') {
      return [...reader.comments]
        .filter(comment => isInReadingScope(comment.verseId))
        .sort((first, second) => second.createdAt - first.createdAt)
        .flatMap(comment => {
          const verse = bible.find(comment.verseId);
          return verse ? [{ kind: 'comment' as const, verse, comment }] : [];
        });
    }
    const ids = (category === 'saved' ? reader.bookmarks : reader.likes).filter(isInReadingScope);
    return ids.reverse().flatMap(id => {
      const verse = bible.find(id);
      return verse ? [{ kind: 'verse' as const, verse }] : [];
    });
  }, [category, reader.comments, reader.bookmarks, reader.likes]);

  const openId = (id: string) => { reader.setPosition(id); router.navigate('/read'); };
  const open = (verse: Verse) => openId(verse.id);
  const tabSpace = useTabSpace() ?? 0;
  const homeCount = todayHomeCount(reader.readingLog, today);

  const listHeader = <View>
    <YearPlanCard today={today} onRead={openId} />
    {extras.length > 0 && <View style={styles.group}>
      {extras.map((item, index) => <Link key={item.href} href={item.href} asChild>
        <Pressable feel="firm" accessibilityRole="button" style={index > 0 ? styles.nextExtra : styles.extra}>
          <Text style={styles.extraLabel}>{item.label}</Text>
          <Text style={styles.extraNote} numberOfLines={1}>{item.note}</Text>
          <LineIcon name="forward" size={12} color={colors.faint} />
        </Pressable>
      </Link>)}
    </View>}
    <View style={styles.summary}>
      <Text style={styles.summaryText}>홈에서 오늘 본 말씀 <Text style={styles.summaryStrong}>{homeCount}절</Text></Text>
      <Text style={styles.summaryText}>연속 <Text style={styles.summaryStrong}>{reader.streak}일</Text></Text>
    </View>
    <Segmented value={category} onChange={setCategory} options={filters.map(filter => ({
      id: filter.category, label: filter.label, count: counts[filter.category],
      hint: `${filter.label}한 말씀 ${counts[filter.category]}개 보기` }))} />
  </View>;
  const listFooter = <View style={styles.footer}>
    {([{ href: '/privacy', label: '개인정보' }, { href: '/support', label: '문의' }, { href: '/licenses', label: '라이선스' }] as const).map(item =>
      <Link key={item.href} href={item.href} asChild>
        <Pressable feel="firm" accessibilityRole="link" style={styles.footerLink}>
          <Text style={styles.footerText}>{item.label}</Text>
        </Pressable>
      </Link>)}
  </View>;

  return <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: background }]}>
    <TabBarSpace />
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>내 말씀</Text>
      <View style={styles.headerActions}>
        <Link href="/account" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="내 계정 열기" style={styles.headerAction}>
            <LineIcon name="account" size={24} />
          </Pressable>
        </Link>
        <Link href="/settings" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="설정 열기" style={styles.headerAction}>
            <LineIcon name="settings" size={24} />
          </Pressable>
        </Link>
      </View>
    </View>

    {!reader.ready
      ? <View style={styles.loading}><ActivityIndicator color={colors.navy} /></View>
      : <FlatList
        style={styles.listViewport}
        data={rows}
        keyExtractor={item => item.kind === 'comment' ? item.comment.id : item.verse.id}
        contentInsetAdjustmentBehavior="never"
        // 아이폰의 아래 탭은 화면 위에 떠 있어서, 그 높이만큼 더 내려가야 맨 아래 줄이 가려지지 않습니다.
        contentContainerStyle={[styles.list, { paddingBottom: tabSpace }]}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<View style={styles.empty}>
          <Text style={styles.emptyTitle}>{emptyMessages[category]}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/read')} style={styles.emptyAction}>
            <Text style={styles.emptyActionText}>말씀 읽으러 가기</Text>
          </Pressable>
        </View>}
        renderItem={({ item }) => item.kind === 'comment'
          ? <View style={styles.row}>
            <Pressable feel="firm" style={styles.rowBody} accessibilityRole="button"
              accessibilityLabel={`${reference(item.verse)} 메모 ${item.comment.text} 읽기`}
              onPress={() => open(item.verse)}>
              <View style={styles.commentHead}>
                <Text style={styles.reference}>{reference(item.verse)}</Text>
                <Text style={styles.commentTime}>{timeLabel(item.comment.createdAt)}</Text>
              </View>
              <Text style={styles.commentText}>{item.comment.text}</Text>
              <Text style={styles.verse} numberOfLines={2}>{item.verse.text}</Text>
            </Pressable>
            <Pressable style={styles.remove} accessibilityRole="button"
              accessibilityLabel={`${reference(item.verse)} 메모 삭제`}
              onPress={() => reader.deleteComment(item.comment.id)}>
              <Text style={styles.removeText}>삭제</Text>
            </Pressable>
          </View>
          : <View style={styles.row}>
            <Pressable feel="firm" style={styles.rowBody} accessibilityRole="button" accessibilityLabel={`${reference(item.verse)} 읽기`}
              onPress={() => open(item.verse)}>
              <Text style={styles.reference}>{reference(item.verse)}</Text>
              <Text style={styles.verse}>{item.verse.text}</Text>
            </Pressable>
            <Pressable style={styles.remove} accessibilityRole="button"
              accessibilityLabel={`${reference(item.verse)} ${category === 'saved' ? '저장' : '좋아요'} 취소`}
              haptic="light" onPress={() => category === 'saved' ? reader.toggleBookmark(item.verse.id) : reader.toggleLike(item.verse.id)}>
              <LineIcon name={category === 'saved' ? 'bookmark' : 'heart'} size={19} filled />
            </Pressable>
          </View>}
      />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 8 },
  title: { fontSize: 28, fontWeight: '700', color: colors.navy },
  // 누르는 자리(44)는 넓게 두고, 눈에 보이는 아이콘 끝을 오른쪽 여백 24에 맞춥니다.
  headerActions: { flexDirection: 'row', alignItems: 'center', right: -10 },
  headerAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  // 테두리 대신 옅은 바탕 한 덩어리 안에 줄을 나눠 담습니다.
  group: { borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.fill, paddingHorizontal: 16, marginBottom: 24 },
  extra: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Link로 감싼 버튼은 스타일 하나만 받으므로, 구분선이 있는 줄은 따로 둡니다.
  nextExtra: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  extraLabel: { color: colors.navy, fontSize: 15, fontWeight: '600' },
  extraNote: { flex: 1, color: colors.muted, fontSize: 13, textAlign: 'right' },
  summary: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, paddingBottom: 8 },
  summaryText: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  summaryStrong: { color: colors.navy, fontWeight: '700' },
  listViewport: { flex: 1 },
  list: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 16 },
  rowBody: { flex: 1, gap: 8 },
  commentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  reference: { color: colors.navy, fontSize: 13, fontWeight: '700', lineHeight: 19 },
  commentTime: { color: colors.faint, fontSize: 12 },
  commentText: { color: colors.navy, fontSize: 15, lineHeight: 23 },
  verse: { color: colors.muted, fontSize: 15, lineHeight: 25 },
  // 누르는 자리(44)는 넓게 두고, 보이는 하트는 오른쪽 끝과 책 이름 줄에 맞춥니다.
  remove: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', right: -12, top: -12 },
  removeText: { color: colors.muted, fontSize: 12 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flexGrow: 1, minHeight: 180, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  emptyTitle: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  emptyAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.fill },
  emptyActionText: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 16, paddingBottom: 16 },
  footerLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  footerText: { color: colors.faint, fontSize: 12 },
});
