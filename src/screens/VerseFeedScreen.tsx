import { useAppearance } from '../state/Appearance';
import { Pressable } from '../components/Touch';
import { AppText as Text } from '../components/AppText';
import { Link, router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, ScrollView, StyleSheet, View, } from 'react-native';
import type { FlatListProps, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BibleLocationSheet } from '../components/BibleLocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { FontSizeControl } from '../components/FontSizeControl';
import { LineIcon } from '../components/LineIcon';
import { ListeningSheet } from '../components/ListeningOptions';
import { ShareVerseSheet } from '../components/ShareVerseSheet';
import { VerseStory } from '../components/VerseStory';
import { features } from '../config/features';
import { attribution, bible } from '../data/bible';
import { feedPositionOf, feedVerses } from '../data/reading-scope';
import { topics } from '../data/topics';
import { versesLeft } from '../domain/app-lock';
import { reference } from '../domain/bible-model';
import type { Verse } from '../domain/bible-model';
import { shuffled } from '../domain/feed-order';
import { nextSpeed, speedLabel, voiceOf } from '../domain/listening';
import { fontSizes } from '../domain/reader-preferences';
import type { FontLevel } from '../domain/reader-preferences';
import { planStatus } from '../domain/year-plan';
import { useAppLock } from '../state/AppLock';
import { usePremium } from '../state/Premium';
import { useReader } from '../state/ReaderState';
import { useListening } from '../state/useListening';
import { useToday } from '../state/useToday';
import { colors } from '../theme';

const viewabilityConfig = { itemVisiblePercentThreshold: 70, minimumViewTime: 120 };
type ViewabilityEvent = Parameters<NonNullable<FlatListProps<Verse>['onViewableItemsChanged']>>[0];
type FeedMode = 'home' | 'read';
// 이만큼 머문 절만 읽은 것으로 셉니다. 빠르게 넘긴 절은 세지 않습니다.
const readDelay = 600;
// 홈의 랜덤 순서는 앱을 켤 때마다 새로 섞고, 켜 둔 동안에는 유지해 방금 본 말씀으로 되돌아갈 수 있습니다.
// 처음에는 주제별 말씀을 모은 '추천'을 보여 주고, '전체'를 고르면 성경 66권에서 섞습니다.
const homeFilters = [{ id: 'best', name: '추천' }, ...topics.map(({ id, name }) => ({ id: id as string, name })), { id: 'all', name: '전체' }];
const homeOrders = new Map<string, Verse[]>();
function homeVersesOf(filter: string) {
  const saved = homeOrders.get(filter);
  if (saved) return saved;
  const ids = new Set(topics.filter(topic => filter === 'best' || topic.id === filter).flatMap(topic => topic.verses));
  const order = shuffled(filter === 'all' ? feedVerses : [...ids].flatMap(id => bible.find(id) ?? []), Date.now());
  homeOrders.set(filter, order);
  return order;
}

type PageProps = {
  item: Verse; width: number; height: number; fontLevel: FontLevel; liked: boolean; saved: boolean; commentCount: number; note: string;
  onLike: (id: string) => void; onSave: (id: string) => void;
  onChapters: (verse: Verse) => void; onShare: (verse: Verse) => void;
  onComments: (verse: Verse) => void;
  listening: boolean; onListen: ((verse: Verse) => void) | null; topInset: number;
};

