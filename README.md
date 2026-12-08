# Flux 2.0 — cuentas, tarjetas, MSI y pagos (PWA)

App web progresiva para celular, en español de México. Muestra tu saldo en cuentas y tu
**saldo libre**. Registra gastos, ingresos y transferencias en segundos. Controla tarjetas de
crédito y meses sin intereses, y te recuerda tus pagos con enlace al calendario.
Funciona sin conexión y los datos se guardan solo en el dispositivo.

## Qué hay de nuevo en 2.0

| Función | Dónde está |
|---|---|
| **Cuentas múltiples**: efectivo, débito/banco, ahorro/cajita y tarjeta de crédito (límite, día de corte y de pago) | Inicio → Cuentas · Ajustes → Cuentas y tarjetas |
| **Transferencias** entre cuentas (retiro de cajero, pago de tarjeta, ahorro) que no cuentan como ingreso ni gasto | Botón + → Transferir |
| **Aviso de corte** al pagar con tarjeta: “Entra en el corte del… y se paga hasta el…”, más el crédito disponible | Botón + con una tarjeta elegida |
| **Meses sin intereses** (3, 6, 9, 12, 18): genera las mensualidades como recordatorios “Laptop (2/12 MSI)” | Botón + → tarjeta → Plazo |
| **Pago de tarjeta automático**: cada tarjeta calcula su pago para no generar intereses por corte | Pagos · detalle de la tarjeta |
| **Ciclo mensual, quincenal o semanal**: saldo libre, presupuesto diario, estadísticas y topes se calculan por ciclo | Ajustes → Ciclo financiero |
| **¿Me alcanza?**: simula una compra (contado o MSI) con semáforo Viable / Ajustado / Riesgo de sobregiro | Inicio, botón + y acceso directo del ícono |
| **Presupuestos por categoría** con barras verde/ámbar/rojo | Estadísticas · Ajustes |
| **Apartados** (sobres): dinero separado que se resta del saldo libre sin mover tu banco | Inicio → Apartados |
| **Pegar notificación**: lee SMS o avisos de BBVA, Nu, Santander, Banamex, Mercado Pago, Hey Banco y otros | Botón + → Pegar notificación |
| **Categorías propias** con emoji o ícono y color; las más usadas aparecen primero | Ajustes → Categorías |
| **PIN de 4 dígitos** y opción de iniciar con montos ocultos (`$ ••••`) | Ajustes → Privacidad |
| **Gasto hormiga gamificado**: cuánto llevas de menos que el ciclo anterior, con botón para apartarlo | Inicio |
| **Bienvenida de 3 pasos** (cuentas, ciclo y privacidad) o datos de ejemplo de 6 meses | Primera vez que abres la app |

## Novedades 2.5 · el pago se descuenta al pagarlo
- **Saldo libre** = lo que hay en tus cuentas menos tus apartados. Baja en el momento en que registras un gasto o marcas un pago como pagado, en la cuenta de la que salió.
- **Después de tus pagos** = saldo libre menos lo que tienes por pagar (hasta tu fecha de corte, incluidos vencidos). Es la cifra segura para gastar y la que usan “¿Me alcanza?” y el presupuesto de hoy.
- Cada banco muestra saldo, saldo libre, por pagar y después de pagos.
- Al pagar eliges **de dónde sale** (cada cuenta muestra su libre, o puedes usar un apartado) y ves **Así queda tu dinero** antes de confirmar.

## Novedades 2.3 · Inicio claro: cuánto es realmente tuyo
- **Libre para gastar** es ahora el número grande: saldo de tus cuentas − apartados − pagos hasta tu fecha de corte. Una barra lo reparte en libre (verde), apartado (morado) y pagos (amarillo).
- **Dónde está tu dinero**: tres totales que se tocan para filtrar (**Total**, **Bancos** y **Efectivo**) y, debajo, cada cuenta con su **saldo real** y su **libre** sin deslizar nada. Si un banco tiene apartados o pagos, se ve cuánto necesita de cada uno.
- Las tarjetas de crédito aparecen como lo que debes, aparte del dinero propio.
- Aviso cuando un apartado o un pago no tiene cuenta asignada, para que el libre de cada banco sea exacto. Los apartados nuevos se crean en tu cuenta principal.
- Apartados en Inicio como un resumen; el detalle se abre en su propia lista.
- Botón **?** en cada sección con una explicación corta.

## Novedades 2.2 · avisos con la app cerrada (Android y iPhone)

- **Servidor de avisos** (carpeta `push/`, Cloudflare Workers gratis): cada hora revisa a quién le toca
  aviso y le manda un push. Funciona con la app cerrada en Android y en iPhone (iOS 16.4 o más, con
  Flux agregada a la pantalla de inicio).
