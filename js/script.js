/* =========================================================
   script.js — comportamento compartilhado pelas duas páginas
   Sumário:
   1. Ícones (SVG inline, sem bibliotecas)   2. Idioma (PT/EN)
   3. Links profissionais                    4. Menu mobile
   5. Foto de perfil                         6. Navegação por seções (scrollspy)
   7. Efeitos ao rolar e destaque do cursor  8. Início

   Segurança: textos entram sempre por textContent/setAttribute (nunca
   innerHTML com dados externos). O único innerHTML usa as constantes de
   ícones definidas aqui. Este arquivo não contém senhas nem chaves.
   ========================================================= */
(function () {
  'use strict';

  var TEXT = window.SITE_TEXT || { en: {}, ptUi: {} };
  var LINKS = (window.SITE_CONFIG && window.SITE_CONFIG.links) || {};

  /* ---------------------------------------------------------
     1. ÍCONES (traço simples; herdam a cor do texto)
     LinkedIn e GitHub seguem o traçado da biblioteca Feather Icons (MIT).
     --------------------------------------------------------- */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var ICONS = {
    linkedin: svg('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>'),
    github: svg('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>'),
    cap: svg('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/>'),
    spark: svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>'),
    code: svg('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>'),
    cloud: svg('<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.5a4.75 4.75 0 0 1 0 9.5z"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    pause: svg('<path d="M8 5v14M16 5v14"/>'),
    play: svg('<path d="M7 4l13 8-13 8z"/>'),
    stop: svg('<rect x="6" y="6" width="12" height="12" rx="1.5"/>'),
    access: svg('<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v4.5M9 21l3-6.5 3 6.5"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
    motion: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>')
  };

  // API interna do site (idioma, ícones, preferências)
  var Site = window.SiteApi = {
    icon: function (name) { return ICONS[name] || ''; },
    lang: function () { return document.documentElement.lang === 'en' ? 'en' : 'pt'; },
    t: function (key) {
      var dict = Site.lang() === 'en' ? TEXT.en : TEXT.ptUi;
      return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
    },
    el: function (tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text; // textContent: nunca interpreta HTML
      return node;
    },
    calm: function () { return document.documentElement.getAttribute('data-calm') === 'true'; },
    scale: function () { return parseFloat(document.documentElement.getAttribute('data-scale')) || 1; },
    _listeners: [],
    onLanguageChange: function (callback) { Site._listeners.push(callback); }
  };

  /* ---------------------------------------------------------
     2b. PREFERÊNCIAS DE ACESSIBILIDADE (lembradas neste navegador)
     - calm: reduz animações (também ligado se o aparelho já pede menos movimento)
     - scale: tamanho do texto (1 = padrão)
     Só guardamos essas preferências no próprio aparelho; nada é enviado.
     --------------------------------------------------------- */
  var SCALES = [1, 1.15, 1.3, 1.5];

  function readPref(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function writePref(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (e) { /* ignora */ }
  }

  Site.setCalm = function (on, remember) {
    document.documentElement.setAttribute('data-calm', String(!!on));
    if (remember) writePref('calm', !!on);
    if (on) { // mostra tudo que estava esperando para aparecer
      document.querySelectorAll('.reveal').forEach(function (node) { node.classList.remove('reveal', 'is-visible'); });
    }
    document.dispatchEvent(new CustomEvent('sitecalmchange'));
  };

  Site.setScale = function (value, remember) {
    var scale = SCALES.indexOf(value) === -1 ? 1 : value;
    document.documentElement.setAttribute('data-scale', String(scale));
    document.documentElement.style.setProperty('--text-scale', String(scale));
    if (remember) writePref('scale', scale);
  };

  function applyStoredPreferences() {
    var storedCalm = readPref('calm');
    var osCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    Site.setCalm(storedCalm === null ? osCalm : storedCalm === 'true', false);
    Site.setScale(parseFloat(readPref('scale')), false);
  }

  function renderIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (node) {
      var markup = ICONS[node.dataset.icon];
      if (markup) node.innerHTML = markup; // constante interna, nunca dados externos
    });
  }

  /* ---------------------------------------------------------
     2. IDIOMA (PT/EN)
     O português é o texto original do HTML (guardado ao carregar);
     o inglês vem de js/translations.js.
     --------------------------------------------------------- */
  var LANG_KEY = 'lang';
  var ATTRS = [['data-i18n-aria', 'aria-label'], ['data-i18n-alt', 'alt'], ['data-i18n-content', 'content']];
  var originals = new Map();

  function readStoredLang() {
    try {
      var v = window.localStorage.getItem(LANG_KEY);
      return v === 'en' || v === 'pt' ? v : 'pt';
    } catch (e) { return 'pt'; } // armazenamento bloqueado: segue em português
  }
  function storeLang(lang) {
    try { window.localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignora */ }
  }

  function captureOriginals() {
    document.querySelectorAll('[data-i18n],[data-i18n-aria],[data-i18n-alt],[data-i18n-content]').forEach(function (node) {
      var entry = { text: node.hasAttribute('data-i18n') ? node.textContent : null, attrs: {} };
      ATTRS.forEach(function (pair) {
        if (node.hasAttribute(pair[0])) entry.attrs[pair[0]] = node.getAttribute(pair[1]);
      });
      originals.set(node, entry);
    });
  }

  function pick(key, original, lang) {
    if (lang === 'en' && Object.prototype.hasOwnProperty.call(TEXT.en, key)) return TEXT.en[key];
    if (lang === 'pt' && Object.prototype.hasOwnProperty.call(TEXT.ptUi, key)) return TEXT.ptUi[key];
    return original;
  }

  function applyLanguage(lang) {
    originals.forEach(function (entry, node) {
      if (entry.text !== null) node.textContent = pick(node.getAttribute('data-i18n'), entry.text, lang);
      ATTRS.forEach(function (pair) {
        if (pair[0] in entry.attrs) {
          node.setAttribute(pair[1], pick(node.getAttribute(pair[0]), entry.attrs[pair[0]], lang));
        }
      });
    });
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('.lang-switch__btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    });
    syncMenuLabel();
    Site._listeners.forEach(function (callback) { callback(lang); });
  }

  function initLanguage() {
    captureOriginals();
    var current = readStoredLang();
    if (current !== 'pt') applyLanguage(current);
    document.querySelectorAll('.lang-switch__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.dataset.lang === 'en' ? 'en' : 'pt';
        storeLang(lang);
        applyLanguage(lang);
      });
    });
  }

  /* ---------------------------------------------------------
     3. LINKS PROFISSIONAIS (lidos de js/config.js)
     --------------------------------------------------------- */
  function isSafeUrl(value) {
    if (typeof value !== 'string' || value === '') return false;
    try { return new URL(value).protocol === 'https:'; } catch (e) { return false; }
  }

  function initLinks() {
    document.querySelectorAll('a[data-link]').forEach(function (a) {
      var url = LINKS[a.dataset.link];
      if (isSafeUrl(url)) {
        a.setAttribute('href', url);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer'); // impede acesso à nossa janela
      } else {
        // Placeholder: sem href, não é clicável e é anunciado como desativado
        a.classList.add('is-placeholder');
        a.setAttribute('aria-disabled', 'true');
      }
    });
  }

  /* Botão "Copiar" dos e-mails (a cópia acontece só no aparelho do visitante) */
  function initCopy() {
    document.querySelectorAll('[data-copy]').forEach(function (button) {
      button.addEventListener('click', function () {
        var text = button.getAttribute('data-copy');
        function done() {
          button.textContent = t('mail.copied');
          button.classList.add('is-done');
          window.setTimeout(function () { button.textContent = t('mail.copy'); button.classList.remove('is-done'); }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
        } else {
          var area = document.createElement('textarea');
          area.value = text; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
          document.body.appendChild(area); area.select();
          try { if (document.execCommand('copy')) done(); } catch (e) { /* sem suporte */ }
          document.body.removeChild(area);
        }
      });
    });
  }

  /* ---------------------------------------------------------
     4. MENU MOBILE
     --------------------------------------------------------- */
  var menuToggle, menuPanel;

  function syncMenuLabel() {
    if (!menuToggle) return;
    var open = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-label', Site.t(open ? 'common.menuClose' : 'common.menu'));
  }

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuPanel.classList.toggle('is-open', open);
    syncMenuLabel();
  }

  function initMenu() {
    menuToggle = document.querySelector('.menu-toggle');
    menuPanel = document.querySelector('.site-header__panel');
    if (!menuToggle || !menuPanel) return;

    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    menuPanel.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------------------------------------------------------
     5. FOTO DE PERFIL (mostra as iniciais se a imagem não carregar)
     --------------------------------------------------------- */
  function initPhoto() {
    var box = document.querySelector('[data-photo]');
    var img = box && box.querySelector('img');
    if (!img) return;
    function markMissing() { box.classList.add('is-missing'); }
    img.addEventListener('error', markMissing);
    if (img.complete && img.naturalWidth === 0) markMissing();
  }

  /* ---------------------------------------------------------
     6. NAVEGAÇÃO POR SEÇÕES (scrollspy)
     Destaca no menu a seção que está na tela.
     --------------------------------------------------------- */
  function initScrollSpy() {
    if (!('IntersectionObserver' in window)) return;
    var links = [].slice.call(document.querySelectorAll('.nav__link[href^="#"]'));
    if (!links.length) return;

    var byId = {};
    links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });
    var sections = Object.keys(byId).map(function (id) { return document.getElementById(id); }).filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          var active = link === byId[entry.target.id];
          link.classList.toggle('is-current', active);
          if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -55% 0px' }); // considera "atual" a seção que cruza a faixa central
    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ---------------------------------------------------------
     7. EFEITOS AO ROLAR
     - blocos aparecem suavemente ao entrar na tela (o que já está
       visível ao abrir a página nunca é escondido);
     - barra de progresso de leitura no topo;
     - luz que acompanha o cursor nos cartões (somente com mouse).
     --------------------------------------------------------- */
  var REVEAL_SELECTOR = [
    '.section__title', '.section__desc', '.page-hero > .container > *', '.story', '.timeline__item',
    '.link-grid > li', '.card', '.cta-card', '.prose > *', '.closing', '.chip-list--values', '.note', '.back-row'
  ].join(',');

  function initReveal() {
    if (Site.calm() || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var node = entry.target;
        observer.unobserve(node);
        node.classList.add('is-visible');
        // Depois da animação, devolve o elemento ao estado normal (libera o hover)
        window.setTimeout(function () {
          node.classList.remove('reveal', 'is-visible');
          node.style.removeProperty('--reveal-delay');
        }, 1300);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    var viewportHeight = window.innerHeight;
    document.querySelectorAll(REVEAL_SELECTOR).forEach(function (node) {
      if (node.getBoundingClientRect().top < viewportHeight * 0.92) return; // já visível: não esconde
      var position = Array.prototype.indexOf.call(node.parentNode.children, node);
      node.style.setProperty('--reveal-delay', Math.min(position, 5) * 70 + 'ms');
      node.classList.add('reveal');
      observer.observe(node);
    });
  }

  function initScrollProgress() {
    var bar = Site.el('div', 'scroll-progress');
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var waiting = false;

    function update() {
      waiting = false;
      var root = document.documentElement;
      var max = root.scrollHeight - root.clientHeight;
      var ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () {
      if (!waiting) { waiting = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initSpotlight() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var waiting = false, lastEvent = null;
    document.addEventListener('pointermove', function (event) {
      lastEvent = event;
      if (waiting) return;
      waiting = true;
      window.requestAnimationFrame(function () {
        waiting = false;
        var card = lastEvent.target.closest && lastEvent.target.closest('.card, .link-card');
        if (!card) return;
        var box = card.getBoundingClientRect();
        card.style.setProperty('--mx', (lastEvent.clientX - box.left) + 'px');
        card.style.setProperty('--my', (lastEvent.clientY - box.top) + 'px');
      });
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     8. INÍCIO
     --------------------------------------------------------- */
  function init() {
    applyStoredPreferences();
    renderIcons();
    initMenu();
    initLanguage();
    initLinks();
    initPhoto();
    initScrollSpy();
    initReveal();
    initScrollProgress();
    initSpotlight();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
