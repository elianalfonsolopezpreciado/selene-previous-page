/* ============================================================
   SELENE - curso.js
   Sandbox, simulador, exámenes y sistema de certificados
   ============================================================ */

'use strict';

/* ── CONSTANTES ──────────────────────────────────────────── */
const LS_PROGRESS  = 'selene_progress';
const LS_SCORES    = 'selene_scores';
const LS_CERT      = 'selene_cert';
const TOTAL_MODULES = 3;

/* ── ESTADO GLOBAL ───────────────────────────────────────── */
const State = {
  scores: JSON.parse(localStorage.getItem(LS_SCORES) || '{}'),
  progress: JSON.parse(localStorage.getItem(LS_PROGRESS) || '{}'),

  saveScores()   { localStorage.setItem(LS_SCORES,   JSON.stringify(this.scores));   },
  saveProgress() { localStorage.setItem(LS_PROGRESS, JSON.stringify(this.progress)); },

  getTotal() {
    return Object.values(this.scores).reduce((a, b) => a + b, 0);
  }
};

/* ============================================================
   SIMULADOR DE SELENE (Sandbox Mock)
   ============================================================ */
class SeleneInterpreter {
  constructor() {
    this.vars   = {};  // variables en memoria
    this.output = [];
  }

  reset() { this.vars = {}; this.output = []; }

  /** Ejecuta código Selene línea por línea */
  run(code) {
    this.reset();
    const lines = code.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const raw  = lines[i];
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue; // vacías / comentarios

      try {
        this._evalLine(line, i + 1);
      } catch (err) {
        this.output.push({ type: 'error', text: `Error en línea ${i + 1}: ${err.message}` });
      }
    }

