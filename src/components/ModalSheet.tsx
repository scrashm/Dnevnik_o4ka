import { Ionicons } from '@expo/vector-icons';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  Dimensions,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollView as ScrollViewType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

interface ModalSheetScrollContextValue {
  scrollRef: RefObject<ScrollViewType | null>;
  scrollYRef: RefObject<number>;
  keyboardHeight: number;
  footerHeight: number;
}

export const ModalSheetScrollContext = createContext<ModalSheetScrollContextValue | null>(null);

export function useModalSheetScroll() {
  return useContext(ModalSheetScrollContext);
}

interface ModalSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSave?: () => void;
  saveLabel?: string;
  saveDisabled?: boolean;
  secondaryAction?: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
  };
}

const FOOTER_ESTIMATE = 140;

export function ModalSheet({
  visible,
  onClose,
  title,
  children,
  onSave,
  saveLabel = 'Сохранить',
  saveDisabled = false,
  secondaryAction,
}: ModalSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const scrollRef = useRef<ScrollViewType>(null);
  const scrollYRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(FOOTER_ESTIMATE);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const scrollContext = useMemo<ModalSheetScrollContextValue>(
    () => ({
      scrollRef,
      scrollYRef,
      keyboardHeight,
      footerHeight,
    }),
    [keyboardHeight, footerHeight]
  );

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  const screenHeight = Dimensions.get('window').height;
  const sheetMaxHeight =
    keyboardHeight > 0
      ? screenHeight - keyboardHeight - insets.top - spacing.sm
      : screenHeight * 0.9;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheetLift,
            {
              marginBottom: keyboardHeight,
              maxHeight: sheetMaxHeight,
            },
          ]}
        >
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={12}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ModalSheetScrollContext.Provider value={scrollContext}>
              <ScrollView
                ref={scrollRef}
                style={styles.contentScroll}
                contentContainerStyle={[
                  styles.content,
                  { paddingBottom: keyboardHeight > 0 ? spacing.xl : spacing.md },
                ]}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                {children}
              </ScrollView>
            </ModalSheetScrollContext.Provider>

            {onSave || secondaryAction ? (
              <View
                style={styles.footer}
                onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
              >
                {secondaryAction ? (
                  <Button
                    title={secondaryAction.label}
                    variant="secondary"
                    onPress={secondaryAction.onPress}
                    disabled={secondaryAction.disabled}
                    style={styles.footerSecondary}
                  />
                ) : null}
                {onSave ? (
                  <Button title={saveLabel} onPress={onSave} disabled={saveDisabled} />
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    sheetLift: {
      width: '100%',
    },
    sheet: {
      backgroundColor: colors.surfaceElevated,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      maxHeight: '100%',
    },
    handle: {
      width: 36,
      height: 4,
      backgroundColor: colors.border,
      borderRadius: radius.full,
      alignSelf: 'center',
      marginTop: spacing.sm,
      marginBottom: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    title: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
    },
    contentScroll: {
      flexGrow: 0,
      flexShrink: 1,
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      gap: spacing.sm,
    },
    footerSecondary: {
      marginBottom: 0,
    },
  });
}
