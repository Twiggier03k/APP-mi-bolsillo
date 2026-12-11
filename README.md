# Mi Bolsillo

Aplicación móvil de finanzas personales que funciona **completamente en el dispositivo**. No hay backend, no hay cuentas en la nube y no se envía información financiera a ningún servidor.

Permite registrar ingresos y gastos, controlar presupuestos mensuales por categoría, automatizar movimientos recurrentes y consultar estadísticas de los últimos seis meses. Los datos se guardan en SQLite local y el perfil de acceso se protege con SecureStore.

**Código fuente:** [github.com/Twiggier03k/APP-mi-bolsillo](https://github.com/Twiggier03k/APP-mi-bolsillo)

## Stack

| Componente | Versión |
| --- | --- |
| Expo SDK | 58 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | 6.0.3 |
| Expo Router | 58 (rutas en `src/app`) |
| Base de datos | `expo-sqlite` (`mi-bolsillo.db`) |
| Credenciales | `expo-secure-store` |
| Gestor de paquetes | pnpm |

## Funcionalidades

### Cuenta local y configuración inicial

- Creación de perfil local con nombre, identificador y contraseña. En Android e iOS la contraseña se guarda como verificador PBKDF2 con sal, nunca en texto plano.
- Inicio y cierre de sesión en el mismo dispositivo, con opción de recordar la sesión.
- Asistente de configuración inicial en dos pasos: moneda preferida y saldo inicial opcional (el saldo inicial suma al balance pero no se registra como ingreso).
- El perfil no es recuperable en otro dispositivo.

### Inicio

- Saldo actual visible u oculto con un toque, sumando saldo inicial, ingresos y gastos.
- Ingresos y gastos del mes en curso, y gasto del día, la semana o el mes.
- Acceso rápido para registrar un ingreso o un gasto.
- Los cuatro movimientos más recientes y hasta dos presupuestos del mes.
- Accesos directos al historial, las estadísticas y los presupuestos.

### Movimientos

- Registro de ingresos y gastos con monto, categoría, fecha, moneda y nota opcional de hasta 100 caracteres.
- Categorías predeterminadas de gasto: Comida, Transporte, Salud, Ocio, Hogar, Educación, Mascotas, Ropa, Suscripciones, Servicios, Deudas y Otros. De ingreso: Salario, Freelance, Ventas, Regalos y Otros.
- Categorías personalizadas creadas por el usuario. Al quitar una de las opciones, los movimientos existentes conservan el nombre guardado.
- Edición, filtros por tipo y por mes, y búsqueda por descripción, categoría, fecha o monto.
- Papelera con borrado lógico: mover con confirmación y deshacer al instante, restaurar o eliminar definitivamente.
- Selector de fecha con calendario visual.

### Movimientos recurrentes

- Reglas mensuales de ingreso o gasto, como salario, renta o suscripciones.
- Los movimientos pendientes se generan al abrir o actualizar la lista de movimientos.
- Nunca se crea más de un movimiento por mes y regla; en meses más cortos se usa el último día disponible.
- Detener una regla no elimina los movimientos que ya se generaron.

### Presupuestos

- Un presupuesto por categoría y mes, con formato de periodo `AAAA-MM`.
- Avance del gasto por categoría, monto restante y estado de límite excedido.
- Avisos locales al llegar al 80 % del límite y al excederse. Si un movimiento supera ambos niveles a la vez, se muestra solo el aviso de límite excedido.
- Resumen animado del mes: verde dentro del límite, amarillo sin límites definidos, rojo al exceder. La barra pasa gradualmente de verde a amarillo y rojo según el avance.

### Estadísticas

- Navegación por mes con ingresos, gastos y balance neto.
- Comparativa de ingresos y gastos de los últimos seis meses.
- Desglose de gasto por categoría con monto y porcentaje.

### Monedas y tipos de cambio

- Monedas soportadas: MXN, USD, EUR, CAD, GBP y JPY.
- Tipos de referencia de la API pública [Frankfurter](https://frankfurter.dev) con base MXN.
- Los movimientos conservan su monto y moneda originales; balances y reportes se convierten a MXN con la última tasa disponible.
- La última tasa consultada se guarda en el dispositivo, así que la app sigue funcionando sin conexión.

### Notificaciones

- Bandeja de notificaciones internas dentro de la app.
- Alertas locales de presupuesto en Android e iOS, con permiso solicitado en el primer umbral.

### Menú

Accesos a Finanzas (inicio), Movimientos, Movimientos recurrentes, Categorías, Papelera, Moneda preferida, Presupuestos y Estadísticas. La navegación se adapta a móvil y web.

## Estructura del proyecto

```text
src/
  app/                 Rutas de Expo Router (cada archivo es una pantalla)
    (tabs)/            Pestañas: Finanzas, Movimientos, Presupuestos, Estadísticas
    _layout.tsx        Layout raíz, guardas de sesión y configuración
  components/          Componentes reutilizables de UI
  services/            Lógica de dominio: auth, moneda, notificaciones, caché
  constants/           Tema y colores
  hooks/               Hooks de tema y esquema de color
  database.ts          Esquema SQLite, migraciones y consultas
```

Las carpetas `ios/` y `android/` **no se versionan**: se generan con Continuous Native Generation. No las edites a mano; la configuración nativa va en `app.json` y sus plugins.

## Requisitos

- **Node.js 22.13 o superior** (mínimo de Expo SDK 58; verificado con 24.x).
- **pnpm** (el proyecto incluye `pnpm-lock.yaml`).
- Para emuladores: Android Studio o Xcode.
- Para dispositivo físico: la app **Expo Go** instalada.

## Instalación y ejecución

```bash
# 0. Clonar el repositorio
git clone https://github.com/Twiggier03k/APP-mi-bolsillo.git
cd APP-mi-bolsillo

# 1. Instalar dependencias
pnpm install

# 2. Arrancar Metro
npx expo start
```

Con el servidor corriendo:

- `a` → emulador Android
- `i` → simulador iOS
- `w` → versión web
- Escanear el QR con Expo Go desde el teléfono (misma red WiFi)

Al arrancar se crea la base `mi-bolsillo.db` y, si no existe perfil, la app muestra el registro local.

### Compatibilidad con Expo Go

La app funciona en Expo Go porque todos los módulos nativos que usa están incluidos: `expo-blur`, `expo-file-system`, `expo-image-picker`, `expo-notifications`, `expo-secure-store`, `expo-sqlite`, `expo-symbols` y `expo-web-browser`.

Limitaciones conocidas:

- Las notificaciones **push remotas** no están disponibles en Expo Go desde SDK 53; esta app solo usa notificaciones **locales**, que sí funcionan.
- `@expo/ui` y `expo-glass-effect` están declarados en `package.json` pero no se importan. Si empiezas a usarlos, necesitarás un development build.

### Development build (opcional)

Solo necesario si agregas un módulo nativo que Expo Go no incluye:

```bash
npx expo run:android     # requiere Android SDK
npx expo run:ios         # requiere Xcode, solo macOS
```

O en la nube con EAS (`bunx eas-cli` o `npx eas-cli`):

```bash
npx eas-cli build:configure   # crea eas.json la primera vez
npx eas-cli build --profile development
```

### Web

```bash
npx expo start --web
```

La variante web usa `react-native-web` con implementaciones propias en `src/services/*.web.ts` y `src/components/app-tabs.web.tsx`. La base de datos local en web se resuelve con SQLite sobre WASM, por eso `metro.config.js` configura los encabezados COOP/COEP.

## Scripts

| Comando | Descripción |
| --- | --- |
| `pnpm start` | Arranca el servidor de desarrollo |
| `pnpm android` | Arranca y abre el emulador Android |
| `pnpm ios` | Arranca y abre el simulador iOS |
| `pnpm web` | Arranca la versión web |
| `pnpm lint` | Ejecuta ESLint con `eslint-config-expo` |
| `npx tsc --noEmit` | Verificación de tipos |
| `npx expo-doctor` | Diagnóstico de dependencias y configuración |

`pnpm reset-project` mueve el código actual a `example/` y deja `src/app` vacío. **No lo ejecutes** ahora que el proyecto tiene código real.

## Datos y privacidad

- Los movimientos, presupuestos, categorías y ajustes viven en `mi-bolsillo.db` (SQLite local).
- Las credenciales del perfil se guardan en SecureStore en Android e iOS.
- La única llamada de red es a la API pública de Frankfurter para obtener tipos de cambio. No se envía información del usuario.
- No hay sincronización entre dispositivos, exportación de datos ni recuperación de cuenta.

## Convenciones y notas técnicas

- **Nueva dependencia:** usar `npx expo install <paquete>` en lugar de `pnpm add`, para que se resuelva la versión compatible con el SDK.
- **Moneda:** no uses `Intl.NumberFormat.prototype.formatToParts`. Hermes solo lo implementa en Android y en iOS lanza `undefined is not a function`. Usa `currencySymbol()` de `src/services/currency-context.tsx`.
- **Tests:** el proyecto no tiene runner de tests configurado. Las verificaciones actuales son `npx tsc --noEmit`, `pnpm lint` y el bundle de Metro.

## Solución de problemas

**`TypeError: _ws(...).WebSocketServer is not a constructor` al arrancar Metro**

El `node_modules` fue instalado por otro usuario o máquina. Revisa `node_modules/.modules.yaml`: si `storeDir` apunta a otro home, reinstala.

```bash
rm -rf node_modules
pnpm install
```

**`TypeError: undefined is not a function` en la pantalla de onboarding**

Uso de `formatToParts` en iOS. Ya está resuelto con `currencySymbol()`; si reaparece, busca `formatToParts` en `src/`.
