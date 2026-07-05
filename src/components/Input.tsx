import { useCallback, useMemo, useRef } from 'react';
import {
  Dimensions,
  NativeSyntheticEvent,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputFocusEventData,
  TextInputProps,
  View,
} from 'react-native';
import { useModalSheetScroll } from '@/components/ModalSheet';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

function scrollInputIntoView(
  wrapperRef: React.RefObject<View | null>,
  modalScroll: ReturnType<typeof useModalSheetScroll>
) {
  if (!modalScroll?.scrollRef.current || !wrapperRef.current) return;

  const { scrollRef, scrollYRef, keyboardHeight, footerHeight } = modalScroll;
  const screenHeight = Dimensions.get('window').height;

  wrapperRef.current.measureInWindow((_x, y, _width, height) => {
    const inputBottom = y + height;
    const visibleBottom = screenHeight - keyboardHeight - footerHeight - spacing.lg;

    if (inputBottom > visibleBottom) {
      const delta = inputBottom - visibleBottom + spacing.md;
      const nextY = (scrollYRef.current ?? 0) + delta;
      scrollRef.current?.scrollTo({ y: nextY, animated: true });
      scrollYRef.current = nextY;
    }
  });
}

interface InputProps extends TextInputProps {
  label?: string;
}

export function Input({ label, style, onFocus, ...props }: InputProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const modalScroll = useModalSheetScroll();
  const wrapperRef = useRef<View>(null);

  const handleFocus = useCallback(
    (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
      onFocus?.(event);
      if (!modalScroll) return;
      const scroll = () => scrollInputIntoView(wrapperRef, modalScroll);
      setTimeout(scroll, focusDelayMs());
      setTimeout(scroll, focusDelayMs() + 220);
    },
    [modalScroll, onFocus]
  );

  return (
    <View ref={wrapperRef} style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[styles.input, style]}
        onFocus={handleFocus}
        {...props}
      />
    </View>
  );
}

interface TextAreaProps extends TextInputProps {
  label?: string;
}

export function TextArea({ label, style, onFocus, ...props }: TextAreaProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const modalScroll = useModalSheetScroll();
  const wrapperRef = useRef<View>(null);

  const handleFocus = useCallback(
    (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
      onFocus?.(event);
      if (!modalScroll) return;
      const scroll = () => scrollInputIntoView(wrapperRef, modalScroll);
      setTimeout(scroll, focusDelayMs());
      setTimeout(scroll, focusDelayMs() + 220);
    },
    [modalScroll, onFocus]
  );

  return (
    <View ref={wrapperRef} style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        multiline
        textAlignVertical="top"
        style={[styles.input, styles.textArea, style]}
        onFocus={handleFocus}
        {...props}
      />
    </View>
  );
}

function focusDelayMs(): number {
  return Platform.OS === 'android' ? 280 : 120;
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrapper: {
      marginBottom: spacing.md,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.xs,
      letterSpacing: 0.3,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 4,
      fontSize: 16,
      color: colors.text,
    },
    textArea: {
      minHeight: 120,
      paddingTop: spacing.md,
    },
  });
}