    return this.output;
  }

  _evalLine(line, lineNum) {
    /* ── muestra / di ─────────────────────── */
    if (/^(muestra|di)\s+/i.test(line)) {
      const expr = line.replace(/^(muestra|di)\s+/i, '');
      this.output.push({ type: 'output', text: this._evalExpr(expr) });
      return;
    }

    /* ── toma / let ──────────────────────── */
    if (/^(toma|let)\s+\w+\s*=/.test(line)) {
      const m = line.match(/^(?:toma|let)\s+(\w+)\s*=\s*(.+)$/);
      if (m) {
        const [, name, valExpr] = m;
        this.vars[name] = this._evalExpr(valExpr);
      }
      return;
    }

    /* ── pregunta / entrada ──────────────── */
    if (/^(pregunta|entrada)\s+/i.test(line)) {
      const prompt = line.replace(/^(pregunta|entrada)\s+/i, '');
      this.output.push({ type: 'info', text: `[Pregunta] ${this._evalExpr(prompt)}` });
      return;
    }

    /* ── si simple ───────────────────────── */
    if (/^si\s+.+:/i.test(line)) {
      // Solo indicamos que la condición se detectó (sin bloque)
      this.output.push({ type: 'info', text: `[Control] Condición detectada: ${line}` });
      return;
    }

    /* ── mientras / repite / para ────────── */
    if (/^(mientras|repite|para)\s+/i.test(line)) {
      this.output.push({ type: 'info', text: `[Bucle] Estructura detectada: ${line}` });
      return;
    }

    /* ── clase / define ──────────────────── */
    if (/^(clase|define)\s+/i.test(line)) {
      this.output.push({ type: 'info', text: `[Estructura] ${line}` });
      return;
    }

    /* ── usa sysbasico / magia / avanzado ── */
    if (/^usa\s+(sysbasico|magia|avanzado)/i.test(line)) {
      const mode = line.match(/usa\s+(\S+)/i)[1];
      this.output.push({ type: 'info', text: `[Modo] Activado: ${mode}` });
      return;
    }

    /* ── guarda X en Y ─────────────────────*/
    if (/^guarda\s+\w+\s+en\s+\w+/i.test(line)) {
      const m = line.match(/guarda\s+(\w+)\s+en\s+(\w+)/i);
      if (m) this.vars[m[2]] = this.vars[m[1]] !== undefined ? this.vars[m[1]] : m[1];
      return;
    }

    /* ── lista nombre = ... ─────────────── */
    if (/^lista\s+\w+\s*=/.test(line)) {
      const m = line.match(/lista\s+(\w+)\s*=\s*(.+)/);
      if (m) {
        this.vars[m[1]] = m[2].split(',').map(x => this._evalExpr(x.trim()));
        this.output.push({ type: 'info', text: `[Lista] ${m[1]} creada con ${this.vars[m[1]].length} elemento(s).` });
      }
      return;
    }

    /* ── mapa nombre = ... ──────────────── */
    if (/^mapa\s+\w+\s*=/.test(line)) {
      const m = line.match(/mapa\s+(\w+)\s*=\s*(.+)/);
      if (m) {
        this.vars[m[1]] = {};
        this.output.push({ type: 'info', text: `[Mapa] ${m[1]} creado.` });
      }
      return;
    }

    /* ── espera N ───────────────────────── */
    if (/^espera\s+/i.test(line)) {
      const n = parseFloat(line.replace(/^espera\s+/i, ''));
      this.output.push({ type: 'info', text: `[Sistema] Esperando ${isNaN(n) ? 1 : n} segundo(s)...` });
      return;
    }

    /* ── dibuja ... (Magia) ─────────────── */
    if (/^dibuja\s+/i.test(line)) {
      this.output.push({ type: 'output', text: `[Magia 🎨] ${line}` });
      return;
    }

    /* Si ninguna regla coincide */
    this.output.push({ type: 'info', text: `> ${line}` });
  }

  _evalExpr(expr) {
    expr = expr.trim();

    // Cadena entre comillas
    const strMatch = expr.match(/^["'](.*?)["']$/);
    if (strMatch) return strMatch[1];

    // Número
    if (/^-?\d+(\.\d+)?$/.test(expr)) return parseFloat(expr);

    // Booleano
    if (expr === 'verdadero' || expr === 'true')  return 'verdadero';
    if (expr === 'falso'     || expr === 'false') return 'falso';

    // Variable conocida
    if (this.vars[expr] !== undefined) return this.vars[expr];

    // Concatenación con coma: di "Hola", nombre
    if (expr.includes(',')) {
      return expr.split(',').map(e => this._evalExpr(e.trim())).join(' ');
    }

    // Expresión aritmética básica (sólo números y operadores simples)
    try {
      // Sólo permitir caracteres seguros
      if (/^[\d\s\+\-\*\/\^\(\)\.]+$/.test(expr)) {
        const safeExpr = expr.replace(/\^/g, '**');
        // eslint-disable-next-line no-new-func
        return Function(`"use strict"; return (${safeExpr})`)();
      }
    } catch (_) {}

    return expr; // devolver tal cual
  }
}

/* ============================================================
   SANDBOX UI
   ============================================================ */
function initSandbox(sandboxId) {
  const wrapper = document.getElementById(sandboxId);
  if (!wrapper) return;

  const editor  = wrapper.querySelector('.code-editor');
  const console_ = wrapper.querySelector('.console-output');
  const runBtn  = wrapper.querySelector('.run-btn');
  const clearBtn = wrapper.querySelector('.clear-btn');

  if (!editor || !console_ || !runBtn) return;

  const interp = new SeleneInterpreter();

  function renderOutput(items) {
    if (!items.length) {
      console_.innerHTML = '<span class="console-prompt">// Sin salida</span>';
      return;
    }
    console_.innerHTML = items.map(item => {
      if (item.type === 'error')  return `<span class="console-error">✗ ${escHtml(String(item.text))}</span>`;
      if (item.type === 'info')   return `<span class="console-info">${escHtml(String(item.text))}</span>`;
      return `<span>${escHtml(String(item.text))}</span>`;
    }).join('\n');
    console_.scrollTop = console_.scrollHeight;
  }

  runBtn.addEventListener('click', () => {
    const code = editor.value;
    console_.innerHTML = '<span class="console-prompt">Ejecutando...</span>\n';

    setTimeout(() => {
      try {
        const out = interp.run(code);
        renderOutput(out);
      } catch (err) {
        console_.innerHTML = `<span class="console-error">Error inesperado: ${escHtml(err.message)}</span>`;
      }
    }, 150);
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      editor.value = '';
      console_.innerHTML = '<span class="console-prompt">// Consola limpiada</span>';
    });
  }

  // Tab key en el editor
  editor.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end   = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
    }
  });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   SISTEMA DE MÓDULOS / LECCIONES
   ============================================================ */
function initModuleNav() {
  const lessonBtns = document.querySelectorAll('[data-lesson]');
  if (!lessonBtns.length) return;

  lessonBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-lesson');
      document.querySelectorAll('.lesson-panel').forEach(p => {
        p.classList.toggle('active', p.id === target);
      });
      lessonBtns.forEach(b => b.classList.toggle('active', b === btn));

      // Guardar progreso
      const mod = btn.closest('[data-module]')?.getAttribute('data-module');
      if (mod) {
        State.progress[mod] = target;
        State.saveProgress();
      }
    });
  });
}

