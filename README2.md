# Mi Bolsillo — funciones para el usuario

Mi Bolsillo ayuda a llevar un registro personal de ingresos y gastos, consultar el balance y controlar presupuestos mensuales. La información se guarda localmente en el dispositivo.

## Inicio

- Consultar el saldo actual, calculado con todos los ingresos y gastos registrados.
- Mostrar u ocultar el saldo en pantalla.
- Ver los ingresos y gastos del mes actual.
- Consultar el gasto del día, de la semana o del mes desde el resumen.
- Abrir rápidamente el registro de un ingreso o un gasto.
- Ver los cuatro movimientos más recientes y hasta dos presupuestos del mes actual.
- Ir desde los accesos del inicio al historial, las estadísticas o los presupuestos.

## Movimientos

El usuario puede registrar ingresos y gastos con un monto mayor que cero, categoría, fecha y una nota opcional de hasta 100 caracteres. La fecha se introduce con el formato `AAAA-MM-DD`.

Categorías disponibles:

- **Gastos:** Comida, Transporte, Salud, Ocio, Hogar y Otros.
- **Ingresos:** Salario, Freelance, Ventas, Regalos y Otros.

Desde **Movimientos**, el usuario puede:

- Ver todos los movimientos o filtrar por ingresos y gastos.
- Mostrar los movimientos del mes actual o de todo el tiempo.
- Editar un movimiento existente.
- Eliminarlo después de confirmar la acción.

## Presupuestos

El usuario puede crear presupuestos con un límite y un periodo mensual en formato `AAAA-MM`. Se permite un presupuesto por categoría y mes.

- Categorías: Comida, Transporte, Salud, Ocio, Hogar y Otros.
- Consultar cuánto se ha gastado por categoría y cuánto queda del límite.
- Ver el avance del gasto y si se excedió el presupuesto.
- Eliminar un presupuesto manteniéndolo presionado y confirmando la acción.

La pantalla principal de presupuestos muestra los del mes actual. El gasto contabilizado se obtiene de los movimientos de tipo gasto que coinciden con la categoría y el mes.

## Estadísticas

- Cambiar entre meses con las flechas anterior y siguiente.
- Consultar ingresos, gastos y balance neto del mes seleccionado.
- Comparar ingresos y gastos en un gráfico de los últimos seis meses.
- Consultar los gastos agrupados por categoría, con monto y porcentaje del gasto mensual.

## Menú y navegación

El menú permite abrir Finanzas (inicio), Movimientos, Presupuestos y Estadísticas. La aplicación está diseñada con navegación adaptable para móvil y web.

## Datos y moneda

Los registros se guardan en una base de datos SQLite local llamada `mi-bolsillo.db`. Los montos se muestran en pesos mexicanos (MXN). La app no ofrece actualmente sincronización en la nube, cuentas de usuario ni exportación de datos.
