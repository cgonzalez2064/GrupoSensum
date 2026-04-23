/*
  Configuración principal del sitio.
  -----------------------------------------------------------------
  RECAPTCHA_SITE_KEY:
    Debe ser una clave pública de Google reCAPTCHA v2 Checkbox.
  CONTACT_ENDPOINT:
    Endpoint del backend JS que recibe el formulario y valida el token.
    En local, el servidor Node incluido expone /api/contact.
*/
window.SENSUM_CONFIG = {
  CONTACT_ENDPOINT: '/api/contact',
  RECAPTCHA_SITE_KEY: '6Le8I8YsAAAAAP-U8Omu01kHG5YgZ3x22-FUQ6OB',
  REQUEST_TIMEOUT_MS: 10000
};
