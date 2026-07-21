import { Text, TextProps, StyleSheet } from 'react-native';

interface ThemedTextProps extends TextProps {
  type?: 'title' | 'code' | 'small' | 'default';
}

export function ThemedText({ style, type = 'default', ...rest }: ThemedTextProps) {
  return (
    <Text
      style={[
        styles.default,
        type === 'title' && styles.title,
        type === 'code' && styles.code,
        type === 'small' && styles.small,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: { fontSize: 16, color: '#333' },
  title: { fontSize: 28, fontWeight: 'bold' },
  code: { fontFamily: 'Platform-Default', fontSize: 14, backgroundColor: '#f0f0f0', padding: 2 },
  small: { fontSize: 12, color: '#666' },
});