(() => {
  'use strict';

  const config = window.SENSUM_CONFIG || {};
  const selectors = {
    form: '#contactForm',
    status: '#formStatus',
    submitButton: '#submitButton',
    submitSpinner: '#submitSpinner',
    backToTop: '#backToTop',
    year: '#currentYear',
    navLinks: '.nav-link',
    captchaFeedback: '#captchaFeedback'
  };

  const state = {
    sending: false,
    startedAt: Date.now(),
    recaptchaWidgetId: null,
    recaptchaLoaded: false
  };

  document.addEventListener('DOMContentLoaded', () => {
    setCurrentYear();
    setupBackToTop();
    setupSmoothSectionTracking();
    setupRevealCards();
    setupContactForm();
  });

  // reCAPTCHA callback global requerido por Google cuando usamos render=explicit.
  window.onRecaptchaLoad = function onRecaptchaLoad() {
    state.recaptchaLoaded = true;
    renderRecaptcha();
  };

  function setCurrentYear() {
    const yearNode = document.querySelector(selectors.year);
    if (yearNode) yearNode.textContent = String(new Date().getFullYear());
  }

  function setupBackToTop() {
    const button = document.querySelector(selectors.backToTop);
    if (!button) return;

    const toggleVisibility = () => {
      button.classList.toggle('is-visible', window.scrollY > 480);
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    toggleVisibility();
  }

  function setupSmoothSectionTracking() {
    const sections = [...document.querySelectorAll('main section[id]')];
    const navLinks = [...document.querySelectorAll(selectors.navLinks)];
    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
        });
      });
    }, { rootMargin: '-35% 0px -50% 0px', threshold: 0.1 });

    sections.forEach((section) => observer.observe(section));
  }

  function setupRevealCards() {
    const cards = document.querySelectorAll('[data-reveal]');
    if (!cards.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, index) => {
        if (!entry.isIntersecting) return;
        const delay = Math.min(index * 80, 240);
        window.setTimeout(() => {
          entry.target.classList.add('is-visible');
        }, delay);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.18 });

    cards.forEach((card) => observer.observe(card));
  }

  function renderRecaptcha() {
    const container = document.getElementById('recaptchaContainer');
    if (!container || state.recaptchaWidgetId !== null || !window.grecaptcha) return;

    const siteKey = String(config.RECAPTCHA_SITE_KEY || '').trim();
    if (!siteKey || siteKey === 'YOUR_RECAPTCHA_V2_SITE_KEY') {
      setCaptchaFeedback('Configura tu RECAPTCHA_SITE_KEY en assets/js/config.js para activar el widget.');
      return;
    }

    state.recaptchaWidgetId = window.grecaptcha.render(container, {
      sitekey: siteKey,
      callback: () => setCaptchaFeedback(''),
      'expired-callback': () => setCaptchaFeedback('El reCAPTCHA expiró. Vuelve a validarlo.'),
      'error-callback': () => setCaptchaFeedback('No se pudo cargar reCAPTCHA. Verifica tu conexión.')
    });
  }

  function setupContactForm() {
    const form = document.querySelector(selectors.form);
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (state.sending) return;

      clearStatus();
      setCaptchaFeedback('');
      const payload = getFormData(form);
      const validation = validateForm(payload);
      toggleValidationUI(form, validation.errors);

      if (!validation.valid) {
        if (validation.errors.captcha) {
          setCaptchaFeedback('Completa la validación de reCAPTCHA antes de enviar.');
        }
        setStatus(validation.message, 'error');
        return;
      }

      if (Date.now() - state.startedAt < 2500) {
        setStatus('Espera un momento antes de enviar el formulario.', 'error');
        return;
      }

      try {
        state.sending = true;
        setLoading(true);

        await submitToEndpoint(String(config.CONTACT_ENDPOINT || '/api/contact'), payload);

        form.reset();
        form.classList.remove('was-validated');
        if (window.grecaptcha && state.recaptchaWidgetId !== null) {
          window.grecaptcha.reset(state.recaptchaWidgetId);
        }
        setStatus('Tu mensaje fue enviado correctamente. Te contactaremos pronto.', 'success');
      } catch (error) {
        setStatus(error.message || 'Ocurrió un problema al enviar el formulario.', 'error');
      } finally {
        state.sending = false;
        setLoading(false);
      }
    });
  }

  function getFormData(form) {
    const formData = new FormData(form);
    const recaptchaToken = (window.grecaptcha && state.recaptchaWidgetId !== null)
      ? window.grecaptcha.getResponse(state.recaptchaWidgetId)
      : '';

    return {
      fullName: sanitizeText(formData.get('fullName')),
      email: sanitizeText(formData.get('email')),
      phone: sanitizeText(formData.get('phone')),
      company: sanitizeText(formData.get('company')),
      subject: sanitizeText(formData.get('subject')),
      message: sanitizeText(formData.get('message')),
      website: sanitizeText(formData.get('website')),
      recaptchaToken
    };
  }

  function validateForm(data) {
    const errors = {};

    if (!data.fullName || data.fullName.length < 3) errors.fullName = true;
    if (!isValidEmail(data.email)) errors.email = true;
    if (!isValidPhone(data.phone)) errors.phone = true;
    if (!data.subject || data.subject.length < 3) errors.subject = true;
    if (!data.message || data.message.length < 20) errors.message = true;
    if (data.website) errors.website = true; // honeypot anti-spam
    if (!data.recaptchaToken) errors.captcha = true;
    if (containsSuspiciousInput(data)) {
      errors.message = true;
      errors.subject = true;
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      message: Object.keys(errors).length === 0
        ? 'Formulario válido.'
        : 'Revisa los campos obligatorios e intenta nuevamente.'
    };
  }

  function containsSuspiciousInput(data) {
    const joined = [data.fullName, data.email, data.phone, data.company, data.subject, data.message].join(' ');
    return /<script|javascript:|onerror=|onload=|select\s+\*|union\s+select|drop\s+table|insert\s+into|https?:\/\/\S+\s+https?:\/\/\S+/gi.test(joined);
  }

  function toggleValidationUI(form, errors) {
    form.classList.add('was-validated');
    ['fullName', 'email', 'phone', 'subject', 'message'].forEach((name) => {
      const field = form.querySelector(`[name="${name}"]`);
      if (!field) return;
      const hasValue = field.value.trim() !== '';
      field.classList.toggle('is-invalid', Boolean(errors[name]));
      field.classList.toggle('is-valid', !errors[name] && hasValue);
    });
  }

  async function submitToEndpoint(endpoint, payload) {
    const controller = new AbortController();
    const timeoutMs = Number(config.REQUEST_TIMEOUT_MS || 10000);
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      const data = await safeJson(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'El servidor no pudo procesar el formulario.');
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('El envío tardó demasiado. Verifica tu conexión o el servidor local.');
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function safeJson(response) {
    try {
      return await response.json();
    } catch {
      return { success: false, message: 'Respuesta inválida del servidor.' };
    }
  }

  function setLoading(isLoading) {
    const button = document.querySelector(selectors.submitButton);
    const spinner = document.querySelector(selectors.submitSpinner);
    const label = button?.querySelector('.btn-label');

    if (button) button.disabled = isLoading;
    if (spinner) spinner.classList.toggle('d-none', !isLoading);
    if (label) label.textContent = isLoading ? 'Enviando...' : 'Enviar consulta';
  }

  function setStatus(message, type) {
    const status = document.querySelector(selectors.status);
    if (!status) return;
    status.textContent = message;
    status.classList.remove('is-success', 'is-error');
    status.classList.add(type === 'success' ? 'is-success' : 'is-error');
  }

  function clearStatus() {
    const status = document.querySelector(selectors.status);
    if (!status) return;
    status.textContent = '';
    status.classList.remove('is-success', 'is-error');
  }

  function setCaptchaFeedback(message) {
    const node = document.querySelector(selectors.captchaFeedback);
    if (node) node.textContent = message || '';
  }

  function sanitizeText(value) {
    return String(value || '')
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(value);
  }

  function isValidPhone(value) {
    return /^[0-9+()\-\s]{7,25}$/.test(value || '');
  }
})();
