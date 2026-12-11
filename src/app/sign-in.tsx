import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  UIManager,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { hasLocalAccount, useAuth } from '@/services/auth-context';

type Mode = 'login' | 'create';
type Errors = { name?: string; user?: string; pass?: string };

const C = {
  bg: '#050505',
  card: '#0F0F0F',
  field: '#171717',
  line: '#262626',
  lime: '#EEFF00',
  text: '#FFFFFF',
  mute: '#8A8A8A',
  err: '#FF5C5C',
  ok: '#22D36B',
};

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function Glow({ id, size, opacity, style }: { id: string; size: number; opacity: number; style: ViewStyle }) {
  return (
    <Svg width={size} height={size} style={[{ position: 'absolute' }, style]} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={C.lime} stopOpacity={opacity} />
          <Stop offset="0.7" stopColor={C.lime} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

type FieldProps = TextInputProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (text: string) => void;
  secure?: boolean;
  error?: string;
};

function Field({ label, icon, value, onChangeText, secure, error, ...rest }: FieldProps) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  const [up] = useState(() => new Animated.Value(value ? 1 : 0));

  const move = (to: number) => Animated.timing(up, {
    toValue: to,
    duration: 160,
    easing: Easing.out(Easing.quad),
    useNativeDriver: false,
  }).start();

  const top = up.interpolate({ inputRange: [0, 1], outputRange: [21, 9] });
  const size = up.interpolate({ inputRange: [0, 1], outputRange: [16, 12] });

  return (
    <View style={{ marginBottom: 14 }}>
      <View style={[s.field, focus && s.fieldFocus, !!error && { borderColor: C.err }]}>
        <Ionicons name={icon} size={20} color={focus ? C.lime : C.mute} style={{ marginRight: 12 }} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Animated.Text style={[s.floatLabel, { top, fontSize: size, color: focus ? C.lime : C.mute }]}>
            {label}
          </Animated.Text>
          <TextInput
            style={s.input}
            value={value}
            onChangeText={onChangeText}
            secureTextEntry={!!secure && !show}
            onFocus={() => { setFocus(true); move(1); }}
            onBlur={() => { setFocus(false); if (!value) move(0); }}
            selectionColor={C.lime}
            autoCapitalize="none"
            {...rest}
          />
        </View>
        {secure && (
          <Pressable hitSlop={12} onPress={() => setShow(current => !current)} accessibilityLabel="Mostrar contraseña">
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={C.mute} />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}

function Strength({ pass }: { pass: string }) {
  const score = Math.min(
    4,
    Number(pass.length >= 6) + Number(pass.length >= 10) + Number(/[A-Z]/.test(pass)) + Number(/[0-9!@#$%^&*]/.test(pass)),
  );
  const labels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];
  const fill = score < 3 ? C.err : score === 4 ? C.ok : C.lime;

  return (
    <View style={s.strengthRow}>
      {[1, 2, 3, 4].map(index => (
        <View key={index} style={[s.bar, index <= score && { backgroundColor: fill }]} />
      ))}
      <Text style={s.strengthTxt}>{pass ? labels[score] : ''}</Text>
    </View>
  );
}

export default function SignInScreen() {
  const { createAccount, signIn } = useAuth();
  const [mode, setMode] = useState<Mode>('create');
  const [name, setName] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');

  const [slide] = useState(() => new Animated.Value(1));
  const [press] = useState(() => new Animated.Value(1));
  const [tabW, setTabW] = useState(0);
  const creating = mode === 'create';

  useEffect(() => {
    let mounted = true;
    hasLocalAccount().then(exists => {
      if (!mounted) return;
      if (exists) {
        setMode('login');
        slide.setValue(0);
      }
    }).catch(() => {
      if (mounted) setFormError('No se pudo revisar el perfil de este dispositivo.');
    });
    return () => { mounted = false; };
  }, [slide]);

  const switchMode = (nextMode: Mode) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(nextMode);
    setErrors({});
    setFormError('');
    Animated.spring(slide, {
      toValue: nextMode === 'login' ? 0 : 1,
      friction: 8,
      tension: 90,
      useNativeDriver: true,
    }).start();
  };

  const submit = async () => {
    const nextErrors: Errors = {};
    if (creating && name.trim().length < 2) nextErrors.name = 'Escribe tu nombre para crear el perfil.';
    if (user.trim().length < 3) nextErrors.user = 'Escribe tu usuario o correo.';
    if (creating && pass.length < 8) nextErrors.pass = 'La contraseña debe tener al menos 8 caracteres.';
    if (!creating && !pass) nextErrors.pass = 'Escribe tu contraseña.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      if (creating) await createAccount(name.trim(), user.trim(), pass, remember);
      else await signIn(user.trim(), pass, remember);
      setFinished(true);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'No se pudo completar el acceso. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const pressIn = () => Animated.spring(press, { toValue: 0.96, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(press, { toValue: 1, friction: 4, useNativeDriver: true }).start();

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Glow id="g1" size={260} opacity={0.22} style={{ top: -80, right: -60 }} />
      <Glow id="g2" size={300} opacity={0.16} style={{ bottom: 90, left: -120 }} />

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.brand}>
          <View style={s.logo}><Ionicons name="wallet" size={26} color="#000" /></View>
          <Text style={s.brandName}>Mi bolsillo</Text>
        </View>

        <Text style={s.hero}>{creating ? 'Cada peso\ncuenta.' : 'Tu dinero\nte espera.'}</Text>
        <Text style={s.sub}>
          {creating
            ? 'Crea un perfil local para proteger el acceso a tus finanzas.'
            : 'Entra para ver cuánto traes guardado y en qué se te va.'}
        </Text>

        <View style={s.card}>
          {finished ? (
            <View style={s.done}>
              <View style={s.okCircle}><Ionicons name="checkmark" size={38} color="#000" /></View>
              <Text style={s.doneH}>{creating ? 'Listo, ' : 'Bienvenido, '}{name.trim() || user.trim()}</Text>
              <Text style={s.doneP}>Tu bolsillo ya está protegido.</Text>
              <Pressable style={s.again} onPress={() => setFinished(false)}>
                <Text style={s.againTxt}>Volver a probar</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={s.tabs} onLayout={event => setTabW((event.nativeEvent.layout.width - 8) / 2)}>
                <Animated.View
                  style={[
                    s.pill,
                    { width: tabW, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, tabW] }) }] },
                  ]}
                />
                <Pressable style={s.tab} onPress={() => switchMode('login')}>
                  <Text style={[s.tabTxt, !creating && s.tabOn]}>Entrar</Text>
                </Pressable>
                <Pressable style={s.tab} onPress={() => switchMode('create')}>
                  <Text style={[s.tabTxt, creating && s.tabOn]}>Crear perfil</Text>
                </Pressable>
              </View>

              {creating && (
                <Field
                  label="Nombre"
                  icon="person-outline"
                  value={name}
                  onChangeText={setName}
                  error={errors.name}
                  autoCapitalize="words"
                  autoComplete="name"
                />
              )}
              <Field
                label="Usuario o correo"
                icon="at"
                value={user}
                onChangeText={setUser}
                error={errors.user}
                keyboardType="email-address"
                autoComplete="username"
              />
              <Field
                label="Contraseña"
                icon="lock-closed-outline"
                value={pass}
                onChangeText={setPass}
                error={errors.pass}
                secure
                autoComplete={creating ? 'new-password' : 'current-password'}
              />
              {creating && <Strength pass={pass} />}
              {!!formError && <Text accessibilityRole="alert" style={s.formError}>{formError}</Text>}

              <Pressable
                style={s.remember}
                onPress={() => setRemember(current => !current)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remember }}
              >
                <View style={[s.check, remember && { backgroundColor: C.lime, borderColor: C.lime }]}>
                  {remember && <Ionicons name="checkmark" size={16} color="#000" />}
                </View>
                <Text style={s.rememberTxt}>Recordarme en este equipo</Text>
              </Pressable>

              <Animated.View style={{ transform: [{ scale: press }] }}>
                <Pressable
                  style={[s.cta, loading && { opacity: 0.75 }]}
                  onPress={submit}
                  onPressIn={pressIn}
                  onPressOut={pressOut}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color="#000" /> : (
                    <>
                      <Text style={s.ctaTxt}>{creating ? 'Crear mi perfil' : 'Entrar a mi bolsillo'}</Text>
                      <Ionicons name="arrow-forward" size={20} color="#000" />
                    </>
                  )}
                </Pressable>
              </Animated.View>
            </>
          )}
        </View>

        <View style={s.note}>
          <Ionicons name="shield-checkmark-outline" size={16} color={C.mute} style={{ marginTop: 2 }} />
          <Text style={s.noteTxt}>
            Se guarda un solo perfil en este dispositivo. No se crean cuentas en la nube ni se sincronizan los datos.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: 22, paddingTop: 64, paddingBottom: 40 },
  brand: { flexDirection: 'row', alignItems: 'center', marginBottom: 34 },
  logo: { width: 46, height: 46, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  brandName: { color: C.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  hero: { color: C.text, fontSize: 46, lineHeight: 48, fontWeight: '900', letterSpacing: -1.8 },
  sub: { color: C.mute, fontSize: 16, lineHeight: 23, marginTop: 12, marginBottom: 26, maxWidth: 320 },
  card: { backgroundColor: C.card, borderRadius: 32, padding: 16, borderWidth: 1, borderColor: C.line },
  tabs: { flexDirection: 'row', backgroundColor: C.field, borderRadius: 20, padding: 4, marginBottom: 20 },
  pill: { position: 'absolute', top: 4, left: 4, bottom: 4, borderRadius: 16, backgroundColor: C.lime },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabTxt: { color: C.mute, fontWeight: '700', fontSize: 15 },
  tabOn: { color: '#000' },
  field: { flexDirection: 'row', alignItems: 'center', height: 62, borderRadius: 20, backgroundColor: C.field, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 16 },
  fieldFocus: { borderColor: C.lime, backgroundColor: '#1B1D0A' },
  floatLabel: { position: 'absolute', left: 0, fontWeight: '600' },
  input: { color: C.text, fontSize: 17, fontWeight: '500', paddingTop: 20, paddingBottom: 0, height: 62 },
  error: { color: C.err, fontSize: 12, marginTop: 6, marginLeft: 8 },
  formError: { color: C.err, fontSize: 13, lineHeight: 18, marginBottom: 8 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4, marginTop: -2, height: 16 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.line, marginRight: 6 },
  strengthTxt: { color: C.mute, fontSize: 12, width: 54, textAlign: 'right' },
  remember: { flexDirection: 'row', alignItems: 'center', marginVertical: 16, marginLeft: 4 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: C.mute, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  rememberTxt: { color: C.mute, fontSize: 15 },
  cta: { height: 62, borderRadius: 22, backgroundColor: C.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, shadowColor: C.lime, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  ctaTxt: { color: '#000', fontSize: 17, fontWeight: '800' },
  done: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 10 },
  okCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  doneH: { color: C.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.8, marginBottom: 6, textAlign: 'center' },
  doneP: { color: C.mute, fontSize: 16, marginBottom: 18 },
  again: { borderWidth: 1.5, borderColor: C.line, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 20 },
  againTxt: { color: C.text, fontSize: 15, fontWeight: '600' },
  note: { flexDirection: 'row', gap: 8, marginTop: 22, paddingHorizontal: 8 },
  noteTxt: { flex: 1, color: C.mute, fontSize: 13, lineHeight: 19 },
});
