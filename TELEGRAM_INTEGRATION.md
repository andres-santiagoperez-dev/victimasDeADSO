# Integración Bot de Telegram / n8n → Vitrina HILVAN · Cartago

Este documento define el contrato HTTP para que el flujo de **Telegram / n8n (`Bot_Costureras_Cartago`)** publique y actualice prendas directamente en la vitrina web **HILVAN · Cartago** con idempotencia, control de stock y soporte para imágenes PNG transparentes sin gancho.

---

## 1. Variables de entorno

Copia `.env.example` a `.env.local` y configura:

```env
# Enlace público del bot de Telegram (usado en los botones "Publicar en Telegram")
NEXT_PUBLIC_TELEGRAM_BOT_URL=https://t.me/tu_bot_de_cartago

# Token Bearer recomendado para autenticar n8n contra POST /api/garments
HILVAN_API_TOKEN=tu-token-seguro

# Secreto heredado opcional (header x-telegram-secret, compatible durante transición)
TELEGRAM_WEBHOOK_SECRET=tu-secreto-seguro
```

> Si `HILVAN_API_TOKEN` o `TELEGRAM_WEBHOOK_SECRET` están definidos, `POST /api/garments` exige un token válido (comparado con `crypto.timingSafeEqual`).

---

## 2. Consultar talleres verificados (`GET /api/workshops`)

El bot puede consultar los `slug` válidos de los talleres registrados en Cartago:

```bash
curl http://localhost:3000/api/workshops
```

Los **5 `workshop_slug` válidos**:
- `taller-martha` — Taller Doña Martha (Bordado y Deshilado · El Prado)
- `modas-clara` — Modas Clara (Modistería a Medida · Centro)
- `confecciones-valle` — Confecciones Valle (Confección por Lotes · Santa Ana)
- `deshilados-rosa` — Deshilados Rosa (Bordado y Deshilado · Guadalupe)
- `hilo-y-aguja` — Hilo y Aguja (Arreglos y Transformaciones · Cámbulos)

---

## 3. Publicar o actualizar una prenda desde n8n (`POST /api/garments`)

- **URL:** `POST /api/garments`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <HILVAN_API_TOKEN>` *(también acepta `x-telegram-secret: <TELEGRAM_WEBHOOK_SECRET>` por compatibilidad)*

### Payload JSON recomendado para n8n (`Armar Payload Final`)

```json
{
  "external_id": "tg-74839201-msg-452",
  "costurera": {
    "workshop_slug": "taller-martha",
    "nombre": "Doña Martha Lucía",
    "telegram_id": "74839201",
    "whatsapp": "573104558210"
  },
  "prenda": {
    "titulo": "Blusa Deshilada Primavera",
    "precio_cop": 165000,
    "costo_produccion_cop": 92000,
    "tiempo_horas": 9,
    "stock": 3,
    "foto_url": "https://tu-storage-publico/prendas/blusa-primavera.png",
    "oficio": "bordado",
    "tela": "Lino 100% natural",
    "tecnica": "Deshilado y calado manual en bastidor",
    "dias_entrega": 2,
    "descripcion": "Blusa tejida y deshilada a mano en Cartago, lista para entrega o encargo en tu talla.",
    "tallas": ["S", "M", "L"],
    "color": "Blanco",
    "resumen_audio": "Blusa blanca en lino con deshilado en el escote, 9 horas de trabajo manual.",
    "has_built_in_hanger": false
  }
}
```

### Reglas clave del contrato

1. **Taller por defecto (`taller-martha`) y modo taller único:**
   - Si `costurera.workshop_slug` viene vacío, se omite o no coincide con un taller existente, la prenda se asocia automáticamente a **Taller Doña Martha (`taller-martha`)** en lugar de devolver `400`.
   - Si defines `TELEGRAM_SINGLE_WORKSHOP_MODE=true`, todas las publicaciones se asignan siempre al taller por defecto (`taller-martha`, o el definido en `TELEGRAM_DEFAULT_WORKSHOP_SLUG`).
2. **Idempotencia y actualización (upsert por `external_id`):**
   - Si no existe una prenda con ese `external_id`, se crea al inicio del catálogo y responde **`201 Created`** con `"action": "created"`.
   - Si ya existe ese `external_id`, actualiza precio, stock, foto y metadatos sobre el mismo registro sin duplicarlo y responde **`200 OK`** con `"action": "updated"`.
3. **Coherencia de `stock` y `readyToShip`:**
   - `prenda.stock` se respeta tal cual (incluyendo `0`). El servidor **no** inventa stock por defecto.
   - Si no se envía `ready_to_ship`, se deriva automáticamente como `stock > 0`:
     - `stock: 0` → `readyToShip: false` (se muestra como **"Bajo pedido"**).
     - `stock: 1` → **"Última unidad"**.
     - `stock: 2` → **"Últimas 2 uds."**.
     - `stock >= 3` → **"N en stock"**.
4. **Privacidad de costos internos:**
   - `costo_produccion_cop` se guarda internamente en `data/telegram-garments.json`, pero **se omite** en las respuestas públicas (`GET /api/garments` y vistas SSR) para no exponer el costo de producción al cliente final.
5. **Gancho en las fotos (`has_built_in_hanger`):**
   - Por defecto `has_built_in_hanger` es `true` para publicaciones de Telegram/n8n, y el UI desactiva `HangerOverlay` en prendas con `source === "telegram"`, `externalId` con prefijo `"tg-"` o `hasBuiltInHanger === true` para evitar doble gancho sobre fotos que ya traen gancho integrado.
   - Usa siempre una URL pública (Cloudinary, Supabase Storage, S3/R2, etc.), nunca URLs temporales de `api.telegram.org/file/bot<TOKEN>/...`.
6. **Valores permitidos para `oficio` (`craftId`):**
   - `"bordado"` — Bordado y Deshilado
   - `"medida"` — Modistería a Medida
   - `"lotes"` — Confección por Lotes
   - `"arreglos"` — Arreglos y Transformaciones
   - *(Si se omite en el payload de n8n, usa el oficio principal del taller).*

### Respuesta exitosa (`201 Created` o `200 OK`)

```json
{
  "ok": true,
  "action": "created",
  "external_id": "tg-74839201-msg-452",
  "garment": {
    "id": "tg-1742...",
    "slug": "blusa-deshilada-primavera-12345",
    "title": "Blusa Deshilada Primavera",
    "priceMinCop": 165000,
    "priceLabel": "$165.000 COP",
    "stock": 3,
    "readyToShip": true,
    "workshopSlug": "taller-martha",
    "source": "telegram",
    "hasBuiltInHanger": false
  },
  "catalogUrl": "/perchero?taller=taller-martha"
}
```

La prenda queda persistida en `data/telegram-garments.json`, se revalidan las rutas (`/`, `/perchero`, `/oficios`, `/talleres` y `/talleres/<workshop_slug>`) y `/perchero` también refresca automáticamente el catálogo al volver a enfocar la pestaña.

### Compatibilidad con formato plano heredado

`POST /api/garments` sigue aceptando el payload plano anterior (`workshopSlug`, `title`, `craftId`, `priceMinCop`, `description`, `imageUrl`, `stock`, `externalId`, `hasBuiltInHanger`).

---

## 4. Consultar catálogo vivo (`GET /api/garments`)

Admite filtros opcionales por oficio (`?craft=bordado`), taller (`?workshop=taller-martha`), talla (`?size=M`), color (`?color=blanco`), entrega inmediata (`?ready=true`) o stock disponible (`?inStock=true`):

```bash
curl "http://localhost:3000/api/garments?workshop=taller-martha&inStock=true"
```
