# currivo — Generador de CV con IA

Generador de CVs profesionales con Claude AI. Hecho para México y Latinoamérica.

## Stack

- **Next.js 15** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Claude API** (Anthropic) — generación de texto

## Configuración local

```bash
# 1. Instala dependencias
npm install

# 2. Crea tu archivo de variables de entorno
cp .env.example .env.local

# 3. Agrega tu API key de Anthropic
# Obtenla en: https://console.anthropic.com/
# Edita .env.local y pon tu key real en ANTHROPIC_API_KEY

# 4. Corre el servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Deploy en Vercel

1. Sube el repo a GitHub
2. Importa el proyecto en [vercel.com](https://vercel.com)
3. En Vercel → Settings → Environment Variables, agrega:
   - `ANTHROPIC_API_KEY` = tu key real

## Estructura

```
app/
  page.tsx              — Página principal
  layout.tsx            — Layout global
  globals.css           — Estilos globales + variables CSS
  api/
    generate/
      route.ts          — API Route: genera CV con Claude
components/
  Navbar.tsx
  Hero.tsx
  StatsBand.tsx
  HowItWorks.tsx
  Generator.tsx         — Formulario + llamada a Claude
  CVPreview.tsx         — Vista previa del CV
  Pricing.tsx
  Footer.tsx
```

## Obtener tu API Key

1. Ve a [console.anthropic.com](https://console.anthropic.com/)
2. Crea una cuenta o inicia sesión
3. En el menú lateral: **API Keys** → **Create Key**
4. Copia la key y pégala en `.env.local`

> ⚠️ Nunca subas tu `.env.local` al repositorio. Ya está en `.gitignore`.

## Flujo rápido y CV sin registro (dic 2026)

`/crear` abre en **modo rápido** (nombre, puesto, ciudad, email y un cuadro para pegar el CV actual o describir la experiencia). El formulario completo sigue disponible con "Agregar más detalles".

El CV gratis se genera **sin registro**: al pulsar Generar se crea una sesión anónima de Supabase. Antes de la primera descarga se pide un correo (sin contraseña ni espera); Supabase manda un enlace de confirmación y, al abrirlo, la misma cuenta (con su CV) queda permanente.

### Pasos en los paneles antes de desplegar

1. **Supabase → Authentication → Sign In / Providers → Allow anonymous sign-ins**: activarlo. Si está apagado, la app vuelve sola al flujo anterior (registro antes de generar).
2. **Supabase → Authentication → Attack Protection**: activar CAPTCHA (Turnstile) es recomendable para sesiones anónimas. Si lo activas, hay que pasar el `captchaToken` en `signInAnonymously` (no incluido en este cambio).
3. **Supabase → Authentication → Emails → SMTP Settings**: usar SMTP propio (Resend con `hola@resumika.com`). El SMTP por defecto de Supabase solo entrega a miembros del equipo, así que los correos de confirmación no llegarían a usuarios reales.
4. **Supabase → Authentication → URL Configuration → Redirect URLs**: incluir `https://resumika.com/**` para que los enlaces de confirmación regresen a `/crear`.
5. **Supabase → SQL Editor**: ejecutar `db/2026-12-funnel-events.sql` (tabla del embudo). Trae consultas de ejemplo para ver el embudo y los CVs por canal.

### Medición

Eventos en `public.funnel_events`: `crear_view`, `quick_text_focus`, `quick_expand`, `generate_click`, `cv_generated`, `email_saved`, `pdf_download`, `pago_view`, `checkout_start`. Los enlaces de difusión deben llevar `?utm_source=tiktok` (o `facebook`, `canadasurvivalguide`, etc.); el canal también se guarda en `cvs.form_data.utmSource`.
