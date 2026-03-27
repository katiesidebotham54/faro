import { useRef, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';

// ─── Full animation (loading, empty states, success) ─────────────────────────

interface LottieAnimationProps {
  source: React.ComponentProps<typeof LottieView>['source'];
  size?: number;
  loop?: boolean;
  autoPlay?: boolean;
  speed?: number;
  style?: StyleProp<ViewStyle>;
  onAnimationFinish?: () => void;
}

export function LottieAnimation({
  source,
  size = 160,
  loop = true,
  autoPlay = true,
  speed = 1,
  style,
  onAnimationFinish,
}: LottieAnimationProps) {
  return (
    <LottieView
      source={source}
      autoPlay={autoPlay}
      loop={loop}
      speed={speed}
      style={[{ width: size, height: size }, style]}
      onAnimationFinish={onAnimationFinish}
    />
  );
}

// ─── Tab bar icon (plays once on focus) ──────────────────────────────────────

interface LottieTabIconProps {
  source: React.ComponentProps<typeof LottieView>['source'];
  focused: boolean;
  size?: number;
}

export function LottieTabIcon({ source, focused, size = 26 }: LottieTabIconProps) {
  const ref = useRef<LottieView>(null);
  const wasFocused = useRef(false);

  useEffect(() => {
    if (focused && !wasFocused.current) {
      ref.current?.reset();
      ref.current?.play();
    }
    wasFocused.current = focused;
  }, [focused]);

  return (
    <LottieView
      ref={ref}
      source={source}
      autoPlay={false}
      loop={false}
      style={{ width: size, height: size }}
    />
  );
}
