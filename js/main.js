/* ============================================================
   SELENE - main.js
   Interacciones generales, hero dinámico y navegación
   ============================================================ */

'use strict';

/* ── 1. MENÚ HAMBURGUESA ─────────────────────────────────── */
function initNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const links  = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', links.classList.contains('open'));
  });

  // Cerrar al hacer clic fuera
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target) && !links.contains(e.target)) {
      links.classList.remove('open');
    }
  });
}

/* ── 2. RESALTAR ENLACE ACTIVO ───────────────────────────── */
function initActiveNav() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.getAttribute('href') === currentPage) link.classList.add('active');
  });
}

/* ── 3. HERO DINÁMICO ROTATIVO ───────────────────────────── */
const PROFILES = [
  {
    id: 'educadores',
    label: 'Para Educadores y Estudiantes',
    color: '#4A90E2',
    bg: '#EBF4FF',
    icon: '🎓',
    subtitle: 'Enseña programación real sin barreras del idioma ni frustración por errores.',
    badge: 'Diseñado para el aula'
  },
  {
    id: 'entusiastas',
    label: 'Para Entusiastas',
    color: '#F5A623',
    bg: '#FFF8EE',
    icon: '🚀',
    subtitle: 'Automatiza, crea y experimenta con sintaxis que habla tu idioma.',
    badge: 'Crea sin límites'
  },
  {
    id: 'profesionales',
    label: 'Para Profesionales',
    color: '#7ED321',
    bg: '#F0FDE0',
    icon: '⚡',
    subtitle: 'Prototipado rápido y scripting productivo con back-end compatible con Python.',
    badge: 'Productividad máxima'
  }
];

let heroTimer    = null;
let currentIndex = 0;

function applyProfile(index, stopRotation = false) {
  const p = PROFILES[index];
  currentIndex = index;

  // Cambiar variables CSS del héroe
  document.documentElement.style.setProperty('--hero-color', p.color);
  document.documentElement.style.setProperty('--hero-bg',    p.bg);

  // Texto rotativo
  const rotEl = document.getElementById('hero-rotating');
  if (rotEl) {
    rotEl.style.opacity = '0';
    setTimeout(() => {
      rotEl.textContent  = p.label;
      rotEl.style.color  = p.color;
      rotEl.style.opacity = '1';
    }, 250);
  }

  // Subtítulo
  const subEl = document.getElementById('hero-subtitle');
  if (subEl) {
    subEl.style.opacity = '0';
    setTimeout(() => {
      subEl.textContent  = p.subtitle;
      subEl.style.opacity = '1';
    }, 300);
  }

  // Badge
  const badgeEl = document.getElementById('hero-badge');
  if (badgeEl) {
    badgeEl.style.background = p.color;
    badgeEl.querySelector('.badge-text').textContent = p.badge;
  }

  // Ícono
  const iconEl = document.getElementById('hero-icon');
  if (iconEl) iconEl.textContent = p.icon;

  // Botones de perfil: resaltar activo
  document.querySelectorAll('.profile-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
    btn.style.setProperty('--hero-color', p.color);
  });

  // Detener / reanudar rotación
  if (stopRotation && heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
}

function startHeroRotation() {
  heroTimer = setInterval(() => {
    applyProfile((currentIndex + 1) % PROFILES.length);
  }, 4000);
}

function initHero() {
  const heroSection = document.getElementById('hero-section');
  if (!heroSection) return;

  // Aplicar primer perfil sin detener rotación
  applyProfile(0);
  startHeroRotation();

  // Botones de perfil
  document.querySelectorAll('.profile-btn').forEach((btn, i) => {
    btn.addEventListener('click', () => {
      applyProfile(i, true);   // detiene la rotación
    });
  });
}

/* ── 4. CONTADOR REGRESIVO ───────────────────────────────── */
function initCountdown() {
  const el = document.getElementById('countdown');
  if (!el) return;

  // Fecha objetivo: 13 de abril de 2027
  const target = new Date('2027-04-13T00:00:00');

  function tick() {
    const now  = new Date();
    const diff = target - now;

    if (diff <= 0) {
      el.innerHTML = '<p class="text-error" style="color:var(--error);font-weight:700;">⚠️ Período de financiamiento finalizado</p>';
      return;
    }

    const days    = Math.floor(diff / 86_400_000);
    const hours   = Math.floor((diff % 86_400_000) / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000)  / 60_000);
    const seconds = Math.floor((diff % 60_000)     / 1_000);

    const pad = n => String(n).padStart(2, '0');
    el.innerHTML = `
      <div class="countdown-unit"><span class="number">${days}</span><span class="label">Días</span></div>
      <div class="countdown-unit"><span class="number">${pad(hours)}</span><span class="label">Horas</span></div>
      <div class="countdown-unit"><span class="number">${pad(minutes)}</span><span class="label">Minutos</span></div>
      <div class="countdown-unit"><span class="number">${pad(seconds)}</span><span class="label">Segundos</span></div>
    `;
  }

  tick();
  setInterval(tick, 1000);
}

