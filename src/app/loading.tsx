import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';

export default function LoadingScreen() {
  return <SafeAreaView style={styles.safe}>
    <View style={styles.logo}><MaterialCommunityIcons name="wallet-outline" size={23} color="#111" /></View>
    <Text style={styles.title}>Mi bolsillo</Text>
    <ActivityIndicator color={C.lime} style={styles.spinner} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }, logo: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: C.lime }, title: { marginTop: 13, color: C.text, fontSize: 18, fontWeight: '800' }, spinner: { marginTop: 24 }, });
