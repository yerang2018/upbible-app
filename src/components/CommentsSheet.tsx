import { Pressable } from './Touch';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { BottomSheet } from './BottomSheet';
import { reference } from '../domain/bible-model';
import type { Verse } from '../domain/bible-model';
import { useReader } from '../state/ReaderState';
import { colors } from '../theme';

const rule = 34; // 메모장 한 줄의 높이. 글자의 줄 높이와 같아서 글이 줄 위에 놓입니다.
const pageRows = 8, writingRows = 4;
const dayOf = (time: number) => { const date = new Date(time); return `${date.getMonth() + 1}월 ${date.getDate()}일`; };

// 줄이 그어진 메모장입니다. 맨 위에 바로 쓰고, 전에 쓴 메모는 그 아래에 이어집니다. 쓰다가 닫아도 저장합니다.
export function CommentsSheet({ verse, onClose }: { verse: Verse | null; onClose: () => void }) {
  const reader = useReader();
  const [draft, setDraft] = useState('');
  const [tall, setTall] = useState(rule * pageRows);
  const { height } = useWindowDimensions();
  const comments = reader.comments.filter(comment => comment.verseId === verse?.id);
  const ready = Boolean(draft.trim()) && reader.ready;
  const save = () => {
    if (!verse || !ready) return;
    reader.addComment(verse.id, draft);
    setDraft('');
  };
  const close = () => { save(); setDraft(''); onClose(); };
  return <BottomSheet visible={Boolean(verse)} title="메모" onClose={close}>
    <View style={styles.top}>
      <Text style={styles.reference}>{verse && reference(verse)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="메모 저장" accessibilityState={{ disabled: !ready }}
        disabled={!ready} haptic="light" hitSlop={8} onPress={save} style={styles.save}>
        <Text style={[styles.saveText, !ready && styles.off]}>저장</Text>
      </Pressable>
    </View>
    <ScrollView style={{ maxHeight: Math.floor(height * 0.36 / rule) * rule }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.page} onLayout={event => setTall(event.nativeEvent.layout.height)}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: Math.floor(tall / rule + 0.1) }, (_, index) => <View key={index} style={[styles.rule, { top: rule * (index + 1) - 1 }]} />)}
        </View>
        <TextInput accessibilityLabel="메모 입력" placeholder="떠오른 생각을 적어 보세요" placeholderTextColor={colors.faint}
          value={draft} onChangeText={setDraft} multiline scrollEnabled={false} maxLength={1000} style={styles.writing} />
        {[...comments].reverse().map(comment => <View key={comment.id}>
          <View style={styles.row}>
            <Text style={styles.day}>{dayOf(comment.createdAt)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`메모 지우기: ${comment.text}`}
              hitSlop={8} onPress={() => reader.deleteComment(comment.id)}>
              <Text style={styles.day}>지우기</Text>
            </Pressable>
          </View>
          <Text style={styles.text}>{comment.text}</Text>
        </View>)}
      </View>
    </ScrollView>
  </BottomSheet>;
}

const styles = StyleSheet.create({
  top: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reference: { color: colors.muted, fontSize: 14 },
  save: { minHeight: 44, justifyContent: 'center', paddingLeft: 24 },
  saveText: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  off: { color: colors.faint },
  page: { minHeight: rule * pageRows },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.line },
  writing: { top: -5, minHeight: rule * writingRows, padding: 0, paddingTop: 0, paddingBottom: 0, color: colors.navy, fontSize: 17, lineHeight: rule, textAlignVertical: 'top' },
  row: { height: rule, flexDirection: 'row', justifyContent: 'space-between' },
  day: { color: colors.muted, fontSize: 13, lineHeight: rule },
  text: { color: colors.navy, fontSize: 17, lineHeight: rule },
});
