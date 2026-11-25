# Mi Bolsillo — funciones para el usuario

Mi Bolsillo ayuda a llevar un registro personal de ingresos y gastos, consultar el balance y controlar presupuestos mensuales. La información se guarda localmente en el dispositivo.

## Inicio

- Al abrir por primera vez, crear un perfil local y elegir una de las monedas disponibles. El saldo inicial es opcional y se incorpora al balance sin contarse como ingreso.
- Iniciar y cerrar sesión en el mismo dispositivo. El perfil no es una cuenta en la nube y no se puede recuperar en otro dispositivo.
- Consultar el saldo actual, que suma el saldo inicial, los ingresos y los gastos registrados.
- Mostrar u ocultar el saldo en pantalla.
- Ver los ingresos y gastos del mes actual.
- Consultar el gasto del día, de la semana o del mes desde el resumen.
- Abrir rápidamente el registro de un ingreso o un gasto.
- Ver los cuatro movimientos más recientes y hasta dos presupuestos del mes actual.
- Ir desde los accesos del inicio al historial, las estadísticas o los presupuestos.

## Movimientos

El usuario puede registrar ingresos y gastos con un monto mayor que cero, categoría, fecha y una nota opcional de hasta 100 caracteres. La fecha se introduce con el formato `AAAA-MM-DD`.

Categorías predeterminadas:

- **Gastos:** Comida, Transporte, Salud, Ocio, Hogar, Educación, Mascotas, Ropa, Suscripciones, Servicios, Deudas y Otros.
- **Ingresos:** Salario, Freelance, Ventas, Regalos y Otros.

Desde **Categorías** en el menú, el usuario puede añadir categorías propias para gastos o ingresos. Puede quitar categorías personalizadas de las opciones; los movimientos existentes conservan el nombre de categoría guardado.

Desde **Movimientos**, el usuario puede:

- Ver todos los movimientos o filtrar por ingresos y gastos.
- Mostrar los movimientos del mes actual o de todo el tiempo.
- Editar un movimiento existente.
- Moverlo a **Papelera** después de confirmar la acción y deshacerlo al instante.
- Restaurar movimientos desde Papelera o eliminarlos definitivamente.
- Elegir la fecha desde un calendario visual, que inicia con el día de hoy.

## Movimientos recurrentes

- Configurar un ingreso o gasto para que se registre automáticamente cada mes, como salario, renta, suscripciones o servicios.
- Indicar monto, categoría, nota y fecha del primer movimiento.
- Revisar las reglas activas desde **Movimientos recurrentes** en el menú.
- Detener una regla cuando ya no se necesite. Los movimientos que ya se hayan creado se conservan.

Los movimientos pendientes se generan al abrir o actualizar la lista de movimientos. La regla empieza en el mes de la fecha elegida y evita crear más de un movimiento por mes. En meses con menos días, se usa el último día disponible (por ejemplo, el 28 de febrero).

## Presupuestos

El usuario puede crear presupuestos con un límite y un periodo mensual en formato `AAAA-MM`. Se permite un presupuesto por categoría y mes.

- Usar las categorías de gasto predeterminadas y personalizadas.
- Consultar cuánto se ha gastado por categoría y cuánto queda del límite.
- Ver el avance del gasto y si se excedió el presupuesto.
- Editar o eliminar un presupuesto desde sus controles; la eliminación pide confirmación.
- Recibir avisos locales al llegar al 80 % del límite y cuando se exceda. Si un movimiento sobrepasa ambos niveles de una vez, se muestra el aviso de límite excedido.
- Ver un resumen animado: amarillo si no hay límites para el mes, verde si el gasto total está dentro del límite y rojo si lo excede. La barra cambia gradualmente de verde a amarillo y rojo según el avance.

La pantalla principal de presupuestos muestra los del mes actual. El gasto contabilizado se obtiene de los movimientos de tipo gasto que coinciden con la categoría y el mes.

En Android y iOS, los avisos solicitan permiso de notificaciones la primera vez que se alcanza un umbral. Si el permiso no está disponible, la app muestra un aviso en pantalla. Expo Go admite estas notificaciones locales; si se usa una compilación nativa propia, se debe regenerar el build para incluir el módulo.

## Estadísticas

- Cambiar entre meses con las flechas anterior y siguiente.
- Consultar ingresos, gastos y balance neto del mes seleccionado.
- Comparar ingresos y gastos en un gráfico de los últimos seis meses.
- Consultar los gastos agrupados por categoría, con monto y porcentaje del gasto mensual.

## Menú y navegación

El menú permite abrir Finanzas (inicio), Movimientos, Movimientos recurrentes, Categorías, Papelera, Moneda preferida, Presupuestos y Estadísticas. La aplicación está diseñada con navegación adaptable para móvil y web.

## Datos y moneda

Los registros se guardan en una base de datos SQLite local llamada `mi-bolsillo.db`. El perfil de acceso se conserva en el dispositivo; en Android e iOS sus credenciales se guardan con SecureStore. El usuario puede elegir MXN, USD, EUR, CAD, GBP o JPY como moneda preferida y registrar movimientos en las monedas disponibles. Los movimientos conservan el monto y la moneda originales; los balances y reportes convierten los importes almacenados en MXN con la tasa más reciente disponible.

La app consulta la API pública Frankfurter para obtener tasas de referencia. Estas se actualizan conforme las fuentes publican datos y pueden diferir de una cotización instantánea; se guarda la última tasa disponible para consultar la app sin conexión. El acceso local no sincroniza ni recupera cuentas entre dispositivos; la app tampoco ofrece exportación de datos.
