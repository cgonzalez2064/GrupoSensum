# Montaje local detallado

## 1) Requisitos

- Node.js 18 o superior
- Una cuenta SMTP funcional
- Un par de claves de Google reCAPTCHA v2 Checkbox

## 2) Instalación

Desde la carpeta del proyecto:

```bash
npm install
```

## 3) Variables de entorno

Copia el archivo de ejemplo:

```bash
cp .env.example .env
```

Completa estos valores en `.env`:

- `CONTACT_TO_EMAIL=test@sensumconstrucciones.com`
- `RECAPTCHA_SITE_KEY`
- `RECAPTCHA_SECRET_KEY`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM_EMAIL`

## 4) Configura la clave pública del frontend

Abre `assets/js/config.js` y reemplaza:

```js
RECAPTCHA_SITE_KEY: 'YOUR_RECAPTCHA_V2_SITE_KEY'
```

por tu site key real.

## 5) Cómo obtener Google reCAPTCHA v2 Checkbox

1. Ve al panel de Google reCAPTCHA.
2. Registra tu dominio o entorno local.
3. Selecciona **reCAPTCHA v2** y luego **"I'm not a robot" Checkbox**.
4. Obtén:
   - **Site key** para el frontend
   - **Secret key** para el backend

Para pruebas locales, registra `localhost` dentro de los dominios permitidos.

## 6) Ejecutar en local

```bash
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## 7) Flujo del formulario

- El frontend valida campos.
- El usuario resuelve reCAPTCHA.
- `assets/js/app.js` envía un POST a `/api/contact`.
- `server.js` valida el token con Google.
- Si Google responde exitosamente, el servidor envía el correo vía SMTP.

## 8) Cambiar el correo destino

Por defecto el proyecto usa:

```env
CONTACT_TO_EMAIL=test@sensumconstrucciones.com
```

Puedes reemplazarlo por otro correo cuando lo necesites.

## 9) Cambiar colores

Edita las variables CSS al inicio de `assets/css/styles.css`:

```css
:root {
  --color-primary: #F97316;
  --color-primary-soft: #FB923C;
  --color-primary-hover: #EA580C;
  --color-title: #1F2937;
  --color-text: #374151;
}
```

## 10) Reemplazar el logotipo

Sustituye `assets/img/logo-placeholder.svg` por el archivo final y conserva el mismo nombre, o actualiza el `src` en `index.html`.

## 11) Producción

Para producción puedes reutilizar este mismo backend Node.js o migrar la lógica de `server.js` a:

- una función serverless
- un servicio Express más amplio
- un backend corporativo existente

Lo importante es conservar la verificación del token de Google en el servidor y nunca exponer la `RECAPTCHA_SECRET_KEY` en el navegador.
