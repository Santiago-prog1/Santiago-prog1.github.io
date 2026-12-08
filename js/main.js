// Portfolio — Santiago Bringas
// Loader, menú, filtros, animaciones, tilt 3D, botones magnéticos,
// efecto scramble, contadores, terminal interactiva y utilidades.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const header = document.querySelector('.nav');
const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');

/* ==========================================================================
   Pantalla de carga
   ========================================================================== */
(function bootLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;

  const finish = () => {
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    document.dispatchEvent(new CustomEvent('portfolio:ready'));
    setTimeout(() => loader.remove(), 1000);
  };

  let seen = false;
  try { seen = sessionStorage.getItem('sb-booted') === '1'; } catch (e) { /* almacenamiento bloqueado */ }

  if (reduceMotion) { finish(); return; }

  const lines = [...loader.querySelectorAll('.loader-log li')];
  const bar = loader.querySelector('.loader-bar span');
  const pct = loader.querySelector('.loader-pct');
  const duration = seen ? 600 : 1900;
  let pageLoaded = document.readyState === 'complete';
  window.addEventListener('load', () => { pageLoaded = true; }, { once: true });

  const start = performance.now();
  function tick(now) {
    const t = Math.min((now - start) / duration, 1);
    // Si la página no terminó de cargar, se queda en 92 % hasta que lo haga (máx. 5 s).
    const cap = pageLoaded || now - start > 5000 ? 1 : 0.92;
    const eased = Math.min(1 - Math.pow(1 - t, 3), cap);
    bar.style.setProperty('--p', eased.toFixed(3));
    pct.textContent = `${Math.round(eased * 100)}%`;

    lines.forEach((li, i) => {
      const threshold = (i + 0.3) / lines.length;
      if (eased >= threshold * 0.95 && !li.classList.contains('on')) {
        li.textContent = li.dataset.line;
        li.classList.add('on');
      }
      if (eased >= (i + 1) / lines.length * 0.98) li.classList.add('ok');
    });

    if (eased >= 1) {
      try { sessionStorage.setItem('sb-booted', '1'); } catch (e) { /* nada */ }
      setTimeout(finish, seen ? 50 : 280);
    } else {
      requestAnimationFrame(tick);
    }
  }
  requestAnimationFrame(tick);
})();

/* ==========================================================================
   Menú móvil
   ========================================================================== */
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Cerrar' : 'Menú';
  navigation.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (navigation.classList.contains('open') && !header.contains(event.target)) setMenu(false);
});

/* ==========================================================================
   Filtros de proyectos
   ========================================================================== */
const filterButtons = document.querySelectorAll('[data-filter]');
const projects = document.querySelectorAll('.project');
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => {
      item.classList.toggle('active', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    });
    projects.forEach(project => {
      const show = filter === 'all' || project.dataset.category === filter;
      project.hidden = !show;
      project.classList.remove('filtering-in');
      if (show && !reduceMotion) {
        void project.offsetWidth; // reinicia la animación
        project.classList.add('filtering-in');
      }
    });
  });
});

/* ==========================================================================
   Efecto "scramble" de texto (decodificación tipo terminal)
   ========================================================================== */
const GLYPHS = '!<>-_\\/[]{}—=+*^?#01アイウエオ';
function scramble(element) {
  if (element.dataset.scrambled) return;
  element.dataset.scrambled = '1';
  const original = element.textContent;
  const frames = 26;
  let frame = 0;
  const run = () => {
    const progress = frame / frames;
    element.textContent = original
      .split('')
      .map((char, i) => {
        if (char === ' ' || i / original.length < progress) return char;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      })
      .join('');
    frame++;
    if (frame <= frames) requestAnimationFrame(run);
    else element.textContent = original;
  };
  run();
}

/* ==========================================================================
   Contadores
   ========================================================================== */