/* ============================================================
   SISTEMA DE EXÁMENES
   ============================================================ */
const EXAM_QUESTIONS = {
  1: [
    {
      id: 'e1_q1',
      text: 'Escribe un programa que muestre "Hola, Selene!" en pantalla.',
      expected: 'Hola, Selene!',
      hint: 'Usa el comando muestra o di seguido del texto entre comillas.'
    },
    {
      id: 'e1_q2',
      text: 'Guarda el número 42 en una variable llamada "respuesta" y muéstrala.',
      expected: '42',
      hint: 'Usa toma respuesta = 42 y luego muestra respuesta'
    },
    {
      id: 'e1_q3',
      text: 'Muestra los números del 1 al 3 usando tres comandos muestra.',
      expected: '1\n2\n3',
      hint: 'Escribe muestra 1, muestra 2, muestra 3 en líneas separadas.'
    },
    {
      id: 'e1_q4',
      text: 'Crea una variable "nombre" con tu nombre y muéstrala precedida de "Hola,".',
      expected: null, // no hay respuesta exacta, se valida que muestre algo
      hint: 'Usa toma nombre = "Tu Nombre" y di "Hola,", nombre'
    },
    {
      id: 'e1_q5',
      text: 'Activa el modo SysBásico y muestra un mensaje de bienvenida.',
      expected: null,
      hint: 'Escribe: usa sysbasico. en la primera línea'
    }
  ],
  2: [
    {
      id: 'e2_q1',
      text: 'Crea una lista llamada "frutas" con manzana, pera y naranja y muéstrala.',
      expected: null,
      hint: 'lista frutas = "manzana", "pera", "naranja"'
    },
    {
      id: 'e2_q2',
      text: 'Crea un mapa "persona" con nombre y edad, luego muestra el nombre.',
      expected: null,
      hint: 'mapa persona = "nombre": "Luna", "edad": 10'
    },
    {
      id: 'e2_q3',
      text: 'Muestra "par" si 4 es par usando la condición si.',
      expected: 'par',
      hint: 'si 4 % 2 == 0:\n    muestra "par"'
    },
    {
      id: 'e2_q4',
      text: 'Suma 15 y 27, guarda el resultado en "total" y muéstralo.',
      expected: '42',
      hint: 'toma total = 15 + 27  y luego muestra total'
    },
    {
      id: 'e2_q5',
      text: 'Activa el modo magia y dibuja un círculo azul de tamaño 50.',
      expected: null,
      hint: 'usa magia\ndibuja un circulo azul dimension 50'
    }
  ],
  3: [
    {
      id: 'e3_q1',
      text: 'Define una función "saludar" que muestre "Bienvenido a Selene".',
      expected: null,
      hint: 'define saludar():\n    muestra "Bienvenido a Selene"'
    },
    {
      id: 'e3_q2',
      text: 'Crea una clase "Animal" con un método "hablar" que muestre "Hola".',
      expected: null,
      hint: 'clase Animal:\n    define hablar():\n        muestra "Hola"'
    },
    {
      id: 'e3_q3',
      text: 'Muestra los cuadrados de 1 a 3 usando muestra.',
      expected: '1\n4\n9',
      hint: 'muestra 1\nmuestra 4\nmuestra 9'
    },
    {
      id: 'e3_q4',
      text: 'Activa magia y dibuja figuras usando al menos 2 comandos de Magia.',
      expected: null,
      hint: 'usa magia\ndibuja un circulo rojo dimension 30\navanza 50'
    },
    {
      id: 'e3_q5',
      text: 'Importa el módulo math y calcula la raíz cuadrada de 16 (muestra 4.0).',
      expected: null,
      hint: 'de módulos importa math\nde math importa sqrt como raiz\nmuestra raiz(16)'
    }
  ]
};

let activeExam = null;
let activeQuestion = 0;
let examAnswers = {};

function initExamSystem() {
  // Botones para iniciar examen por módulo
  document.querySelectorAll('[data-start-exam]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mod = parseInt(btn.getAttribute('data-start-exam'));
      startExam(mod);
    });
  });

  // Siguiente pregunta
  const nextBtn = document.getElementById('exam-next-btn');
  if (nextBtn) nextBtn.addEventListener('click', nextQuestion);

  // Finalizar examen
  const finishBtn = document.getElementById('exam-finish-btn');
  if (finishBtn) finishBtn.addEventListener('click', finishExam);
}

