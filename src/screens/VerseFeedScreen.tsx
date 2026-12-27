import { useAppearance } from '../state/Appearance';
import { Pressable } from '../components/Touch';
import { AppText as Text } from '../components/AppText';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, FlatList, Platform, ScrollView, StyleSheet, View, } from 'react-native';
import type { FlatListProps, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BibleLocationSheet } from '../components/BibleLocationSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { FontSizeControl } from '../components/FontSizeControl';
import { Glass } from '../components/Glass';
import { LineIcon } from '../components/LineIcon';
import { ListeningSheet } from '../components/ListeningOptions';
import { SoundBars } from '../components/Motion';
import { Pill } from '../components/Pill';
import { ReadingClock } from '../components/ReadingClock';
import { ShareVerseSheet } from '../components/ShareVerseSheet';
import { TabBarSpace, useTabSpace } from '../components/TabBarSpace';
import { VerseStory } from '../components/VerseStory';
import { bible } from '../data/bible';
import { feedPositionOf, feedVerses } from '../data/reading-scope';
import { topics } from '../data/topics';
import { versesLeft } from '../domain/app-lock';
import { reference } from '../domain/bible-model';
import type { Verse } from '../domain/bible-model';
import { shuffled } from '../domain/feed-order';
import { nextSpeed, speedLabel, voiceOf } from '../domain/listening';
import { fontSizes } from '../domain/reader-preferences';
import type { FontLevel } from '../domain/reader-preferences';
import { isDone, streakOf } from '../domain/daily-reading';
import { planStatus } from '../domain/year-plan';
import { useAppLock } from '../state/AppLock';
import { usePremium } from '../state/Premium';
import { useReader } from '../state/ReaderState';
import { haptic } from '../services/haptics';
import { useDailyReading } from '../state/DailyReading';
import { useListening } from '../state/useListening';
import { useToday } from '../state/useToday';
import { colors, motion } from '../theme';

const viewabilityConfig = { itemVisiblePercentThreshold: 70, minimumViewTime: 120 };
type ViewabilityEvent = Parameters<NonNullable<FlatListProps<Verse>['onViewableItemsChanged']>>[0];
type FeedMode = 'home' | 'read';
// 이만큼 머문 절만 읽은 것으로 셉니다. 빠르게 넘긴 절은 세지 않습니다.
const readDelay = 600;
const cheerText = '오늘 분량을 다 읽었습니다';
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
  item: Verse; width: number; height: number; fontLevel: FontLevel; liked: boolean; saved: boolean; commentCount: number;
  onLike: (id: string) => void; onSave: (id: string) => void;
  onChapters: (verse: Verse) => void; onShare: (verse: Verse) => void;
  onComments: (verse: Verse) => void;
  listening: boolean; onListen: ((verse: Verse) => void) | null; topInset: number;
  bottomInset: number; index: number; scrollY: Animated.Value | null;
};

const native = Platform.OS !== 'web';
// 목록이 새로 만들어질 때마다 그 위치에서 시작하는 넘김 값을 만듭니다.
function ScrollValue({ start, children }: { start: number; children: (value: Animated.Value) => ReactNode }) {
  const [value] = useState(() => new Animated.Value(start));
  return children(value);
}