function countUp(element) {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix || '';
  const start = performance.now();
  const duration = 1200;
  const step = now => {
    const t = Math.min((now - start) / duration, 1);
    element.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + suffix;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ==========================================================================
   Animaciones de entrada
   ========================================================================== */
const animated = document.querySelectorAll(
  '.hero-content > *, .section-head, .filters, .project, .auto-section .eyebrow, .auto-section h2, .section-description, .flow, .auto-grid article, .profile > div, .timeline li, .learning > div, .skills article, .terminal, .contact .section > *'
);

function startReveals() {
  if (reduceMotion || !('IntersectionObserver' in window)) {
    document.querySelectorAll('[data-count]').forEach(el => { el.textContent = el.dataset.count + (el.dataset.suffix || ''); });
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      el.querySelectorAll('[data-scramble]').forEach(scramble);
      if (el.matches('[data-scramble]')) scramble(el);
      el.querySelectorAll('[data-count]').forEach(countUp);
      observer.unobserve(el);
    });
  }, { threshold: 0.12 });

  animated.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${(i % 4) * 80}ms`);
  });

  // Se espera al fin del loader para que la entrada del hero se vea.
  const observeAll = () => animated.forEach(el => observer.observe(el));
  if (document.body.classList.contains('is-loading')) {
    document.addEventListener('portfolio:ready', observeAll, { once: true });
  } else {
    observeAll();
  }
}
startReveals();

/* ==========================================================================
   Tilt 3D + brillo que sigue al mouse
   ========================================================================== */
if (finePointer && !reduceMotion) {
  document.querySelectorAll('.tilt').forEach(card => {
    const max = card.classList.contains('project') ? 8 : 10;
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
      card.style.setProperty('--rx', `${(0.5 - y) * max}deg`);
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
      card.classList.add('is-hovered');
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.classList.remove('is-hovered');
    });
  });

  /* Botones magnéticos */
  document.querySelectorAll('.magnetic').forEach(button => {
    button.addEventListener('pointermove', event => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      button.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    button.addEventListener('pointerleave', () => { button.style.transform = ''; });
  });

  /* Brillo del cursor */
  const glow = document.querySelector('.cursor-glow');
  let gx = 0, gy = 0, tx = 0, ty = 0, glowRunning = false;
  const moveGlow = () => {
    gx += (tx - gx) * 0.15;
    gy += (ty - gy) * 0.15;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) requestAnimationFrame(moveGlow);
    else glowRunning = false;
  };
  window.addEventListener('pointermove', event => {
    tx = event.clientX;
    ty = event.clientY;
    glow.classList.add('on');
    if (!glowRunning) { glowRunning = true; requestAnimationFrame(moveGlow); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('on'));
}

/* ==========================================================================
   Scroll: barra de progreso, nav y línea de tiempo
   ========================================================================== */
const progress = document.createElement('div');
progress.className = 'reading-progress';
progress.setAttribute('aria-hidden', 'true');
document.body.appendChild(progress);
const timeline = document.querySelector('.timeline');

let scrollScheduled = false;
function updateScroll() {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${distance > 0 ? window.scrollY / distance : 0})`;
  header.classList.toggle('scrolled', window.scrollY > 20);
  if (timeline) {
    const rect = timeline.getBoundingClientRect();
    const t = (window.innerHeight * 0.75 - rect.top) / rect.height;
    timeline.style.setProperty('--tl', Math.max(0, Math.min(1, t)).toFixed(3));
  }
  scrollScheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scrollScheduled) { scrollScheduled = true; requestAnimationFrame(updateScroll); }
}, { passive: true });
window.addEventListener('resize', updateScroll);
updateScroll();

/* Sección actual en la navegación */
if ('IntersectionObserver' in window) {
  const navLinks = navigation.querySelectorAll('a');
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        const current = link.hash === `#${entry.target.id}`;
        link.classList.toggle('current', current);
        if (current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-15% 0px -55% 0px' });
  document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));
}

/* ==========================================================================
   Terminal interactiva
   ========================================================================== */