const VersePage = memo(function VersePage({ item, width, height, fontLevel, liked, saved, commentCount, note,
  onLike, onSave, onChapters, onShare, onComments, listening, onListen, topInset }: PageProps) {
  const { background } = useAppearance();
  const { reduceMotion } = useAppearance();
  const [pop] = useState(() => new Animated.Value(0));
  useEffect(() => () => pop.stopAnimation(), [pop]);
  const like = () => {
    onLike(item.id);
    pop.stopAnimation(); pop.setValue(0);
    if (!reduceMotion) Animated.sequence([
      Animated.spring(pop, { toValue: 1, stiffness: 280, damping: 12, useNativeDriver: true }),
      Animated.delay(180), Animated.timing(pop, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  };
  const circleSize = 48;
  const actionGap = 6;
  const railBottom = 12;
  // 구절 길이나 화면 크기에 따라 선택한 글자 크기를 변경하지 않습니다.
  const fontSize = fontSizes[fontLevel];

  return <View style={[styles.page, { width, height, backgroundColor: background }]}>
    <VerseStory text={item.text} label={reference(item)} width={width} height={height}
      fontSize={fontSize} onDoubleTap={like} topInset={topInset} />

    <View style={[styles.actionRail, { bottom: railBottom, gap: actionGap }]}>
      {onListen && <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={listening ? '듣기 멈추기' : `${reference(item)}부터 듣기`}
        accessibilityState={{ selected: listening }} onPress={() => onListen(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name={listening ? 'pause' : 'sound'} size={28} filled={listening} /></View>
        <Text style={styles.actionLabel}>{listening ? '멈추기' : '듣기'}</Text>
      </Pressable>}
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} ${liked ? '좋아요 취소' : '좋아요'}`}
        accessibilityState={{ selected: liked }} onPress={() => like()}>
        <Animated.View style={[styles.actionCircle, { width: circleSize, height: circleSize, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }] }]}><LineIcon name="heart" size={28} filled={liked} /></Animated.View>
        <Text style={styles.actionLabel}>좋아요</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} 메모 ${commentCount}개`} onPress={() => onComments(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name="comment" size={28} /></View>
        <Text style={styles.actionLabel}>{commentCount ? `메모 ${commentCount}` : '메모'}</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} ${saved ? '저장 취소' : '저장'}`}
        accessibilityState={{ selected: saved }} onPress={() => onSave(item.id)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name="bookmark" size={28} filled={saved} /></View>
        <Text style={styles.actionLabel}>{saved ? '저장됨' : '저장'}</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} 공유`} onPress={() => onShare(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name="share" size={28} /></View>
        <Text style={styles.actionLabel}>공유</Text>
      </Pressable>
    </View>

    <View style={styles.metadata}>
      <Pressable style={styles.bookRow} accessibilityRole="button"
        accessibilityLabel={`${item.bookName} ${item.chapter}장. 책·장·절 선택`} onPress={() => onChapters(item)}>
        <View style={styles.bookAvatar}><LineIcon name="book" size={21} /></View>
        <View style={styles.bookDetails}>
          <View style={styles.bookNameRow}>
            <Text style={styles.bookName}>{item.bookName}</Text><LineIcon name="chevron" size={16} />
          </View>
          <Text style={styles.verseAddress}>{item.chapter}장 {item.verse}절{note ? ` · ${note}` : ''}</Text>
        </View>
      </Pressable>
      <Link href="/licenses" asChild>
        <Pressable accessibilityRole="link" hitSlop={8} style={styles.sourceLink}>
          <Text style={styles.source}>{attribution}</Text>
        </Pressable>
      </Link>
    </View>
  </View>;
});

type Sheet = 'location' | 'search' | 'listening' | null;

export default function VerseFeedScreen({ mode }: { mode: FeedMode }) {
  const reader = useReader();
  const { background } = useAppearance();
  const { setPosition, toggleLike, toggleBookmark, fontLevel, likes, bookmarks, ready, recordRead, recordHome, plan } = reader;
  const today = useToday();
  const premium = usePremium();
  const lock = useAppLock();
  const { count: countForLock } = lock;
  const [filter, setFilter] = useState('best');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [sheetVerse, setSheetVerse] = useState<Verse | null>(null);
  const [shareVerse, setShareVerse] = useState<Verse | null>(null);
  const [commentVerse, setCommentVerse] = useState<Verse | null>(null);
  const [homeIndex, setHomeIndex] = useState(0);
  const list = useRef<FlatList<Verse>>(null);
  const visibleId = useRef<string | null>(null);
  const focused = useRef(false);
  const readTimer = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);

  const verses = mode === 'read' ? feedVerses : homeVersesOf(filter);
  const position = mode === 'read' ? feedPositionOf(reader.position) : homeIndex;
  const current = verses[position] ?? feedVerses[0];
  const currentId = current.id;
  const activeVerse = sheetVerse ?? current;
  // 통독 중이면 읽기 화면에 오늘 분량을 함께 보여 줍니다.
  const status = mode === 'read' && plan ? planStatus(plan, today, feedVerses.length) : null;
  const note = status?.phase === 'active' ? `오늘 ${status.todayRead}/${status.todayGoal}절` : '';

  const cancelRead = useCallback(() => {
    if (readTimer.current) clearTimeout(readTimer.current.timer);
    readTimer.current = null;
  }, []);
  const scheduleRead = useCallback((id: string) => {
    if (readTimer.current?.id === id) return;
    cancelRead();
    readTimer.current = { id, timer: setTimeout(() => {
      readTimer.current = null;
      if (mode === 'read') recordRead(id); else recordHome(id);
      countForLock(id);
    }, readDelay) };
  }, [cancelRead, mode, recordRead, recordHome, countForLock]);

  // 읽던 위치는 '읽기'에서만 바뀝니다. 홈에서 랜덤 말씀을 봐도 그대로입니다.
  const applyVisible = useCallback((verse: Verse) => {
    visibleId.current = verse.id;
    if (mode === 'read') setPosition(verse.id);
    scheduleRead(verse.id);
  }, [mode, setPosition, scheduleRead]);

  const listening = useListening(useCallback(id => {
    const index = feedPositionOf(id) + 1;
    const verse = feedVerses[index];
    if (!verse || !focused.current) return null;
    applyVisible(verse);
    list.current?.scrollToIndex({ index, animated: true });
    return verse;
  }, [applyVisible]));
  const { play, stop, follow, playing } = listening;
  const listenVoice = voiceOf(listening.voice);
  const listenNotice = listening.error ? '소리를 내지 못했습니다. 잠시 뒤 다시 눌러 주세요.'
    : listening.loading ? '소리를 준비하고 있어요…'
    : listening.fallback ? '녹음된 목소리를 불러오지 못해 기본 목소리로 읽고 있어요.' : '';
  useFocusEffect(useCallback(() => stop, [stop]));
  const onListen = useCallback((verse: Verse) => {
    if (playing) stop();
    else if (premium.active) play(verse);
    else router.push('/plus');
  }, [playing, premium.active, play, stop]);

  const chooseFilter = (next: string) => {
    if (next === filter) return;
    cancelRead();
    visibleId.current = null;
    setHomeIndex(0); setFilter(next);
  };

  // MY나 홈에서 고른 구절도 읽기 탭이 열리는 순간 정확히 맞춥니다.
  useFocusEffect(useCallback(() => {
    focused.current = true;
    if (mode === 'read' && ready && size.height && visibleId.current !== reader.position) {
      visibleId.current = reader.position;
      list.current?.scrollToIndex({ index: feedPositionOf(reader.position), animated: false });
    }
    // 화면을 처음 열었거나 다른 탭에 다녀와 그대로 보고 있는 절도 셉니다.
    if (ready && size.height) {
      visibleId.current ??= currentId;
      scheduleRead(visibleId.current);
    }
    return () => { focused.current = false; };
  }, [mode, ready, reader.position, currentId, size.height, scheduleRead]));
  useFocusEffect(useCallback(() => cancelRead, [cancelRead]));

  // 홈에서 장·절을 고르면 읽기 탭의 그 자리로 이동합니다.
  const jump = useCallback((id: string) => {
    setSheet(null);
    if (mode === 'home') { setPosition(id); router.navigate('/read'); return; }
    visibleId.current = id;
    setPosition(id);
    scheduleRead(id);
    const verse = bible.find(id);
    if (verse) follow(verse);
    list.current?.scrollToIndex({ index: feedPositionOf(id), animated: false });
  }, [mode, setPosition, scheduleRead, follow]);

  const onPageSettled = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!focused.current || !size.height) return;
    const index = Math.max(0, Math.min(verses.length - 1,
      Math.round(event.nativeEvent.contentOffset.y / size.height)));
    const verse = verses[index];
    if (verse) { applyVisible(verse); if (mode === 'home') setHomeIndex(index); else follow(verse); }
  }, [mode, applyVisible, follow, size.height, verses]);

  // 목록이 유지되는 동안 같은 콜백을 사용하여 개발 중 새로고침에도 넘김을 유지합니다.
  const [onVisibleChanged] = useState<NonNullable<FlatListProps<Verse>['onViewableItemsChanged']>>(() =>
    ({ viewableItems }: ViewabilityEvent) => {
      if (!focused.current) return;
      const visible = viewableItems.find(item => item.isViewable);
      if (visible) applyVisible(visible.item);
    });

  const openChapters = useCallback((verse: Verse) => { setSheetVerse(verse); setSheet('location'); }, []);

  const renderItem = useCallback<NonNullable<FlatListProps<Verse>['renderItem']>>(({ item }) =>
    <VersePage key={`${item.id}:${fontLevel}`} item={item} width={size.width} height={size.height}
      fontLevel={fontLevel} liked={likes.includes(item.id)} saved={bookmarks.includes(item.id)}
      note={note} listening={playing} topInset={mode === 'home' ? 50 : 0} onListen={mode === 'read' && features.premium ? onListen : null}
      commentCount={reader.comments.filter(comment => comment.verseId === item.id).length} onComments={setCommentVerse}
      onLike={toggleLike} onSave={toggleBookmark}
      onChapters={openChapters} onShare={setShareVerse} />,
  [mode, playing, onListen, note, fontLevel, likes, bookmarks, reader.comments, size.width, size.height, toggleLike, toggleBookmark, openChapters]);

  return <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: background }]}>
    {reader.storageError && <Text role="alert" style={styles.storageError}>읽기 기록을 저장하지 못했습니다. 앱을 다시 열어 주세요.</Text>}
    <View style={styles.feed} onLayout={event => {
      const { width, height } = event.nativeEvent.layout;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    }}>
      {!ready || size.height === 0 ? <ActivityIndicator color={colors.navy} style={styles.loading} />
        : <FlatList key={`${size.width}:${size.height}:${mode === 'home' ? filter : ''}`} ref={list} data={verses}
          keyExtractor={item => item.id} renderItem={renderItem} initialScrollIndex={position}
          getItemLayout={(_, index) => ({ index, length: size.height, offset: size.height * index })}
          pagingEnabled snapToInterval={size.height} disableIntervalMomentum decelerationRate="fast"
          showsVerticalScrollIndicator={false} initialNumToRender={2} windowSize={3} maxToRenderPerBatch={3}
          onMomentumScrollEnd={onPageSettled} viewabilityConfig={viewabilityConfig} onViewableItemsChanged={onVisibleChanged}
          onScrollToIndexFailed={({ index }) => list.current?.scrollToOffset({ offset: index * size.height, animated: false })}
        />}
      {ready && size.height > 0 && <View pointerEvents="none" style={styles.progressTrack}
        accessibilityRole="progressbar" accessibilityLabel={`${current.bookName} ${current.chapter}장 읽기 진행`}
        accessibilityValue={{ min: 1, max: current.chapterLength, now: current.verse }}>
        <View style={[styles.progressFill, { width: `${current.verse / current.chapterLength * 100}%` }]} />
      </View>}
      <View style={styles.feedHeader}>
        <FontSizeControl />
        <Pressable accessibilityRole="button" accessibilityLabel="성경 검색"
          onPress={() => setSheet('search')} style={styles.searchControl}>
          <LineIcon name="search" size={18} />
          <Text style={styles.searchLabel}>성경 검색</Text>
        </Pressable>
      </View>
      {mode === 'home' && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterRow}>
        {homeFilters.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name} 말씀 보기`}
          accessibilityState={{ selected: item.id === filter }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => chooseFilter(item.id)}
          style={[styles.filter, item.id === filter && styles.activeFilter]}>
          <Text style={[styles.filterText, item.id === filter && styles.activeFilterText]}>{item.name}</Text>
        </Pressable>)}
      </ScrollView>}
      {lock.available && lock.state.enabled && <Pressable accessibilityRole="button" onPress={() => router.push('/lock')} style={styles.lockNote}>
        <Text style={styles.lockText}>{lock.open ? '고른 앱이 열려 있어요' : `${versesLeft(lock.state)}절 더 읽으면 앱이 열려요`}</Text>
      </Pressable>}
      {/* 듣는 동안에만, 본문을 가리지 않는 위쪽 빈 줄에 목소리와 속도를 보여 줍니다. */}
      {(playing || listenNotice !== '') && <View style={styles.listenBar}>
        {playing && <Pressable accessibilityRole="button" accessibilityLabel={`듣기 목소리 ${listenVoice.name}. 목소리와 속도 바꾸기`}
          hitSlop={{ top: 8, bottom: 8 }} onPress={() => setSheet('listening')} style={styles.listenChip}>
          <Text style={styles.listenChipText}>{listenVoice.name}{listenVoice.recorded ? ' · AI' : ''}</Text>
        </Pressable>}
        {playing && <Pressable accessibilityRole="button" accessibilityLabel={`듣기 속도 ${speedLabel(listening.speed)}. 누르면 빨라집니다`}
          hitSlop={{ top: 8, bottom: 8 }} onPress={() => listening.setSpeed(nextSpeed(listening.speed))} style={styles.listenChip}>
          <Text style={styles.listenChipText}>{speedLabel(listening.speed)}</Text>
        </Pressable>}
        {listenNotice !== '' && <Text role={listening.loading ? undefined : 'alert'} style={styles.listenNotice}>{listenNotice}</Text>}
      </View>}
    </View>

    {sheet === 'location' && <BibleLocationSheet current={activeVerse} verses={feedVerses}
      scopeNote="구약·신약 66권의 모든 장과 절을 선택할 수 있습니다."
      onClose={() => setSheet(null)} onSelect={id => {
        jump(id);
      }} />}

    {sheet === 'search' && <BibleLocationSheet current={current} verses={feedVerses} searchable
      onClose={() => setSheet(null)} onSelect={id => jump(id)} />}

    {sheet === 'listening' && <ListeningSheet voice={listening.voice} speed={listening.speed}
      onVoice={listening.setVoice} onSpeed={listening.setSpeed} onClose={() => setSheet(null)} />}

    <ShareVerseSheet verse={shareVerse} onClose={() => setShareVerse(null)} />
    <CommentsSheet verse={commentVerse} onClose={() => setCommentVerse(null)} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  feed: { flex: 1 },
  loading: { flex: 1 },
  page: { backgroundColor: colors.paper },
  feedHeader: { position: 'absolute', top: 28, left: 18, right: 18, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  searchControl: { flexDirection: 'row', gap: 6, minHeight: 48, paddingHorizontal: 16, paddingVertical: 7,
    alignItems: 'center', justifyContent: 'center', borderRadius: 14,
    backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1 },
  searchLabel: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  filters: { position: 'absolute', top: 88, left: 0, right: 0, zIndex: 5, flexGrow: 0 },
  filterRow: { paddingHorizontal: 18, gap: 6 },
  filter: { minHeight: 32, paddingHorizontal: 13, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  activeFilter: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  activeFilterText: { color: colors.paper },
  lockNote: { position: 'absolute', left: 24, bottom: 112, zIndex: 5, minHeight: 36, paddingHorizontal: 13, borderRadius: 18, justifyContent: 'center', backgroundColor: colors.navy },
  lockText: { color: colors.paper, fontSize: 12, fontWeight: '600' },
  listenBar: { position: 'absolute', top: 80, left: 18, right: 18, zIndex: 5, minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6 },
  listenChip: { minHeight: 32, paddingHorizontal: 13, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  listenChipText: { color: colors.navy, fontSize: 13, fontWeight: '600' },
  listenNotice: { flex: 1, marginLeft: 4, color: colors.navy, fontSize: 12, lineHeight: 16 },
  actionRail: { position: 'absolute', right: 12, alignItems: 'center' },
  action: { alignItems: 'center', width: 60, minHeight: 68, gap: 0 },
  actionCircle: { alignItems: 'center', justifyContent: 'center' },
  actionLabel: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  metadata: { position: 'absolute', left: 24, right: 84, bottom: 21 },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  bookAvatar: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  bookDetails: { gap: 6 },
  bookNameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  bookName: { color: colors.navy, fontSize: 17, fontWeight: '600' },
  verseAddress: { color: colors.muted, fontSize: 11 },
  sourceLink: { alignSelf: 'flex-start', marginTop: 12, paddingVertical: 5 },
  source: { color: colors.faint, fontSize: 9 },
  progressTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: colors.line, zIndex: 4 },
  progressFill: { height: 2, backgroundColor: colors.navy },
  storageError: { color: colors.navy, fontSize: 11, paddingHorizontal: 24, paddingVertical: 8 },
});