const VersePage = memo(function VersePage({ item, width, height, fontLevel, liked, saved, commentCount,
  onLike, onSave, onChapters, onShare, onComments, listening, onListen, topInset, bottomInset, index, scrollY }: PageProps) {
  const { background, reduceMotion } = useAppearance();
  const [pop] = useState(() => new Animated.Value(0));
  const [keep] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));
  useEffect(() => () => { pop.stopAnimation(); keep.stopAnimation(); burst.stopAnimation(); }, [pop, keep, burst]);
  // 누른 아이콘이 한 번 톡 튀었다가 제자리로 돌아옵니다.
  const bounce = (value: Animated.Value) => {
    value.stopAnimation(); value.setValue(0);
    if (!reduceMotion) Animated.sequence([
      Animated.spring(value, { toValue: 1, stiffness: 420, damping: 14, mass: 0.6, useNativeDriver: native }),
      Animated.spring(value, { toValue: 0, ...motion.settle, useNativeDriver: native }),
    ]).start();
  };
  const like = (fromBody = false) => {
    onLike(item.id);
    haptic('light');
    bounce(pop);
    // 본문을 두 번 눌러 좋아요를 켰을 때만 본문 위에 하트를 크게 한 번 보여 줍니다.
    if (fromBody && !liked && !reduceMotion) {
      burst.stopAnimation(); burst.setValue(0);
      Animated.sequence([
        Animated.spring(burst, { toValue: 1, stiffness: 300, damping: 18, mass: 0.8, useNativeDriver: native }),
        Animated.delay(260),
        Animated.timing(burst, { toValue: 2, duration: motion.base, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      ]).start(() => burst.setValue(0));
    }
  };
  const save = () => { onSave(item.id); haptic('light'); bounce(keep); };
  const popScale = (value: Animated.Value) => ({ transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] }) }] });
  // 넘기는 동안 말씀이 둥근 카드로 작아지고, 다음 카드가 화면을 가득 채우며 펼쳐집니다(애플 도서 앱의 책 카드 참고).
  // 손가락을 따라 움직이므로 중간에 멈춰도 자연스럽습니다.
  const travel = scrollY && height > 0 && !reduceMotion ? scrollY.interpolate({
    inputRange: [(index - 1) * height, index * height, (index + 1) * height], outputRange: [-1, 0, 1], extrapolate: 'clamp' }) : null;
  const pageFade = travel?.interpolate({ inputRange: [-1, -0.8, 0, 0.8, 1], outputRange: [0, 0.1, 1, 0.1, 0] });
  const cardScale = travel?.interpolate({ inputRange: [-1, -0.4, 0, 0.4, 1], outputRange: [0.88, 0.9, 1, 0.9, 0.88] });
  const cardRadius = travel?.interpolate({ inputRange: [-0.4, 0, 0.4], outputRange: [36, 0, 36], extrapolate: 'clamp' });
  const circleSize = 44;
  // 구절 길이나 화면 크기에 따라 선택한 글자 크기를 변경하지 않습니다.
  const fontSize = fontSizes[fontLevel];

  return <View style={{ width, height, backgroundColor: background }}><View style={styles.behind}>
    <Animated.View style={[styles.card, { backgroundColor: background }, travel && { borderRadius: cardRadius, transform: [{ scale: cardScale! }] }]}>
    <Animated.View style={[StyleSheet.absoluteFill, travel && { opacity: pageFade }]}>
      <VerseStory text={item.text} label={reference(item)} width={width} height={height}
        fontSize={fontSize} onDoubleTap={() => like(true)} topInset={topInset} bottomInset={bottomInset} hideHint={listening} />
    </Animated.View>
    <Animated.View pointerEvents="none" style={[styles.burst, { top: topInset, bottom: bottomInset,
      opacity: burst.interpolate({ inputRange: [0, 0.4, 1, 2], outputRange: [0, 1, 1, 0] }),
      transform: [{ scale: burst.interpolate({ inputRange: [0, 1, 2], outputRange: [0.5, 1, 1.12] }) }] }]}>
      <LineIcon name="heart" size={92} filled />
    </Animated.View>

    <Animated.View style={[styles.actionRail, { bottom: bottomInset + 18 }, travel && { opacity: pageFade }]}>
      {onListen && <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={listening ? '듣기 멈추기' : `${reference(item)}부터 듣기`}
        accessibilityState={{ selected: listening }} haptic="light" onPress={() => onListen(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name={listening ? 'pause' : 'sound'} size={26} filled={listening} /></View>
        <Text style={styles.actionLabel}>{listening ? '멈추기' : '듣기'}</Text>
      </Pressable>}
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} ${liked ? '좋아요 취소' : '좋아요'}`}
        accessibilityState={{ selected: liked }} onPress={() => like()}>
        <Animated.View style={[styles.actionCircle, { width: circleSize, height: circleSize }, popScale(pop)]}><LineIcon name="heart" size={26} filled={liked} /></Animated.View>
        <Text style={styles.actionLabel}>좋아요</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} 메모 ${commentCount}개`} onPress={() => onComments(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name="comment" size={26} /></View>
        <Text style={styles.actionLabel}>{commentCount ? `메모 ${commentCount}` : '메모'}</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} ${saved ? '저장 취소' : '저장'}`}
        accessibilityState={{ selected: saved }} onPress={save}>
        <Animated.View style={[styles.actionCircle, { width: circleSize, height: circleSize }, popScale(keep)]}><LineIcon name="bookmark" size={26} filled={saved} /></Animated.View>
        <Text style={styles.actionLabel}>{saved ? '저장됨' : '저장'}</Text>
      </Pressable>
      <Pressable style={styles.action} accessibilityRole="button"
        accessibilityLabel={`${reference(item)} 공유`} onPress={() => onShare(item)}>
        <View style={[styles.actionCircle, { width: circleSize, height: circleSize }]}><LineIcon name="share" size={26} /></View>
        <Text style={styles.actionLabel}>공유</Text>
      </Pressable>
    </Animated.View>

    <Animated.View style={[styles.metadata, { bottom: bottomInset + 20 }, travel && { opacity: pageFade }]}>
      <Pressable feel="firm" style={styles.bookRow} accessibilityRole="button"
        accessibilityLabel={`${item.bookName} ${item.chapter}장. 책·장·절 선택`} onPress={() => onChapters(item)}>
        <Text style={styles.bookName}>{item.bookName} <Text style={styles.verseAddress}>{item.chapter}장 {item.verse}절</Text></Text>
        <LineIcon name="chevron" size={13} color={colors.muted} />
      </Pressable>
    </Animated.View>
    </Animated.View>
  </View></View>;
});

type Sheet = 'location' | 'search' | 'listening' | null;

export default function VerseFeedScreen({ mode }: { mode: FeedMode }) {
  const reader = useReader();
  const { background, reduceMotion } = useAppearance();
  const { setPosition, toggleLike, toggleBookmark, fontLevel, likes, bookmarks, ready, recordRead, recordHome, plan } = reader;
  const today = useToday();
  const daily = useDailyReading();
  const { record: recordDaily, cheer: cheerDaily } = daily;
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
  // 아이폰에서는 아래 탭이 화면 위에 떠 있으므로, 탭이 가리는 높이만큼 아래쪽 버튼과 본문을 올립니다.
  const tabSpace = useTabSpace();
  const [progress] = useState(() => new Animated.Value(0));
  const list = useRef<FlatList<Verse>>(null);
  const visibleId = useRef<string | null>(null);
  const focused = useRef(false);
  const dragging = useRef(false);
  const readTimer = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);

  const verses = mode === 'read' ? feedVerses : homeVersesOf(filter);
  const position = mode === 'read' ? feedPositionOf(reader.position) : homeIndex;
  const current = verses[position] ?? feedVerses[0];
  const currentId = current.id;
  const activeVerse = sheetVerse ?? current;
  const status = mode === 'read' && plan ? planStatus(plan, today, feedVerses.length) : null;

  // 오늘 목표 시간을 채우는 중이면 맨 위에 남은 시간을, 다 채웠으면 아래에 장 진도를 보여 줍니다.
  const day = daily.ready && daily.goal !== null ? daily.on(today) : null;
  const timing = mode === 'read' && day !== null && !isDone(day);
  // 시간을 막 채웠고 아직 칭찬 화면을 보기 전입니다. 넘기면 열린다고 알려 줍니다.
  const waiting = mode === 'read' && day !== null && isDone(day) && !day.today.cheered;
  const streak = day && mode === 'home' ? streakOf(day, today) : 0;

  // 1년 통독의 오늘 분량을 막 채운 순간에만 짧게 알려 줍니다. 오늘 목표를 채우는 중에는 칭찬 화면이 따로 있어 띄우지 않습니다.
  const [cheer] = useState(() => new Animated.Value(0));
  const lastRead = useRef<{ day: string; count: number } | null>(null);
  const todayRead = status?.phase === 'active' ? status.todayRead : null;
  const todayGoal = status?.todayGoal ?? 0;
  useEffect(() => {
    const before = lastRead.current;
    lastRead.current = todayRead === null ? null : { day: today, count: todayRead };
    if (!ready || todayRead === null || before?.day !== today || before.count >= todayGoal || todayRead < todayGoal || timing || !focused.current) return;
    haptic('success');
    AccessibilityInfo.announceForAccessibility(cheerText);
    Animated.sequence([
      Animated.spring(cheer, { toValue: 1, stiffness: 300, damping: 18, mass: 0.8, useNativeDriver: native }),
      Animated.delay(2200),
      Animated.timing(cheer, { toValue: 0, duration: motion.base, useNativeDriver: native }),
    ]).start();
  }, [ready, today, todayRead, todayGoal, timing, cheer]);

  const cancelRead = useCallback(() => {
    if (readTimer.current) clearTimeout(readTimer.current.timer);
    readTimer.current = null;
  }, []);
  const scheduleRead = useCallback((id: string) => {
    if (readTimer.current?.id === id) return;
    cancelRead();
    readTimer.current = { id, timer: setTimeout(() => {
      readTimer.current = null;
      if (mode === 'read') { recordRead(id); recordDaily(id); } else recordHome(id);
      countForLock(id);
    }, readDelay) };
  }, [cancelRead, mode, recordRead, recordDaily, recordHome, countForLock]);

  // 칭찬 화면은 넘기던 말씀이 제자리에 멈춘 뒤에 엽니다. 넘기는 도중에 열면 말씀이 어긋난 채로 남습니다.
  const praising = useRef<ReturnType<typeof setTimeout> | null>(null);
  const praise = useCallback(() => {
    if (!praising.current) return;
    clearTimeout(praising.current);
    praising.current = null;
    router.push('/done');
  }, []);

  // 읽던 위치는 '읽기'에서만 바뀝니다. 홈에서 랜덤 말씀을 봐도 그대로입니다.
  const applyVisible = useCallback((verse: Verse) => {
    // 손으로 넘겨 다음 말씀이 자리 잡을 때만 아주 약하게 톡 울립니다. 듣는 중에 저절로 넘어갈 때는 울리지 않습니다.
    if (dragging.current && visibleId.current !== verse.id) haptic('select');
    visibleId.current = verse.id;
    if (mode === 'read') {
      setPosition(verse.id);
      // 절을 읽는 도중에 끊지 않으려고, 시간을 채운 뒤 다음 절로 넘길 때 칭찬 화면을 엽니다.
      if (cheerDaily()) { praising.current = setTimeout(praise, 900); scheduleRead(verse.id); return true; }
    }
    scheduleRead(verse.id);
    return false;
  }, [mode, setPosition, cheerDaily, praise, scheduleRead]);

  const listening = useListening(useCallback(id => {
    const index = feedPositionOf(id) + 1;
    const verse = feedVerses[index];
    if (!verse || !focused.current) return null;
    // 듣다가 오늘 목표를 채우면 다음 절을 읽지 않고 멈춥니다.
    const ends = applyVisible(verse);
    list.current?.scrollToIndex({ index, animated: true });
    return ends ? null : verse;
  }, [applyVisible]));
  const { play, stop, follow, playing } = listening;
  const listenVoice = voiceOf(listening.voice);
  const listenNotice = listening.error ? '소리를 내지 못했습니다. 잠시 뒤 다시 눌러 주세요.'
    : listening.loading ? '소리를 준비하고 있어요…'
    : listening.fallback ? '녹음된 목소리를 불러오지 못해 기본 목소리로 읽고 있어요.' : '';
  const pillTop = playing || listenNotice !== '' ? 104 : 64;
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
    if (!focused.current || !size.height) { dragging.current = false; return; }
    const index = Math.max(0, Math.min(verses.length - 1,
      Math.round(event.nativeEvent.contentOffset.y / size.height)));
    const verse = verses[index];
    if (verse) { applyVisible(verse); if (mode === 'home') setHomeIndex(index); else follow(verse); }
    dragging.current = false;
    praise();
  }, [mode, applyVisible, follow, praise, size.height, verses]);

  // 목록이 유지되는 동안 같은 콜백을 사용하여 개발 중 새로고침에도 넘김을 유지합니다.
  const [onVisibleChanged] = useState<NonNullable<FlatListProps<Verse>['onViewableItemsChanged']>>(() =>
    ({ viewableItems }: ViewabilityEvent) => {
      if (!focused.current) return;
      const visible = viewableItems.find(item => item.isViewable);
      if (visible) applyVisible(visible.item);
    });

  const openChapters = useCallback((verse: Verse) => { setSheetVerse(verse); setSheet('location'); }, []);

  const bottomInset = tabSpace ?? 0;
  // 아직 열리지 않은 탭은 위쪽 여백을 0으로 받습니다. 앱이 켜질 때 잰 값을 함께 써서, 탭을 처음 열 때 본문이 튀지 않게 합니다.
  const insets = useSafeAreaInsets();
  const statusBar = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0);
  const renderPage = useCallback((scrollY: Animated.Value) => {
    const renderItem: NonNullable<FlatListProps<Verse>['renderItem']> = ({ item, index }) => <VersePage
      key={`${item.id}:${fontLevel}`} item={item} width={size.width} height={size.height}
      fontLevel={fontLevel} liked={likes.includes(item.id)} saved={bookmarks.includes(item.id)}
      listening={playing} topInset={mode === 'home' ? 44 : 0} bottomInset={bottomInset} index={index} scrollY={scrollY}
      onListen={mode === 'read' ? onListen : null}
      commentCount={reader.comments.filter(comment => comment.verseId === item.id).length} onComments={setCommentVerse}
      onLike={toggleLike} onSave={toggleBookmark}
      onChapters={openChapters} onShare={setShareVerse} />;
    return renderItem;
  }, [mode, playing, onListen, fontLevel, likes, bookmarks, reader.comments, size.width, size.height, bottomInset, toggleLike, toggleBookmark, openChapters]);

  // 장 안에서 얼마나 읽었는지 보여 주는 막대는 절이 바뀔 때 부드럽게 늘어납니다.
  const chapterPart = current.verse / current.chapterLength;
  useEffect(() => {
    Animated.timing(progress, { toValue: chapterPart, duration: motion.base, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [chapterPart, progress]);

  return <View style={[styles.screen, { backgroundColor: background, paddingTop: statusBar, paddingLeft: insets.left, paddingRight: insets.right }]}>
    {reader.storageError && <Text role="alert" style={styles.storageError}>읽기 기록을 저장하지 못했습니다. 앱을 다시 열어 주세요.</Text>}
    <View style={styles.feed} onLayout={event => {
      const { width, height } = event.nativeEvent.layout;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    }}>
      <TabBarSpace />
      {!ready || size.height === 0 || tabSpace === null ? <ActivityIndicator color={colors.navy} style={styles.loading} />
        : <ScrollValue key={`${size.width}:${size.height}:${mode === 'home' ? filter : ''}`} start={position * size.height}>
          {scrollY => <Animated.FlatList ref={list} data={verses}
            keyExtractor={item => item.id} renderItem={renderPage(scrollY)} initialScrollIndex={position}
            getItemLayout={(_, index) => ({ index, length: size.height, offset: size.height * index })}
            pagingEnabled snapToInterval={size.height} disableIntervalMomentum decelerationRate="fast"
            showsVerticalScrollIndicator={false} initialNumToRender={2} windowSize={3} maxToRenderPerBatch={3}
            scrollEventThrottle={16} contentInsetAdjustmentBehavior="never"
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: native })}
            onScrollBeginDrag={() => { dragging.current = true; }} onMomentumScrollEnd={onPageSettled} viewabilityConfig={viewabilityConfig} onViewableItemsChanged={onVisibleChanged}
            onScrollToIndexFailed={({ index }) => list.current?.scrollToOffset({ offset: index * size.height, animated: false })}
          />}
        </ScrollValue>}
      {timing && <ReadingClock verseId={currentId} today={today} pillTop={pillTop} />}
      {waiting && <Pill text="오늘 칸을 채웠어요! 다음 절로 넘겨 보세요" top={pillTop} />}
      {!timing && ready && size.height > 0 && tabSpace !== null && <View pointerEvents="none" style={[styles.progressTrack, { bottom: bottomInset + (bottomInset ? 6 : 0) }]}
        accessibilityRole="progressbar" accessibilityLabel={`${current.bookName} ${current.chapter}장 읽기 진행`}
        accessibilityValue={{ min: 1, max: current.chapterLength, now: current.verse }}>
        <Animated.View style={[styles.progressFill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>}
      <View style={styles.feedHeader}>
        <FontSizeControl />
        {streak > 0 && day && <Pressable feel="glass" haptic="light" accessibilityRole="button" accessibilityLabel={`${streak}일 연속. 길 열기`}
          onPress={() => router.navigate('/path')} style={[styles.streak, isDone(day) && styles.streakOn]}>
          <Text style={[styles.streakText, isDone(day) && styles.streakTextOn]}>{streak}일 연속</Text>
        </Pressable>}
        <Pressable feel="glass" haptic="light" accessibilityRole="button" accessibilityLabel="성경 검색"
          onPress={() => setSheet('search')}>
          <Glass interactive style={styles.searchControl}><LineIcon name="search" size={20} /></Glass>
        </Pressable>
      </View>
      {mode === 'home' && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterRow}>
        {homeFilters.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name} 말씀 보기`}
          accessibilityState={{ selected: item.id === filter }} hitSlop={{ top: 5, bottom: 5 }} haptic="select" onPress={() => chooseFilter(item.id)}
          style={[styles.filter, item.id === filter && styles.activeFilter]}>
          <Text style={[styles.filterText, item.id === filter && styles.activeFilterText]}>{item.name}</Text>
        </Pressable>)}
      </ScrollView>}
      {lock.available && lock.state.enabled && <Pressable accessibilityRole="button" onPress={() => router.push('/lock')} style={[styles.lockNote, { bottom: bottomInset + 112 }]}>
        <Text style={styles.lockText}>{lock.open ? '고른 앱이 열려 있어요' : `${versesLeft(lock.state)}절 더 읽으면 앱이 열려요`}</Text>
      </Pressable>}
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.cheer, { top: pillTop, opacity: cheer.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
        transform: [{ scale: reduceMotion ? 1 : cheer.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
        <LineIcon name="check" size={16} color={colors.paper} />
        <Text style={styles.cheerText}>{cheerText}</Text>
      </Animated.View>
      {/* 듣는 동안에만, 본문을 가리지 않는 위쪽 빈 줄에 목소리와 속도를 보여 줍니다. */}
      {(playing || listenNotice !== '') && <View style={styles.listenBar}>
        {playing && <Pressable accessibilityRole="button" accessibilityLabel={`듣기 목소리 ${listenVoice.name}. 목소리와 속도 바꾸기`}
          hitSlop={{ top: 8, bottom: 8 }} onPress={() => setSheet('listening')} style={styles.listenChip}>
          <SoundBars moving={!listening.loading} />
          <Text style={styles.listenChipText}>{listenVoice.name}{listenVoice.recorded ? ' (AI)' : ''}</Text>
        </Pressable>}
        {playing && <Pressable accessibilityRole="button" accessibilityLabel={`듣기 속도 ${speedLabel(listening.speed)}. 누르면 빨라집니다`}
          hitSlop={{ top: 8, bottom: 8 }} haptic="select" onPress={() => listening.setSpeed(nextSpeed(listening.speed))} style={styles.listenChip}>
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
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  feed: { flex: 1 },
  loading: { flex: 1 },
  behind: { flex: 1, backgroundColor: colors.fillStrong },
  card: { ...StyleSheet.absoluteFill, borderCurve: 'continuous', overflow: 'hidden' },
  // 위쪽 조작부: 글자 크기와 검색. 말씀 위에 떠 있으므로 유리로 만듭니다.
  // 왼쪽은 아래 장·절과 같은 24에서 시작하고, 오른쪽 검색은 아래 세로 버튼들과 가운데를 맞춥니다.
  feedHeader: { position: 'absolute', top: 8, left: 24, right: 16, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  searchControl: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  // 이어 온 날 수. 오늘 칸을 채우면 먹색으로 켜집니다.
  streak: { height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: colors.stone },
  streakOn: { backgroundColor: colors.navy },
  streakText: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  streakTextOn: { color: colors.paper },
  filters: { position: 'absolute', top: 60, left: 0, right: 0, zIndex: 5, flexGrow: 0 },
  filterRow: { paddingHorizontal: 24, gap: 8 },
  filter: { height: 34, paddingHorizontal: 16, borderRadius: 17, justifyContent: 'center', backgroundColor: colors.fill },
  activeFilter: { backgroundColor: colors.navy },
  filterText: { color: colors.muted, fontSize: 15, fontWeight: '500' },
  activeFilterText: { color: colors.paper, fontWeight: '600' },
  lockNote: { position: 'absolute', left: 24, zIndex: 5, minHeight: 36, paddingHorizontal: 16, borderRadius: 18, justifyContent: 'center', backgroundColor: colors.navy },
  lockText: { color: colors.paper, fontSize: 12, fontWeight: '600' },
  listenBar: { position: 'absolute', top: 60, left: 24, right: 16, zIndex: 5, minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cheer: { position: 'absolute', alignSelf: 'center', zIndex: 6, height: 44, paddingHorizontal: 16, borderRadius: 22,
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.navy },
  cheerText: { color: colors.paper, fontSize: 15, fontWeight: '600' },
  listenChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 34, paddingHorizontal: 16, borderRadius: 17, justifyContent: 'center', backgroundColor: colors.fill },
  listenChipText: { color: colors.navy, fontSize: 13, fontWeight: '600' },
  listenNotice: { flex: 1, color: colors.navy, fontSize: 12, lineHeight: 16 },
  burst: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  actionRail: { position: 'absolute', right: 10, alignItems: 'center', gap: 4 },
  action: { alignItems: 'center', width: 56, minHeight: 62 },
  actionCircle: { alignItems: 'center', justifyContent: 'center' },
  actionLabel: { color: colors.navy, fontSize: 11, fontWeight: '500' },
  metadata: { position: 'absolute', left: 24, right: 84, alignItems: 'flex-start' },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  bookName: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  verseAddress: { fontWeight: '400' },
  progressTrack: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: colors.line, zIndex: 4 },
  progressFill: { height: 2, backgroundColor: colors.navy },
  storageError: { color: colors.navy, fontSize: 11, paddingHorizontal: 24, paddingVertical: 8 },
});