(function terminal() {
  const output = document.getElementById('terminal-output');
  const form = document.getElementById('terminal-form');
  const input = document.getElementById('terminal-cmd');
  if (!output || !form) return;

  const history = [];
  let historyIndex = 0;

  const print = (html, cls) => {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.innerHTML = html;
    output.appendChild(p);
    output.scrollTop = output.scrollHeight;
  };
  const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const go = id => document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });

  const commands = {
    help: () => print(
      'Comandos disponibles:\n' +
      '  <span class="accent">sobre</span>      quién soy\n' +
      '  <span class="accent">stack</span>      tecnologías que uso\n' +
      '  <span class="accent">proyectos</span>  lista de proyectos\n' +
      '  <span class="accent">docencia</span>   mi lado docente\n' +
      '  <span class="accent">contacto</span>   cómo hablarme\n' +
      '  <span class="accent">cv</span>         descargar mi CV\n' +
      '  <span class="accent">ir</span> &lt;sección&gt; proyectos · automatizacion · perfil · stack · contacto\n' +
      '  <span class="accent">clear</span>      limpiar la terminal'
    ),
    sobre: () => print(
      'Santiago Bringas · Córdoba, Argentina\n' +
      'Técnico Superior en Desarrollo de Software.\n' +
      '<span class="violet">Construyo software, automatizo con IA y enseño a hacerlo.</span>'
    ),
    stack: () => print(
      '<span class="accent">mobile</span>    Flutter · Dart · Riverpod\n' +
      '<span class="accent">backend</span>   Python · Django · Django REST\n' +
      '<span class="accent">datos</span>     PostgreSQL · MySQL · SQLite · Supabase · Firebase\n' +
      '<span class="accent">infra</span>     Render · Cloudinary · Git · GitHub\n' +
      '<span class="accent">auto/IA</span>   n8n · agentes de IA · bots de Telegram'
    ),
    proyectos: () => print(
      '01  GEAPP            app social · Flutter + Django REST\n' +
      '02  Vivero           gestión comercial · Django\n' +
      '03  LeñaStock        demo de stock y ventas\n' +
      '04  Convenios R9     app de beneficios · Flutter + Supabase\n' +
      '05  RecepcionIA      asistente de turnos · Telegram + IA\n' +
      '06  ConvivIA         app educativa · Python + Tkinter\n' +
      'Escribí <span class="accent">ir proyectos</span> para verlos.'
    ),
    docencia: () => print(
      'Docente de programación, desarrollo web y bases de datos.\n' +
      'Instituto San Agustín · IPET 247 · antes ProA San Pedro.\n' +
      'Enseñar me obliga a entender a fondo y explicar simple.'
    ),
    contacto: () => print(
      'email     <a href="mailto:sbringas809@gmail.com">sbringas809@gmail.com</a>\n' +
      'github    <a href="https://github.com/Santiago-prog1" target="_blank" rel="noopener noreferrer">github.com/Santiago-prog1</a>\n' +
      'linkedin  <a href="https://www.linkedin.com/in/santiago-uriel-bringas-114861286" target="_blank" rel="noopener noreferrer">santiago-uriel-bringas</a>'
    ),
    cv: () => {
      print('Descargando CV-Santiago-Bringas.pdf…', 'accent');
      const a = document.createElement('a');
      a.href = 'assets/cv/CV-Santiago-Bringas.pdf';
      a.download = '';
      a.click();
    },
    ir: arg => {
      const map = { proyectos: 'proyectos', automatizacion: 'automatizacion', automatización: 'automatizacion', perfil: 'perfil', experiencia: 'perfil', stack: 'stack', contacto: 'contacto', inicio: 'inicio' };
      const id = map[(arg || '').toLowerCase()];
      if (id) { print(`Navegando a #${id}…`, 'accent'); go(id); }
      else print('Uso: ir &lt;proyectos | automatizacion | perfil | stack | contacto&gt;', 'err');
    },
    whoami: () => commands.sobre(),
    ls: () => commands.help(),
    sudo: () => print('Permiso denegado. Buen intento 😉', 'err'),
    clear: () => { output.innerHTML = ''; },
  };

  const run = raw => {
    const value = raw.trim();
    if (!value) return;
    print(escapeHtml(value), 'cmd');
    history.push(value);
    historyIndex = history.length;
    const [name, ...args] = value.split(/\s+/);
    const command = commands[name.toLowerCase()];
    if (command) command(args.join(' '));
    else print(`Comando no encontrado: ${escapeHtml(name)}. Probá <span class="accent">help</span>.`, 'err');
  };

  print('Bienvenido. Escribí <span class="accent">help</span> para ver los comandos.');

  form.addEventListener('submit', event => {
    event.preventDefault();
    run(input.value);
    input.value = '';
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' && historyIndex > 0) {
      historyIndex--;
      input.value = history[historyIndex];
      event.preventDefault();
    } else if (event.key === 'ArrowDown') {
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = history[historyIndex] || '';
      event.preventDefault();
    } else if (event.key === 'Tab' && input.value) {
      const match = Object.keys(commands).find(c => c.startsWith(input.value.toLowerCase()));
      if (match) { input.value = match; event.preventDefault(); }
    }
  });
  document.querySelectorAll('[data-cmd]').forEach(button => {
    button.addEventListener('click', () => run(button.dataset.cmd));
  });
})();

/* ==========================================================================
   Copiar email
   ========================================================================== */
document.querySelectorAll('.copy-email').forEach(button => {
  const label = button.querySelector('span');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.email);
      label.textContent = '¡Copiado!';
    } catch (e) {
      label.textContent = button.dataset.email;
    }
    button.classList.add('copied');
    setTimeout(() => { label.textContent = 'Copiar email'; button.classList.remove('copied'); }, 2200);
  });
});

/* Año del footer */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