function startExam(moduleNum) {
  activeExam = moduleNum;
  activeQuestion = 0;
  examAnswers = {};

  const overlay = document.getElementById('exam-overlay');
  if (overlay) overlay.classList.add('open');

  showQuestion(0);
}

function showQuestion(idx) {
  const questions = EXAM_QUESTIONS[activeExam] || [];
  if (idx >= questions.length) { finishExam(); return; }

  const q = questions[idx];
  const out  = document.getElementById('exam-question-text');
  const hint = document.getElementById('exam-hint');
  const counter = document.getElementById('exam-counter');
  const editor = document.getElementById('exam-editor');

  if (out)     out.textContent = q.text;
  if (hint)    hint.textContent = q.hint;
  if (counter) counter.textContent = `Pregunta ${idx + 1} / ${questions.length}`;
  if (editor)  editor.value = '';

  const nextBtn = document.getElementById('exam-next-btn');
  const finBtn  = document.getElementById('exam-finish-btn');
  if (nextBtn) nextBtn.style.display = idx < questions.length - 1 ? 'inline-flex' : 'none';
  if (finBtn)  finBtn.style.display  = idx === questions.length - 1 ? 'inline-flex' : 'none';
}

function nextQuestion() {
  // Guardar respuesta actual
  const editor = document.getElementById('exam-editor');
  const questions = EXAM_QUESTIONS[activeExam] || [];
  examAnswers[questions[activeQuestion]?.id] = editor?.value || '';

  activeQuestion++;
  showQuestion(activeQuestion);
}

function finishExam() {
  // Guardar última respuesta
  const editor = document.getElementById('exam-editor');
  const questions = EXAM_QUESTIONS[activeExam] || [];
  examAnswers[questions[activeQuestion]?.id] = editor?.value || '';

  // Puntuar
  let score = 0;
  questions.forEach(q => {
    const ans = (examAnswers[q.id] || '').trim();
    if (!ans) return; // sin respuesta = 0 pts

    if (q.expected) {
      // Validar output ejecutando en el intérprete
      const interp = new SeleneInterpreter();
      const out = interp.run(ans);
      const outText = out.filter(l => l.type === 'output').map(l => String(l.text)).join('\n');
      if (outText.trim() === q.expected.trim()) score += 20;
    } else {
      // Pregunta libre: puntúa si escribió algo con ≥10 chars
      if (ans.length >= 10) score += 20;
    }
  });

  // Guardar puntaje
  State.scores[`modulo_${activeExam}`] = score;
  State.saveScores();

  // Cerrar overlay examen
  const overlay = document.getElementById('exam-overlay');
  if (overlay) overlay.classList.remove('open');

  // Mostrar resultado
  showExamResult(activeExam, score);

  // Actualizar scoreboard
  updateScoreboard();

  // ¿Completado todo?
  const completedMods = Object.keys(State.scores).length;
  if (completedMods >= TOTAL_MODULES) {
    setTimeout(showCertificateForm, 600);
  }
}

function showExamResult(mod, score) {
  const resultOverlay = document.getElementById('result-overlay');
  if (!resultOverlay) return;

  const scoreEl = resultOverlay.querySelector('.result-score');
  const msgEl   = resultOverlay.querySelector('.result-msg');

  if (scoreEl) scoreEl.textContent = `${score} / 100`;

  if (score >= 80)      { if (msgEl) msgEl.textContent = '🏆 ¡Excelente! Dominas este módulo.'; }
  else if (score >= 50) { if (msgEl) msgEl.textContent = '👍 ¡Bien! Sigue practicando para mejorar.'; }
  else                  { if (msgEl) msgEl.textContent = '📚 Repasa el módulo e inténtalo de nuevo.'; }

  const modLabel = resultOverlay.querySelector('.result-module');
  if (modLabel) modLabel.textContent = `Módulo ${mod}`;

  resultOverlay.classList.add('open');
}

