# Integración Bot de Telegram → Vitrina HILVAN · Cartago

Este documento define el contrato HTTP para que el **bot de Telegram** (que procesa la nota de voz y foto de la costurera) publique prendas directamente en la vitrina web **HILVAN · Cartago** sin doble trabajo.

---

## 1. Variables de entorno

Copia `.env.example` a `.env.local` y configura:

```env
# Enlace público del bot de Telegram (usado en los botones "Publicar en Telegram")
NEXT_PUBLIC_TELEGRAM_BOT_URL=https://t.me/tu_bot_de_cartago

# Secreto compartido opcional para proteger el endpoint de publicación
TELEGRAM_WEBHOOK_SECRET=tu-secreto-seguro
```

---

## 2. Consultar talleres verificados (`GET /api/workshops`)

El bot puede consultar los `slug` válidos de los talleres registrados en Cartago:

```bash
curl http://localhost:3000/api/workshops
```

Slugs iniciales disponibles:
- `taller-martha` — Taller Doña Martha (Bordado y Deshilado · El Prado)
- `modas-clara` — Modas Clara (Modistería a Medida · Centro)
- `confecciones-valle` — Confecciones Valle (Confección por Lotes · Santa Ana)
- `deshilados-rosa` — Deshilados Rosa (Bordado y Deshilado · Guadalupe)
- `hilo-y-aguja` — Hilo y Aguja (Arreglos y Transformaciones · Cámbulos)

---

## 3. Publicar una prenda desde Telegram (`POST /api/garments`)

Cuando la costurera confirme la publicación tras enviar su audio y foto al bot, el bot envía una petición `POST`:

- **URL:** `POST /api/garments`
- **Headers:**
  - `Content-Type: application/json`
  - `x-telegram-secret: <TELEGRAM_WEBHOOK_SECRET>` *(obligatorio solo si `TELEGRAM_WEBHOOK_SECRET` está definido en el servidor)*

### Payload JSON (`TelegramPublishPayload`)

```json
{
  "workshopSlug": "taller-martha",
  "title": "Blusa Deshilada Primavera",
  "craftId": "bordado",
  "priceMinCop": 165000,
  "priceLabel": "Desde $165.000 COP",
  "fabric": "Lino 100% natural",
  "technique": "Deshilado y calado manual en bastidor",
  "turnaroundDays": 4,
  "readyToShip": true,
  "description": "Blusa tejida y deshilada a mano en Cartago, lista para entrega o encargo en tu talla.",
  "imageUrl": "https://tu-cdn-o-storage/foto-prenda.jpg",
  "audioSummary": "Blusa blanca en lino con deshilado en el escote, 9 horas de trabajo manual."
}
```

### Valores permitidos para `craftId`
- `"bordado"` — Bordado y Deshilado
- `"medida"` — Modistería a Medida
- `"lotes"` — Confección por Lotes
- `"arreglos"` — Arreglos y Transformaciones

### Respuesta exitosa (`201 Created`)

```json
{
  "ok": true,
  "garment": {
    "id": "tg-...",
    "slug": "blusa-deshilada-primavera-...",
    "source": "telegram",
    "...": "..."
  }
}
```

La prenda queda persistida en `data/telegram-garments.json` y aparece inmediatamente en **El Perchero Vivo** (`/`) con la etiqueta **"Nuevo · Telegram"** y en el perfil público del taller (`/talleres/<workshopSlug>`).

---

## 4. Consultar catálogo vivo (`GET /api/garments`)

Admite filtros opcionales por oficio (`?craft=bordado`) o taller (`?workshop=taller-martha`):

```bash
curl "http://localhost:3000/api/garments?craft=bordado"
```
