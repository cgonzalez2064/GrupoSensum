# Grupo Sensum

Sitio web corporativo para Grupo Sensum, construido con HTML, CSS, Bootstrap 5.3, Bootstrap Icons y JavaScript vainilla.

## Incluye

- Landing page SPA con navegación por secciones.
- Sección de valores, misión, visión y empresas del grupo.
- Animaciones sutiles en el bloque de soluciones.
- Formulario funcional con backend en Node.js.
- Verificación real de Google reCAPTCHA v2 Checkbox.
- Envío de correos vía SMTP a `test@sensumconstrucciones.com`.

## Estructura

```text
grupo-sensum-static/
├── assets/
│   ├── css/
│   │   └── styles.css
│   ├── img/
│   │   └── logo-placeholder.svg
│   └── js/
│       ├── app.js
│       └── config.js
├── docs/
│   ├── LOCAL_SETUP.md
│   └── QA_REPORT.md
├── .env.example
├── index.html
├── package.json
├── robots.txt
├── server.js
└── sitemap.xml
```

## Inicio rápido

1. Copia `.env.example` como `.env`.
2. Completa las credenciales SMTP y reCAPTCHA.
3. Actualiza la clave pública en `assets/js/config.js`.
4. Ejecuta:

```bash
npm install
npm run dev
```

5. Abre `http://localhost:3000`.

Consulta `docs/LOCAL_SETUP.md` para la guía completa.