function updateScoreboard() {
  for (let m = 1; m <= TOTAL_MODULES; m++) {
    const el = document.getElementById(`score-m${m}`);
    if (el) {
      const s = State.scores[`modulo_${m}`];
      el.textContent = s !== undefined ? `${s}/100` : '—';
      if (s !== undefined) el.style.color = s >= 80 ? 'var(--success)' : s >= 50 ? 'var(--warning)' : 'var(--error)';
    }
  }
  const totalEl = document.getElementById('score-total');
  if (totalEl) {
    const t = State.getTotal();
    totalEl.textContent = `${t}/300`;
  }
}

/* ============================================================
   CERTIFICADOS
   ============================================================ */
function showCertificateForm() {
  const overlay = document.getElementById('cert-form-overlay');
  if (overlay) overlay.classList.add('open');
}

function generateCertificate() {
  const nameInput = document.getElementById('cert-name-input');
  const name = (nameInput?.value || 'Estudiante').trim() || 'Estudiante';
  const total = State.getTotal();
  const now = new Date();
  const fechaStr = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

  let level, levelClass, emoji;
  if (total <= 150)      { level = 'Explorador Selene 🥉'; levelClass = 'cert-bronze'; emoji = '🥉'; }
  else if (total <= 250) { level = 'Programador Selene 🥈'; levelClass = 'cert-silver'; emoji = '🥈'; }
  else                   { level = 'Maestro Selene 🏆'; levelClass = 'cert-gold'; emoji = '🏆'; }

  // Guardar en localStorage
  const certData = { name, total, level, date: fechaStr, emoji };
  localStorage.setItem(LS_CERT, JSON.stringify(certData));

  // Cerrar formulario
  const formOverlay = document.getElementById('cert-form-overlay');
  if (formOverlay) formOverlay.classList.remove('open');

  // Mostrar certificado
  renderCertificate(certData);
}

function renderCertificate(data) {
  const overlay = document.getElementById('cert-overlay');
  if (!overlay) return;

  overlay.classList.add('open');
  const cert = overlay.querySelector('.certificate');
  if (!cert) return;

  const today = data.date || new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

  cert.innerHTML = `
    <div style="font-size:3rem;margin-bottom:.5rem;">${data.emoji}</div>
    <h1>Certificado de Completación</h1>
    <p style="color:var(--text-muted);margin:.25rem 0 1.25rem;">Lenguaje de Programación Selene</p>
    <p style="font-size:1rem;margin-bottom:.25rem;">Otorgado con orgullo a:</p>
    <div class="cert-student-name">${escHtmlCert(data.name)}</div>
    <p style="margin:.5rem 0 .25rem;font-size:.95rem;">Por completar exitosamente el Curso Interactivo de Selene</p>
    <div class="cert-level" style="margin:1rem 0;font-size:1.25rem;color:var(--accent);">${data.level}</div>
    <div style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1.25rem;border-top:1px solid var(--border);font-size:.82rem;color:var(--text-muted);">
      <span>Puntuación total: <strong>${data.total}/300</strong></span>
      <span>Fecha: ${today}</span>
    </div>
    <div style="margin-top:1rem;font-size:.78rem;color:var(--text-light);font-style:italic;">
      🌙 Selene — Structured Easy Language for Expressive Natural Encoding
    </div>
  `;

  const printBtn = overlay.querySelector('.print-cert-btn');
  if (printBtn) {
    printBtn.onclick = () => window.print();
  }
}

function escHtmlCert(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Inicializar todos los sandboxes presentes en la página
  document.querySelectorAll('[id^="sandbox-"]').forEach(el => {
    initSandbox(el.id);
  });

  initModuleNav();
  initExamSystem();
  updateScoreboard();

  // Botón generar certificado
  const genBtn = document.getElementById('generate-cert-btn');
  if (genBtn) genBtn.addEventListener('click', generateCertificate);

  // Botón abrir certificado existente
  const existBtn = document.getElementById('view-existing-cert');
  if (existBtn) {
    const saved = localStorage.getItem(LS_CERT);
    if (saved) {
      existBtn.style.display = 'inline-flex';
      existBtn.addEventListener('click', () => renderCertificate(JSON.parse(saved)));
    }
  }

  // Botones cerrar resultado
  document.querySelectorAll('[data-close-result]').forEach(btn => {
    btn.addEventListener('click', () => {
      const overlay = document.getElementById('result-overlay');
      if (overlay) overlay.classList.remove('open');
    });
  });

  // Botón reintentar examen (desde resultado)
  const retryBtn = document.getElementById('retry-exam-btn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      const overlay = document.getElementById('result-overlay');
      if (overlay) overlay.classList.remove('open');
      if (activeExam) startExam(activeExam);
    });
  }
});
