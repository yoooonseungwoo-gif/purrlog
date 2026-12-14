import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';

import { CatCreator } from '@/features/cat/cat-creator';

/** 처음 켰을 때: 고양이를 저장하면 자동으로 탭 화면으로 넘어간다 */
export default function CreateCatScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <CatCreator />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
});
