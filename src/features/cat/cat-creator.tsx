import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useGameStore } from '@/store/game-store';

import {
  BODY_TYPES,
  type BodyTypeId,
  CAT_NAME_MAX_LENGTH,
  DEFAULT_BODY_TYPE,
  DEFAULT_PATTERN,
  DEFAULT_PATTERN_COLOR,
  FUR_COLORS,
  isBodyTypeId,
  isPatternColorId,
  isPatternId,
  type FurColorId,
  isValidCatName,
  PATTERN_COLORS,
  type PatternColorId,
  PATTERNS,
  type PatternId,
} from './appearance';
import { CatView } from './cat-view';

type Props = {
  /** 저장 버튼 아래에 붙일 내용 (예: 개발용 버튼) */
  footer?: ReactNode;
  /** 저장한 뒤 호출 */
  onSaved?: () => void;
};

const furIds = Object.keys(FUR_COLORS) as FurColorId[];
const patternIds = Object.keys(PATTERNS) as PatternId[];
const patternColorIds = Object.keys(PATTERN_COLORS) as PatternColorId[];
const bodyTypeIds = Object.keys(BODY_TYPES) as BodyTypeId[];

/** 털색·무늬·이름을 고르는 화면. 고를 때마다 미리보기가 바뀌고, 버튼을 눌러야 저장된다 */
export function CatCreator({ footer, onSaved }: Props) {
  const saved = useGameStore((s) => s.cat);
  const saveCatLook = useGameStore((s) => s.saveCatLook);

  const [furColor, setFurColor] = useState<FurColorId>(saved.furColor);
  const [pattern, setPattern] = useState<PatternId>(isPatternId(saved.pattern) ? saved.pattern : DEFAULT_PATTERN);
  const [patternColor, setPatternColor] = useState<PatternColorId>(
    isPatternColorId(saved.patternColor) ? saved.patternColor : DEFAULT_PATTERN_COLOR,
  );
  const [bodyType, setBodyType] = useState<BodyTypeId>(isBodyTypeId(saved.bodyType) ? saved.bodyType : DEFAULT_BODY_TYPE);
  const [name, setName] = useState(saved.name);

  const canSave = isValidCatName(name);

  const save = () => {
    if (!canSave) return;
    saveCatLook({ name: name.trim(), furColor, pattern, patternColor, bodyType });
    onSaved?.();
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <CatView furColor={furColor} pattern={pattern} patternColor={patternColor} bodyType={bodyType} size={220} />
        </View>

        <Text style={styles.label}>Body</Text>
        <View style={styles.row}>
          {bodyTypeIds.map((id) => {
            const selected = id === bodyType;
            return (
              <Pressable
                key={id}
                onPress={() => setBodyType(id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{BODY_TYPES[id].label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Fur</Text>
        <View style={styles.row}>
          {furIds.map((id) => {
            const selected = id === furColor;
            return (
              <Pressable
                key={id}
                onPress={() => setFurColor(id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: FUR_COLORS[id].color },
                    selected && styles.swatchSelected,
                  ]}
                />
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {FUR_COLORS[id].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Pattern</Text>
        <View style={styles.row}>
          {patternIds.map((id) => {
            const selected = id === pattern;
            return (
              <Pressable
                key={id}
                onPress={() => setPattern(id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipSelected,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {PATTERNS[id].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 무늬가 있을 때만: 무늬 색 */}
        {pattern !== 'solid' && (
          <>
            <Text style={styles.label}>Pattern color</Text>
            <View style={styles.row}>
              {patternColorIds.map((id) => {
                const selected = id === patternColor;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setPatternColor(id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: PATTERN_COLORS[id].color },
                        selected && styles.swatchSelected,
                      ]}
                    />
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                      {PATTERN_COLORS[id].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name your cat"
          placeholderTextColor="#999"
          maxLength={CAT_NAME_MAX_LENGTH}
          returnKeyType="done"
          onSubmitEditing={save}
          style={styles.input}
        />
        <Text style={styles.hint}>
          {Array.from(name.trim()).length}/{CAT_NAME_MAX_LENGTH}
        </Text>

        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          style={({ pressed }) => [
            styles.saveButton,
            !canSave && styles.saveButtonDisabled,
            pressed && canSave && styles.pressed,
          ]}>
          <Text style={styles.saveText}>This is my cat!</Text>
        </Pressable>

        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const ACCENT = '#E8964A';

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  preview: { alignItems: 'center', marginBottom: 16 },
  label: { fontSize: 15, fontWeight: '700', marginTop: 16, marginBottom: 10, color: '#333' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  option: { alignItems: 'center', gap: 6, minWidth: 64 },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  swatchSelected: { borderColor: '#333', borderWidth: 3 },
  optionText: { fontSize: 13, color: '#666' },
  optionTextSelected: { color: '#111', fontWeight: '700' },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  chipSelected: { backgroundColor: '#333' },
  chipText: { fontSize: 15, color: '#333' },
  chipTextSelected: { color: '#fff', fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
  },
  hint: { alignSelf: 'flex-end', marginTop: 4, fontSize: 12, color: '#999' },
  saveButton: {
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: ACCENT,
  },
  saveButtonDisabled: { backgroundColor: '#ddd' },
  saveText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  pressed: { opacity: 0.7 },
});