- **Hora del aviso** a elegir: 7:00, 9:00, 13:00, 18:00 o 21:00.
- **Privacidad:** el servidor solo guarda la suscripción push del teléfono, la zona horaria, la hora y
  las fechas con aviso. El push viaja vacío; el teléfono arma el texto con sus propios datos.
- Si el servidor no responde, Flux sigue avisando al abrirla (y en Android, en segundo plano).
- **Servidor en línea:** `https://flux.razieldlc.workers.dev` (Worker `flux` en Cloudflare, se vuelve a publicar solo con cada cambio en `push/`).

## Novedades 2.1

- **Pagos por mes.** La pestaña Pagos muestra *Este mes* (incluye vencidos), *Próximos*, *Vencidos* y *Pagados*. Al pagar un recurrente, el siguiente se va a *Próximos* y regresa a *Este mes* cuando empieza su mes. Desde *Próximos* se puede **adelantar** un pago.
- **Avisos en el celular.** *Pagos → Avisos* (o *Ajustes → Avisos de pagos*): avisa N días antes (el mismo día, 1 o 3), el día que vence y si se pasó. Al tocar el aviso se abre el pago listo para registrar.
  - Con la app abierta: en cualquier teléfono con permiso de notificaciones.
  - Con la app cerrada: Android con Chrome y Flux instalada (Periodic Background Sync). El teléfono decide cuándo revisa; suele ser varias veces al día, no a una hora exacta.
  - iPhone con la app cerrada, o a una hora exacta: requiere un servidor de avisos (Web Push), aún no incluido.
- **La app es tu calendario.** El calendario muestra la agenda completa del mes. Exportar a Google/Apple/Outlook quedó como opción en el menú ⋯ de cada pago y en *Ajustes*.
- **Aviso en Inicio** de lo que vence hoy o mañana, con botón para pagar.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Toda la app (HTML + CSS + JavaScript, sin dependencias) |
| `manifest.webmanifest` | Nombre, colores, íconos, accesos directos y capturas para instalar |
| `sw.js` | Service worker: funciona sin conexión (versión de caché `flux-v2.1.0`; también revisa los avisos) |
| `icons/` | Íconos de la app |
| `screenshots/` | Capturas que Android muestra al instalar |

## Actualizar desde Flux 1.0

1. Reemplaza los archivos publicados por los de esta carpeta. Usa la misma dirección para que los
   datos se conserven.
2. Al abrir la app, Flux migra los datos de `flux.db.v1` a `flux.db.v2`:
   - crea la cuenta **“Efectivo / Principal”** con tu saldo exacto;
   - si usabas crédito, crea una **“Tarjeta de crédito”**: las compras a crédito pasan a esa
     tarjeta y los pagos de tarjeta se vuelven transferencias;
   - conserva todos tus movimientos y recordatorios, y deja el ciclo en **mensual**, como en 1.0.
3. La copia `flux.db.v1` **no se borra**: queda como respaldo en el teléfono.
4. Después de migrar, abre la tarjeta, escribe su límite y sus días de corte y de pago, y ajusta
   la deuda si no coincide con tu banco. Flux no conocía esos datos en 1.0.

Como `sw.js` cambió de versión, los teléfonos con Flux instalado reciben la 2.0 la próxima vez que
abren la app con internet (a veces hace falta cerrarla y abrirla de nuevo).

## Publicar (gratis)

Una PWA solo se instala si se sirve por **HTTPS**. El **PIN** también lo requiere, porque usa Web
Crypto.

- **Netlify Drop:** entra a <https://app.netlify.com/drop> y arrastra la carpeta `flux`.
- **GitHub Pages:** sube el contenido a un repositorio, ve a *Settings → Pages*, rama `main`,
  carpeta `/ (root)`.
- **Cloudflare Pages o Vercel:** crea un proyecto y sube la carpeta, sin comando de compilación.

## Instalar en el teléfono

- **Android (Chrome):** abre la dirección y toca el aviso “Instala Flux” o menú ⋮ → *Instalar app*.
  Al mantener presionado el ícono aparecen Nuevo gasto, ¿Me alcanza?, Nuevo ingreso y Pagos.
- **iPhone (Safari):** abre la dirección → *Compartir* → *Agregar a inicio*.

## Cómo calcula Flux

- **Saldo en cuentas:** suma de efectivo, débito y ahorro. Las tarjetas se muestran aparte como deuda.
- **Saldo libre:** dinero de las cuentas que “suman al saldo libre”, menos los pagos pendientes
  hasta el fin del ciclo (o 7/15/30 días, según Ajustes), incluidos los vencidos, menos los
  apartados.
  - Un pago que se carga a una tarjeta (por ejemplo, Netflix) no aparta efectivo: llega en el
    pago de esa tarjeta.
  - Un apartado guardado en una cuenta de ahorro que no suma al saldo libre no se descuenta dos veces.