/* ── 5. TABS GENÉRICOS ───────────────────────────────────── */
function initTabs() {
  document.querySelectorAll('.tabs').forEach(tabGroup => {
    const btns   = tabGroup.querySelectorAll('.tab-btn');
    const panels = tabGroup.nextElementSibling?.querySelectorAll('.tab-panel');

    btns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (panels) {
          panels.forEach(p => p.classList.remove('active'));
          if (panels[i]) panels[i].classList.add('active');
        }
      });
    });
  });
}

/* ── 6. ACORDEÓN ─────────────────────────────────────────── */
function initAccordion() {
  document.querySelectorAll('.accordion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const body   = btn.nextElementSibling;
      const isOpen = body.classList.contains('open');

      // Cerrar todos los del mismo acordeón
      const parent = btn.closest('.accordion');
      if (parent) {
        parent.querySelectorAll('.accordion-body').forEach(b => b.classList.remove('open'));
        parent.querySelectorAll('.accordion-btn').forEach(b => b.classList.remove('active'));
      }

      if (!isOpen) {
        body.classList.add('open');
        btn.classList.add('active');
      }
    });
  });
}

/* ── 7. BOTONES COPIAR CÓDIGO ────────────────────────────── */
function initCopyButtons() {
  document.querySelectorAll('.code-block').forEach(block => {
    if (block.querySelector('.copy-btn')) return;
    const btn = document.createElement('button');
    btn.className = 'copy-btn';
    btn.textContent = '📋 Copiar';
    btn.addEventListener('click', () => {
      const code = block.innerText.replace('📋 Copiar', '').trim();
      navigator.clipboard.writeText(code).then(() => {
        btn.textContent = '✅ Copiado';
        setTimeout(() => { btn.textContent = '📋 Copiar'; }, 2000);
      });
    });
    block.style.position = 'relative';
    block.appendChild(btn);
  });
}

/* ── 8. SMOOTH SCROLL PARA ANCLAS ────────────────────────── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/* ── 9. FADE-IN ON SCROLL ────────────────────────────────── */
function initScrollReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-in-up');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.card, .week-card, .kids-challenge').forEach(el => {
    observer.observe(el);
  });
}

/* ── 10. CHAT SIMULADO (ayuda.html) ──────────────────────── */
function initChat() {
  const form    = document.getElementById('chat-form');
  const input   = document.getElementById('chat-input');
  const messages = document.getElementById('chat-messages');
  if (!form || !input || !messages) return;

  const botResponses = [
    '¡Hola! Soy el asistente virtual de Selene 🌙 ¿En qué puedo ayudarte?',
    'Puedes ver los errores comunes en nuestra sección de documentación.',
    'Para instalar Selene, ve a la página de Descargas y sigue los pasos indicados.',
    'El curso interactivo comienza con los conceptos básicos y es completamente gratuito.',
    'Puedes unirte a nuestra comunidad en Reddit para compartir tus proyectos.',
    'Si encontraste un bug, por favor descríbelo y te ayudo a investigarlo.',
    '¡Gracias por usar Selene! Cada retroalimentación nos ayuda a mejorar.',
  ];
  let botIdx = 0;

  function addMessage(text, who) {
    const div = document.createElement('div');
    div.className = `chat-msg ${who}`;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  // Saludo inicial
  setTimeout(() => addMessage(botResponses[0], 'bot'), 400);
  botIdx = 1;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    input.value = '';

    setTimeout(() => {
      const resp = botResponses[botIdx % botResponses.length] || '¡Interesante! Déjame buscar más info...';
      addMessage(resp, 'bot');
      botIdx++;
    }, 700);
  });
}

/* ── 11. DOCS SIDEBAR ACTIVE LINK ────────────────────────── */
function initDocsSidebar() {
  const sidebar = document.querySelector('.docs-sidebar');
  if (!sidebar) return;

  const sections = document.querySelectorAll('.docs-content section[id]');
  if (!sections.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const id  = entry.target.id;
      const lnk = sidebar.querySelector(`a[href="#${id}"]`);
      if (!lnk) return;
      if (entry.isIntersecting) {
        sidebar.querySelectorAll('a').forEach(a => a.classList.remove('active'));
        lnk.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });

  sections.forEach(s => observer.observe(s));

  // Clic en enlace: smooth scroll
  sidebar.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const t = document.querySelector(a.getAttribute('href'));
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ── 12. MODAL HELPERS ───────────────────────────────────── */
window.openModal = function(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('open');
};

window.closeModal = function(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
};

// Cerrar al hacer clic en el overlay
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

/* ── INIT ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initNavToggle();
  initActiveNav();
  initHero();
  initCountdown();
  initTabs();
  initAccordion();
  initCopyButtons();
  initSmoothScroll();
  initScrollReveal();
  initChat();
  initDocsSidebar();
});
