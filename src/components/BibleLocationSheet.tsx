import { Pressable } from './Touch';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { useMemo, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { LineIcon } from './LineIcon';
import { BigButton } from './Raised';
import { BottomSheet } from './BottomSheet';
import { Segmented, chosen, plate } from './Segmented';
import { books as bibleBooks } from '../data/bible';
import { matchesBookName } from '../domain/bible-search';
import type { Verse } from '../domain/bible-model';
import { colors } from '../theme';

const newTestamentIds = new Set(bibleBooks.slice(39).map(book => book.abbrev));
type Testament = 'old' | 'new';
const testamentOf = (id: string): Testament => newTestamentIds.has(id) ? 'new' : 'old';

type Step = 'book' | 'chapter' | 'verse';
const testaments = [{ id: 'old', label: '구약', hint: '구약 성경 선택' }, { id: 'new', label: '신약', hint: '신약 성경 선택' }] as const;

export function BibleLocationSheet({ current, verses, searchable = false, onSelect, onClose }: {
  current: Verse; verses: readonly Verse[]; scopeNote?: string; searchable?: boolean; onSelect: (id: string) => void; onClose: () => void;
}) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>(() => testamentOf(current.bookId));
  const [step, setStep] = useState<Step>('book');
  const [bookId, setBookId] = useState(current.bookId);
  const [chapter, setChapter] = useState(current.chapter);
  const [verse, setVerse] = useState(current.verse);
  const { height } = useWindowDimensions();
  // 실제로 읽을 수 있는 범위에서 선택지를 만들고, 본문 추가 후에도 같은 화면을 사용합니다.
  const books = useMemo(() => [...new Map(verses.map(item => [item.bookId, { id: item.bookId, name: item.bookName }])).values()], [verses]);
  const visibleBooks = books.filter(book => query.trim() ? matchesBookName(book.name, query) : testamentOf(book.id) === testament);
  const bookVerses = verses.filter(item => item.bookId === bookId);
  const bookName = books.find(item => item.id === bookId)?.name ?? current.bookName;
  const chapters = [...new Set(bookVerses.map(item => item.chapter))];
  const chapterVerses = bookVerses.filter(item => item.chapter === chapter);
  const selected = chapterVerses.find(item => item.verse === verse);
  const searchingBooks = searchable && step === 'book';
  const steps: { id: Step; label: string; hint: string }[] = [
    { id: 'book', label: bookName, hint: '책 선택' },
    { id: 'chapter', label: `${chapter}장`, hint: '장 선택' },
    { id: 'verse', label: `${verse}절`, hint: '절 선택' },
  ];

  return <BottomSheet visible title={searchable ? '성경 검색' : '성경 선택'} onClose={onClose}>
    {searchable && <View style={[styles.searchBox, searchFocused && styles.searchFocused]}>
      <LineIcon name="search" size={20} />
      <TextInput accessibilityLabel="성경 책 이름 또는 초성 검색"
      placeholder="예: 창세기, ㅊㅅㄱ" placeholderTextColor={colors.muted}
      value={query} onChangeText={value => { setQuery(value); setStep('book'); }}
      autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" returnKeyType="search"
      onFocus={() => { setSearchFocused(true); setStep('book'); }} onBlur={() => setSearchFocused(false)} onSubmitEditing={() => setStep('book')} style={styles.searchInput} />
    </View>}
    <View style={styles.testaments}>
      <Segmented options={testaments} value={testament} onChange={id => { setTestament(id); setQuery(''); setStep('book'); }} />
    </View>
    {/* 책, 장, 절의 개수가 달라도 창이 오르내리지 않게 이 자리의 높이를 고정합니다(2026-12-29 예랑님 요청). */}
    <View style={{ height: height * 0.34 + 136, flexShrink: 1 }}>
    {!searchingBooks && <View style={styles.testaments}>
      <Segmented options={steps} value={step} onChange={id => { setStep(id); if (id === 'book') setTestament(testamentOf(bookId)); }} />
    </View>}
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" key={`${step}:${testament}:${query}`} style={styles.plate} contentContainerStyle={styles.options}
      showsVerticalScrollIndicator={false}>
      {step === 'book' && visibleBooks.length === 0 && <Text style={styles.hint}>일치하는 성경이 없습니다. 책 이름이나 초성을 확인해 주세요.</Text>}
      {step === 'book' && visibleBooks.map(item => <Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={`${item.name} 선택`} accessibilityState={{ selected: item.id === bookId }}
        style={[styles.bookCell, searchingBooks && styles.searchResult, item.id === bookId && styles.selectedCell]} onPress={() => {
          const first = verses.find(value => value.bookId === item.id);
          if (!first) return;
          Keyboard.dismiss(); setTestament(testamentOf(item.id)); setBookId(item.id); setChapter(first.chapter); setVerse(first.verse); setStep('chapter');
        }}>
        <Text style={[styles.cellText, item.id === bookId && styles.selectedText]}>{item.name}</Text>
      </Pressable>)}
      {step === 'chapter' && chapters.map(number => <Pressable key={number} accessibilityRole="button"
        accessibilityLabel={`${number}장 선택`} accessibilityState={{ selected: number === chapter }}
        style={[styles.numberCell, number === chapter && styles.selectedCell]} onPress={() => {
          const first = bookVerses.find(item => item.chapter === number);
          if (!first) return;
          setChapter(number); setVerse(first.verse); setStep('verse');
        }}>
        <Text style={[styles.cellText, number === chapter && styles.selectedText]}>{number}</Text>
      </Pressable>)}
      {step === 'verse' && chapterVerses.map(item => <Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={`${item.verse}절 선택`} accessibilityState={{ selected: item.verse === verse }}
        style={[styles.numberCell, item.verse === verse && styles.selectedCell]} onPress={() => setVerse(item.verse)}>
        <Text style={[styles.cellText, item.verse === verse && styles.selectedText]}>{item.verse}</Text>
      </Pressable>)}
    </ScrollView>
    {!searchingBooks && <View style={styles.go}>
      <BigButton label={`${bookName} ${chapter}:${verse}로 이동`} accessibilityLabel={`${bookName} ${chapter}장 ${verse}절로 이동`}
        disabled={!selected || (searchable && step === 'book')} onPress={() => selected && onSelect(selected.id)} />
    </View>}
    </View>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  searchFocused: { ...chosen, borderRadius: 13 },
  searchResult: { width: '100%' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, paddingHorizontal: 16,
    marginBottom: 16, ...plate },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, minHeight: 50, paddingVertical: 8, color: colors.navy },
  testaments: { marginBottom: 16 },
  hint: { color: colors.muted, fontSize: 13, marginVertical: 16 },
  plate: { ...plate, flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  bookCell: { width: '50%', minHeight: 46, alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 16 },
  numberCell: { width: '20%', minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  selectedCell: chosen,
  cellText: { color: colors.muted, fontSize: 16 },
  selectedText: { color: colors.navy, fontWeight: '700' },
  go: { marginTop: 16, marginBottom: 8 },
});
