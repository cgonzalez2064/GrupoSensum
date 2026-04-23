# QA Report adicional

## Cambios aplicados

- Se agregó una sección de **Nuestras empresas** con foco en valor y menos contenido placeholder.
- Se añadieron **valores**, **misión** y **visión** de Grupo Sensum.
- El bloque de **Soluciones** ahora usa 4 cards con animación sutil al entrar en viewport y hover controlado.
- El formulario migró a una implementación correcta con:
  - frontend en JavaScript vainilla
  - Google reCAPTCHA v2 Checkbox renderizado explícitamente
  - backend Node.js para verificar el token
  - envío de correo por SMTP a `test@sensumconstrucciones.com`
- Se actualizaron enlaces de teléfono, WhatsApp y Google Maps.

## Pruebas realizadas

### Estructura
- [x] `index.html` existe
- [x] `assets/css/styles.css` existe
- [x] `assets/js/config.js` existe
- [x] `assets/js/app.js` existe
- [x] `server.js` existe
- [x] `.env.example` existe
- [x] `package.json` existe

### Navegación
- [x] Secciones con id válidos: `inicio`, `grupo`, `empresas`, `soluciones`, `contacto`
- [x] Botón “volver arriba” presente
- [x] Enlaces internos usan anclas SPA

### Contacto
- [x] `mailto:` apunta a `test@sensumconstrucciones.com`
- [x] `tel:` configurado en ambos números
- [x] `wa.me` configurado con el número móvil público
- [x] enlace de ubicación usa Google Maps

### Validaciones
- [x] Validación de nombre, correo, teléfono, asunto y mensaje
- [x] Honeypot anti-spam presente
- [x] Bloqueo básico de patrones sospechosos en frontend y backend
- [x] Validación de reCAPTCHA delegada al servidor

### Sintaxis
- [x] `node --check server.js`
- [x] `node --check assets/js/app.js`
- [x] `node --check assets/js/config.js`

## Notas importantes

1. El formulario no puede enviar correos reales hasta que el archivo `.env` tenga valores SMTP válidos.
2. reCAPTCHA no se mostrará correctamente hasta que se reemplace la clave pública en `assets/js/config.js` y la secreta en `.env`.
3. Para pruebas reales en local, `localhost` debe estar permitido dentro de la configuración del sitio en reCAPTCHA.
