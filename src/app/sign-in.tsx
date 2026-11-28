import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { useAuth, hasLocalAccount } from '@/services/auth-context';

type Mode = 'login' | 'signup';

export default function SignInScreen() {
  const { createAccount, signIn } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [hasAccount, setHasAccount] = useState(false);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slowSignup, setSlowSignup] = useState(false);
  const slowSignupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (slowSignupTimer.current !== null) clearTimeout(slowSignupTimer.current);
  }, []);

  useEffect(() => {
    hasLocalAccount().then(exists => {
      setHasAccount(exists);
      if (!exists) setMode('signup');
    }).catch(() => setError('No se pudo revisar el perfil de este dispositivo.'));
  }, []);

  const submit = async () => {
    setError('');
    if (mode === 'signup' && name.trim().length < 2) { setError('Escribe tu nombre para crear el perfil.'); return; }
    if (identifier.trim().length < 3) { setError('Escribe tu usuario o correo.'); return; }
    if (mode === 'signup' && password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (mode === 'login' && !password) { setError('Escribe tu contraseña.'); return; }
    setBusy(true);
    setSlowSignup(false);
    slowSignupTimer.current = mode === 'signup' ? setTimeout(() => setSlowSignup(true), 2500) : null;
    try {
      if (mode === 'signup') await createAccount(name, identifier, password, remember);
      else await signIn(identifier, password, remember);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión. Inténtalo de nuevo.');
    } finally {
      if (slowSignupTimer.current !== null) clearTimeout(slowSignupTimer.current);
      slowSignupTimer.current = null;
      setSlowSignup(false);
      setBusy(false);
    }
  };

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.wrap}>
          <View style={styles.brand}><View style={styles.logo}><MaterialCommunityIcons name="wallet-outline" size={18} color="#161616" /></View><Text style={styles.brandText}>Mi bolsillo</Text></View>
          <View style={styles.frame}>
            <View style={styles.frameLabel}><Text style={styles.frameTitle}>Acceso</Text><Text style={styles.frameSubtitle}>Tus finanzas, en orden</Text></View>
            <View style={styles.inner}>
              {!hasAccount && <View style={styles.tabs}>
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'login' }} onPress={() => { setMode('login'); setError(''); }} style={[styles.tab, mode === 'login' && styles.tabSelected]}><Text style={[styles.tabText, mode === 'login' && styles.tabTextSelected]}>Entrar</Text></Pressable>
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'signup' }} onPress={() => { setMode('signup'); setError(''); }} style={[styles.tab, mode === 'signup' && styles.tabSelected]}><Text style={[styles.tabText, mode === 'signup' && styles.tabTextSelected]}>Crear perfil</Text></Pressable>
              </View>}
              <Text style={styles.heading}>{mode === 'login' ? 'Hola de nuevo' : 'Empieza con tu bolsillo'}</Text>
              <Text style={styles.subtitle}>{mode === 'login' ? 'Entra para consultar tu saldo, movimientos y presupuestos.' : 'Crea un perfil local para proteger el acceso a tus finanzas.'}</Text>

              {mode === 'signup' && <View style={styles.field}><Text style={styles.label}>Nombre</Text><TextInput value={name} onChangeText={setName} autoComplete="name" placeholder="Tu nombre" placeholderTextColor={C.muted} style={styles.input} returnKeyType="next" /></View>}
              <View style={styles.field}><Text style={styles.label}>Usuario o correo</Text><TextInput value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'login' ? 'username' : 'email'} placeholder="julio" placeholderTextColor={C.muted} style={styles.input} returnKeyType="next" /></View>
              <View style={styles.field}><Text style={styles.label}>Contraseña</Text><View style={styles.passwordBox}><TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Mínimo 8 caracteres" placeholderTextColor={C.muted} style={styles.passwordInput} returnKeyType="done" onSubmitEditing={submit} /><Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={() => setShowPassword(value => !value)}><MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={C.muted} /></Pressable></View></View>

              <View style={styles.options}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember(value => !value)} style={styles.remember}><View style={[styles.check, remember && styles.checkOn]}>{remember && <MaterialCommunityIcons name="check" size={14} color="#111" />}</View><Text style={styles.rememberText}>Recordarme</Text></Pressable></View>
              {!!error && <View accessibilityRole="alert" style={styles.error}><MaterialCommunityIcons name="alert-circle-outline" size={17} color={C.coral} /><Text style={styles.errorText}>{error}</Text></View>}
              <Pressable accessibilityRole="button" disabled={busy} onPress={submit} style={({ pressed }) => [styles.submit, pressed && !busy && styles.pressed, busy && styles.disabled]}>
                {busy && <ActivityIndicator size="small" color="#111" />}
                <Text style={styles.submitText}>{busy ? mode === 'signup' ? 'Creando perfil…' : 'Iniciando sesión…' : mode === 'login' ? 'Entrar' : 'Crear perfil'}</Text>
                {!busy && <MaterialCommunityIcons name="arrow-right" size={18} color="#111" />}
              </Pressable>
              {busy && mode === 'signup' && slowSignup && <Text accessibilityLiveRegion="polite" style={styles.waitMessage}>La protección de tu contraseña puede tardar un poco. No cierres esta pantalla.</Text>}
              <Text style={styles.note}>{hasAccount ? 'Perfil local de este dispositivo. Si olvidas la contraseña, no hay recuperación por correo.' : 'Se guarda un solo perfil en este dispositivo. No se crean cuentas en la nube ni se sincronizan los datos.'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg }, flex: { flex: 1 }, scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 24 }, wrap: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18, marginLeft: 4 }, logo: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.purple }, brandText: { color: C.text, fontSize: 15, fontWeight: '700' },
  frame: { borderRadius: 24, padding: 8, backgroundColor: C.lime }, frameLabel: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingBottom: 8 }, frameTitle: { color: '#111', fontSize: 13, fontWeight: '800' }, frameSubtitle: { color: '#111', fontSize: 12, fontWeight: '600', opacity: 0.72 }, inner: { borderRadius: 18, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, backgroundColor: C.bg },
  tabs: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 13, backgroundColor: C.surface, marginBottom: 22 }, tab: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, tabSelected: { backgroundColor: C.lime }, tabText: { color: C.muted, fontSize: 13, fontWeight: '700' }, tabTextSelected: { color: '#111' },
  heading: { color: C.text, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: -0.6 }, subtitle: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 18 }, field: { gap: 7, marginBottom: 13 }, label: { color: C.muted, fontSize: 12, fontWeight: '600', marginLeft: 2 }, input: { minHeight: 49, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.surface, color: C.text, paddingHorizontal: 14, fontSize: 14 }, passwordBox: { minHeight: 49, flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 13, gap: 8 }, passwordInput: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 12 },
  options: { flexDirection: 'row', justifyContent: 'flex-end', marginVertical: 5 }, remember: { flexDirection: 'row', alignItems: 'center', gap: 8 }, check: { width: 19, height: 19, borderRadius: 6, borderWidth: 1.5, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }, checkOn: { borderColor: C.lime, backgroundColor: C.lime }, rememberText: { color: C.muted, fontSize: 12 },
  error: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 11, marginTop: 10, borderRadius: 12, borderWidth: 1, borderColor: C.coral, backgroundColor: 'rgba(255,73,73,0.1)' }, errorText: { flex: 1, color: C.coral, fontSize: 12, lineHeight: 17 }, submit: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 17, borderRadius: 14, backgroundColor: C.lime }, submitText: { color: '#111', fontSize: 14, fontWeight: '800' }, waitMessage: { color: C.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 10 }, disabled: { opacity: 0.7 }, pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 }, note: { color: C.muted, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 14 },
});
