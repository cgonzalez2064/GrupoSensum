/*
  Backend mínimo en Node.js (sin PHP ni framework adicional)
  -----------------------------------------------------------------
  Responsabilidades:
  - Servir archivos estáticos del sitio.
  - Recibir el formulario en /api/contact.
  - Verificar el token de Google reCAPTCHA v2 con la clave secreta.
  - Enviar el correo por SMTP a test@sensumconstrucciones.com.

  Requisitos:
  - Node.js 18+
  - Variables del archivo .env
*/
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URLSearchParams } = require('node:url');
const nodemailer = require('nodemailer');
require('dotenv').config();

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = __dirname;
const PUBLIC_DIR = ROOT_DIR;
const MAX_BODY_SIZE = 1024 * 1024;
const CONTACT_EMAIL = process.env.CONTACT_TO_EMAIL || 'test@sensumconstrucciones.com';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon'
};

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || 'false') === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

const server = http.createServer(async (req, res) => {
  try {
    if (!req.url || !req.method) {
      return json(res, 400, { success: false, message: 'Solicitud inválida.' });
    }

    const requestUrl = new URL(req.url, `http://${req.headers.host}`);

    if (requestUrl.pathname === '/api/contact') {
      if (req.method !== 'POST') {
        return json(res, 405, { success: false, message: 'Método no permitido.' });
      }
      return handleContactRequest(req, res);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return json(res, 405, { success: false, message: 'Método no permitido.' });
    }

    return serveStaticAsset(requestUrl.pathname, res);
  } catch (error) {
    console.error('Server error:', error);
    return json(res, 500, { success: false, message: 'Error interno del servidor.' });
  }
});

server.listen(PORT, () => {
  console.log(`Grupo Sensum local server running at http://localhost:${PORT}`);
});

async function handleContactRequest(req, res) {
  try {
    const body = await readJsonBody(req);
    const payload = sanitizePayload(body);
    const validation = validatePayload(payload);

    if (!validation.valid) {
      return json(res, 400, { success: false, message: validation.message });
    }

    const recaptchaOk = await verifyRecaptcha(payload.recaptchaToken);
    if (!recaptchaOk) {
      return json(res, 400, { success: false, message: 'No se pudo validar reCAPTCHA. Intenta nuevamente.' });
    }

    await sendContactEmail(payload);
    return json(res, 200, { success: true, message: 'Mensaje enviado correctamente.' });
  } catch (error) {
    console.error('Contact error:', error);
    const message = error instanceof Error ? error.message : 'No fue posible enviar el mensaje.';
    return json(res, 500, { success: false, message });
  }
}

function serveStaticAsset(requestPath, res) {
  let filePath = requestPath === '/' ? path.join(PUBLIC_DIR, 'index.html') : path.join(PUBLIC_DIR, requestPath);
  filePath = path.normalize(filePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    return json(res, 403, { success: false, message: 'Acceso denegado.' });
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      return json(res, 404, { success: false, message: 'Archivo no encontrado.' });
    }

    const extension = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[extension] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=3600'
    });

    fs.createReadStream(filePath).pipe(res);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let rawBody = '';

    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > MAX_BODY_SIZE) {
        reject(new Error('El cuerpo de la solicitud excede el límite permitido.'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        resolve(JSON.parse(rawBody || '{}'));
      } catch {
        reject(new Error('El cuerpo enviado no es JSON válido.'));
      }
    });

    req.on('error', reject);
  });
}

function sanitizePayload(payload) {
  const clean = (value, maxLength = 1200) => String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);

  return {
    fullName: clean(payload.fullName, 80),
    email: clean(payload.email, 120),
    phone: clean(payload.phone, 25),
    company: clean(payload.company, 120),
    subject: clean(payload.subject, 120),
    message: clean(payload.message, 1200),
    website: clean(payload.website, 120),
    recaptchaToken: clean(payload.recaptchaToken, 4096)
  };
}

function validatePayload(payload) {
  if (!payload.fullName || payload.fullName.length < 3) {
    return { valid: false, message: 'Ingresa un nombre válido.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(payload.email)) {
    return { valid: false, message: 'Ingresa un correo válido.' };
  }
  if (!/^[0-9+()\-\s]{7,25}$/.test(payload.phone)) {
    return { valid: false, message: 'Ingresa un teléfono válido.' };
  }
  if (!payload.subject || payload.subject.length < 3) {
    return { valid: false, message: 'Ingresa un asunto válido.' };
  }
  if (!payload.message || payload.message.length < 20) {
    return { valid: false, message: 'Ingresa un mensaje más detallado.' };
  }
  if (payload.website) {
    return { valid: false, message: 'Se detectó un envío no válido.' };
  }
  if (!payload.recaptchaToken) {
    return { valid: false, message: 'Completa reCAPTCHA antes de enviar.' };
  }
  const suspiciousPattern = /<script|javascript:|onerror=|onload=|union\s+select|drop\s+table|insert\s+into/gi;
  const joined = [payload.fullName, payload.email, payload.phone, payload.company, payload.subject, payload.message].join(' ');
  if (suspiciousPattern.test(joined)) {
    return { valid: false, message: 'El contenido enviado no es válido.' };
  }
  return { valid: true };
}

async function verifyRecaptcha(token) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    throw new Error('RECAPTCHA_SECRET_KEY no está configurada en .env.');
  }

  const body = new URLSearchParams({
    secret,
    response: token
  });

  const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  const data = await response.json();
  return Boolean(data.success);
}

async function sendContactEmail(payload) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('La configuración SMTP no está completa en .env.');
  }

  const safeReplyTo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(payload.email)
    ? payload.email
    : process.env.SMTP_FROM_EMAIL;

  await transporter.sendMail({
    from: `Grupo Sensum <${process.env.SMTP_FROM_EMAIL}>`,
    to: CONTACT_EMAIL,
    replyTo: safeReplyTo,
    subject: `[Grupo Sensum] ${payload.subject}`,
    text: buildPlainTextEmail(payload),
    html: buildHtmlEmail(payload)
  });
}

function buildPlainTextEmail(payload) {
  return [
    'Nuevo mensaje desde el formulario de Grupo Sensum',
    '',
    `Nombre: ${payload.fullName}`,
    `Correo: ${payload.email}`,
    `Teléfono: ${payload.phone}`,
    `Empresa: ${payload.company || 'No indicada'}`,
    `Asunto: ${payload.subject}`,
    '',
    'Mensaje:',
    payload.message
  ].join('\n');
}

function buildHtmlEmail(payload) {
  const escape = (value) => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

  return `
    <div style="font-family: Inter, Arial, sans-serif; color: #1F2937; line-height: 1.65;">
      <h2 style="margin: 0 0 16px; color: #EA580C;">Nuevo mensaje desde Grupo Sensum</h2>
      <p><strong>Nombre:</strong> ${escape(payload.fullName)}</p>
      <p><strong>Correo:</strong> ${escape(payload.email)}</p>
      <p><strong>Teléfono:</strong> ${escape(payload.phone)}</p>
      <p><strong>Empresa:</strong> ${escape(payload.company || 'No indicada')}</p>
      <p><strong>Asunto:</strong> ${escape(payload.subject)}</p>
      <p><strong>Mensaje:</strong></p>
      <div style="padding: 12px 14px; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 12px;">
        ${escape(payload.message).replaceAll('\n', '<br>')}
      </div>
    </div>
  `;
}

function json(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}
