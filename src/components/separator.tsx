import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

export function Separator() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: Colors.border }} />;
}