- **Presupuesto diario sugerido:** saldo disponible menos pagos hasta fin de ciclo y apartados,
  dividido entre los días que faltan. No cambia con cada gasto del mismo día.
- **Tarjetas:**
  - una compra entra en el primer corte que ocurre en su fecha o después, y se paga en el siguiente
    día límite;
  - el **pago para no generar intereses** = deuda de contado al corte − pagos hechos después del
    corte. Si el corte aún no llega, el monto aparece como **estimado**;
  - si pagas desde la app de tu banco y registras la transferencia, el recordatorio se marca solo
    como cubierto.
- **MSI:** la compra completa ocupa tu límite de crédito, pero en estadísticas y presupuestos cuenta
  **una mensualidad por corte**. Cada mensualidad es un recordatorio aparte. Si ya pagaste alguna,
  solo puedes cambiar la categoría y la nota de la compra.
- **Semáforo “¿Me alcanza?”:**
  - *Riesgo de sobregiro*: el saldo libre queda negativo o se excede el crédito disponible;
  - *Ajustado*: el presupuesto diario baja más de 25% o queda por debajo de tu gasto diario
    promedio (últimos 3 ciclos);
  - *Viable*: en cualquier otro caso.
- **Cambio de ciclo:** los topes de presupuesto se ajustan en proporción (mensual → quincenal = ÷2).

## Importador de notificaciones: qué esperar

El texto se analiza en el teléfono, sin enviarse a ningún servidor. Flux reconoce:
- montos como `$1,299.00`, `MXN 500` o `250.00 pesos`, e ignora los de “saldo disponible”;
- si fue **cargo o abono**;
- el **comercio**;
- la **terminación de tarjeta**, que liga el movimiento a tu cuenta si registraste esos 4 dígitos;
- la fecha;
- una categoría sugerida (OXXO → Antojos, Uber → Transporte, Amazon → Compras…).

Los **retiros en cajero** se proponen como transferencia a tu cuenta de efectivo.

Siempre se revisa antes de guardar. Los formatos de los bancos cambian. Las reglas se probaron con
mensajes de ejemplo que imitan los formatos comunes, no con mensajes reales de cada banco. Si uno no
se reconoce bien, guarda un ejemplo (sin datos sensibles) para ajustar la regla.

## Privacidad y seguridad

- El PIN se guarda como hash **PBKDF2-SHA-256** con sal y 150 000 iteraciones, nunca en texto.
- Tras 5 intentos fallidos, la app espera 30 segundos (y más con cada serie).
- Al volver a la app después de más de 1 minuto en segundo plano, pide el PIN de nuevo.
- **Es una pantalla de privacidad, no cifrado:** los datos en `localStorage` no se cifran y un PIN
  de 4 dígitos no resiste un ataque con acceso al almacenamiento del navegador.
- Si olvidas el PIN, solo puedes entrar borrando los datos. Exporta respaldos desde *Ajustes →
  Respaldo y datos*.

## Migración futura a la nube (Firebase)

Toda lectura y escritura pasa por el objeto `Store` en `index.html`:

- `Store.adapter` (`read` / `write`) — reemplázalo por uno de Firestore;
- `stamp(coleccion, entidad)` pone `updatedAt` y agrega el `id` a `meta.sync.dirty`;
- `Store.markDeleted()` guarda eliminaciones (tombstones) en `meta.sync.deleted`;
- `Store.pendingChanges()` devuelve solo lo modificado y lo eliminado para subirlo;
- `Store.ackSynced()` limpia la cola y fija `lastSyncedAt`;
- `Store.syncStatus`: `local` | `syncing` | `synced` | `error`.

Las colecciones `accounts`, `categories`, `transactions`, `reminders` y `envelopes` se vuelven
colecciones de Firestore tal cual, agregando `userId`. Los montos son enteros en centavos, las
fechas `YYYY-MM-DD` y cada entidad tiene `id`, `createdAt` y `updatedAt`.

## Probar en tu computadora

```bash
cd flux
python3 -m http.server 8080
# abre http://localhost:8080  (localhost cuenta como seguro: PIN y modo sin conexión funcionan)
```

## Publicar una actualización

1. Modifica `index.html`.
2. En `sw.js`, cambia `VERSION` (por ejemplo `flux-v2.0.1`).
3. Vuelve a subir los archivos.

## Límites conocidos

- Avisos con la app cerrada solo en Android (Chrome, app instalada) y sin hora exacta; en iPhone
  solo al abrir la app. Para ambos casos completos hace falta un servidor de Web Push.
- Una sola moneda a la vez.
- El cálculo de la tarjeta usa lo que registras en Flux. Si no registras todas las compras, el pago
  calculado diferirá del estado de cuenta; puedes cambiar el monto al pagar.
