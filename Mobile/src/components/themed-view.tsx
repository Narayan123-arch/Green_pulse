import { View, ViewProps, StyleSheet } from 'react-native';

interface ThemedViewProps extends ViewProps {
  type?: 'default' | 'backgroundElement';
}

export function ThemedView({ style, type = 'default', ...rest }: ThemedViewProps) {
  return (
    <View
      style={[
        styles.default,
        type === 'backgroundElement' && styles.backgroundElement,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: { backgroundColor: '#ffffff' },
  backgroundElement: { backgroundColor: '#f8f9fa' },
});