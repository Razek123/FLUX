# Flux · servidor de avisos

Cloudflare Worker (plan gratis) que envía los avisos de pagos a los teléfonos
con Web Push (Android y iPhone con Flux instalada en la pantalla de inicio).

- **Qué guarda:** por teléfono, la suscripción push, la zona horaria, la hora
  del aviso y las fechas con algo que avisar. **No** guarda nombres ni montos.
- **Cómo avisa:** cada hora (minuto 5) revisa quién tiene una fecha hoy y ya
  llegó a su hora; manda un push vacío y la app del teléfono muestra los pagos.
- **Llaves VAPID:** se generan solas la primera vez y viven en el Durable Object;
  no hay secretos que configurar.
- **Despliegue:** Workers Builds conectado a este repositorio, directorio raíz
  `/push`. Cada push a `main` lo vuelve a desplegar.
