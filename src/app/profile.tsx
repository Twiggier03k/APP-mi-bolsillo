import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { C } from '@/constants/theme';
import { useAuth } from '@/services/auth-context';
import { persistProfileImage } from '@/services/profile-image';

export default function ProfileScreen() {
  const { account, updateProfile, signOut } = useAuth();
  const [name, setName] = useState(account?.name ?? '');
  const [avatarUri, setAvatarUri] = useState(account?.avatarUri ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      setAvatarUri(await persistProfileImage(asset));
      setError('');
    } catch {
      setError('No se pudo cargar la imagen. Intenta elegir otra foto.');
    }
  };

  const save = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Escribe un nombre de al menos 2 caracteres.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await updateProfile({ name: cleanName, avatarUri });
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron guardar los cambios.');
    } finally {
      setBusy(false);
    }
  };

  const confirmSignOut = () => Alert.alert('Cerrar sesión', '¿Realmente deseas cerrar sesión?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cerrar sesión', style: 'destructive', onPress: () => { void signOut(); } },
  ]);

  return <Page>
    <Title right={<Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={styles.back}><MaterialCommunityIcons name="arrow-left" size={20} color={C.text} /></Pressable>}>Mi perfil</Title>
    <Panel style={styles.profileCard}>
      <View style={styles.avatarWrap}>
        {avatarUri
          ? <Image source={{ uri: avatarUri }} style={styles.avatar} />
          : <View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarInitial}>{name.trim().charAt(0).toUpperCase() || 'M'}</Text></View>}
        <Pressable accessibilityRole="button" accessibilityLabel="Elegir foto de perfil" onPress={choosePhoto} style={({ pressed }) => [styles.cameraButton, pressed && styles.pressed]}>
          <MaterialCommunityIcons name="camera" size={18} color="#11160D" />
        </Pressable>
      </View>
      <Text style={styles.displayName}>{name.trim() || 'Tu perfil'}</Text>
      <Text style={styles.email}>{account?.identifier}</Text>
      <Pressable accessibilityRole="button" onPress={choosePhoto} style={({ pressed }) => [styles.photoAction, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="image-edit-outline" size={17} color={C.lime} />
        <Text style={styles.photoActionText}>{avatarUri ? 'Cambiar foto' : 'Agregar una foto'}</Text>
      </Pressable>
      {avatarUri && <Pressable accessibilityRole="button" onPress={() => setAvatarUri(null)} style={styles.removePhoto}><Text style={styles.removePhotoText}>Quitar foto</Text></Pressable>}
    </Panel>

    <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Información personal</Text></View>
    <Panel style={styles.formCard}>
      <Text style={styles.label}>Nombre</Text>
      <TextInput
        accessibilityLabel="Nombre del perfil"
        value={name}
        onChangeText={value => { setName(value); setError(''); }}
        placeholder="¿Cómo te llamas?"
        placeholderTextColor={C.muted}
        autoCapitalize="words"
        maxLength={40}
        returnKeyType="done"
        style={styles.input}
      />
      <Text style={styles.label}>Usuario de acceso</Text>
      <View style={styles.readOnlyField}><Text style={styles.readOnlyText}>{account?.identifier || '—'}</Text><MaterialCommunityIcons name="lock-outline" size={16} color={C.muted} /></View>
      <Text style={styles.helper}>El usuario se usa para entrar a esta cuenta y no se puede cambiar aquí.</Text>
    </Panel>

    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <Pressable accessibilityRole="button" disabled={busy} onPress={save} style={({ pressed }) => [ui.button, styles.saveButton, (pressed || busy) && styles.pressed]}>
      <MaterialCommunityIcons name="content-save-outline" size={19} color="#11160D" />
      <Text style={ui.buttonText}>{busy ? 'Guardando…' : 'Guardar cambios'}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={confirmSignOut} style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
      <MaterialCommunityIcons name="logout" size={18} color={C.coral} />
      <Text style={styles.signOutText}>Cerrar sesión</Text>
    </Pressable>
  </Page>;
}

const styles = StyleSheet.create({
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  profileCard: { alignItems: 'center', paddingVertical: 24, gap: 7 },
  avatarWrap: { width: 104, height: 104, marginBottom: 7 },
  avatar: { width: 104, height: 104, borderRadius: 52 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#D8CEFF' },
  avatarInitial: { fontSize: 43, fontWeight: '800', color: '#19151F' },
  cameraButton: { position: 'absolute', right: 0, bottom: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: C.lime, borderWidth: 3, borderColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  displayName: { color: C.text, fontSize: 20, fontWeight: '800' },
  email: { color: C.muted, fontSize: 13 },
  photoAction: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 14, marginTop: 7, borderRadius: 13, backgroundColor: C.raised },
  photoActionText: { color: C.lime, fontSize: 13, fontWeight: '700' },
  removePhoto: { padding: 5 },
  removePhotoText: { color: C.muted, fontSize: 12 },
  sectionHeader: { minHeight: 32, justifyContent: 'center' },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  formCard: { gap: 9 },
  label: { color: C.muted, fontSize: 12, fontWeight: '700', marginTop: 5 },
  input: { minHeight: 50, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, color: C.text, backgroundColor: C.raised, fontSize: 15 },
  readOnlyField: { minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, backgroundColor: C.raised, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  readOnlyText: { color: C.text, fontSize: 14 },
  helper: { color: C.muted, fontSize: 11, lineHeight: 16 },
  error: { color: C.coral, fontSize: 13, lineHeight: 18 },
  saveButton: { marginTop: 3 },
  signOut: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,73,73,0.35)', backgroundColor: 'rgba(255,73,73,0.08)' },
  signOutText: { color: C.coral, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.75 },
});
