# Villa MCJ (Guamal, Meta) — Frontend Web

Portal web editorial, motor de reservas directas, portal de cliente (`/mi-cuenta` y `/reservar/mi-reserva`) y panel administrativo multi-rol (`/admin/*`) de **Villa MCJ** en Vereda Las Violetas, Guamal, Meta. Construido con **Astro 7**, **React 19**, **Tailwind CSS 4**, **Framer Motion**, **Lenis** y **Nanostores**.

> Documentación completa del ecosistema: [../DOCUMENTACION_TECNICA.md](../DOCUMENTACION_TECNICA.md)  
> Bitácora detallada de UI: [BITACORA.md](BITACORA.md)

## Páginas y Flujos (31 rutas estáticas)
- **Editorial público:** `/`, `/alojamiento`, `/alojamiento/[id]`, `/experiencia`, `/galeria`, `/guamal`, `/contacto`.
- **Legales (Colombia):** `/privacidad`, `/terminos`, `/politica-turismo`.
- **Motor de reservas:** `/reservar`, `/reservar/disponibilidad`, `/reservar/checkout`, `/reservar/confirmacion`, `/reservar/mi-reserva` (búsqueda por código con verificación de correo para pago/cancelación).
- **Cuentas y roles:** `/login` (Login, Registro de cliente y selector multi-rol), `AuthModal`, menú de sesión en `Navbar` (rol activo, switcher con step-up y logout) y `/mi-cuenta` (`ClientAccountPanel`: reservas propias, historial de pagos, perfil y cambio de contraseña).
- **Panel administrativo (`/admin/*`):** Dashboard, Reservas, Calendario, Huéspedes y Consultas, Pagos, **Casas** (admin), **Usuarios y Equipo** (admin), **Reportes CSV** (admin) y **Configuración** (admin).

## Estructura (`src/`)
- `pages/` — Rutas Astro (públicas, reservas, legales y `/admin/*`).
- `layouts/` — `BaseLayout.astro` (público + verificación de sesión `/auth/me`) y `AdminLayout.astro` (guardia de rol + sidebar).
- `components/` — `editorial/`, `layout/`, `auth/`, `booking/`, `common/` (`ConciergeWidget`), `home/`, `admin/`.
- `store/` — `authStore`, `reservationStore`, `settingsStore`, `uiStore`.
- `services/api.ts` — Cliente REST centralizado (`apiFetch`, `handleUnauthorized`, `authNoBodyHeaders`).
- `utils/` — `bookingEngine`, `constants`, `exportToExcel`, `formatters`.

## Variables de Entorno
- `PUBLIC_API_URL` (default prod: `https://api-villamcj.markivo.site/api`; local: `http://localhost:3000/api`).
- `PUBLIC_WHATSAPP_NUMBER`, `PUBLIC_LEGAL_NAME`, `PUBLIC_NIT`, `PUBLIC_RNT_NUMBER`, `PUBLIC_PLAUSIBLE_DOMAIN`, `PUBLIC_GA_MEASUREMENT_ID` (opcionales).

## Scripts
| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor local (`http://localhost:4321`). |
| `npm run build` | Compila el sitio estático en `dist/` (incluye `sitemap-index.xml`). |
| `npm run preview` | Previsualiza `dist/` localmente. |
