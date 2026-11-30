/* =========================================================
   background.js — fundo tecnológico (rede de nós conectados)
   Leve de propósito:
   - poucos pontos (22 a 52, conforme o tamanho da tela);
   - limitado a ~30 quadros por segundo e a densidade de tela 1.5x;
   - pausa sozinho quando a aba fica oculta;
   - com "reduzir movimento" ativo, desenha um quadro estático;
   - não captura toques nem cliques (pointer-events: none no CSS).
   ========================================================= */
(function () {
  'use strict';

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return; // sem suporte a canvas: o site segue normalmente, só sem o efeito

  canvas.className = 'bg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  var LINK_DISTANCE = 150;                 // distância máxima (px) para ligar dois pontos
  var FRAME_MS = 33;                       // ~30 quadros por segundo
  var COLORS = ['20,184,166', '37,99,235', '96,165,250', '20,184,166', '245,158,11'];
  var root = document.documentElement;
  function isCalm() {
    return root.getAttribute('data-calm') === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  var reduceMotion = isCalm();

  var width = 0, height = 0, nodes = [], rafId = 0, lastFrame = 0, resizeTimer = 0;

  function randomNode() {
    var angle = Math.random() * Math.PI * 2;
    var speed = 8 + Math.random() * 14;    // pixels por segundo
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.6 + Math.random() * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var newWidth = window.innerWidth;
    var newHeight = window.innerHeight;
    // No celular a barra do navegador muda a altura ao rolar: ignora variações pequenas
    if (newWidth === width && Math.abs(newHeight - height) < 150) return;
    width = newWidth;
    height = newHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var target = Math.round(Math.min(52, Math.max(22, (width * height) / 22000)));
    while (nodes.length < target) nodes.push(randomNode());
    nodes.length = target;
    if (reduceMotion) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    var i, j, a, b, dx, dy, dist;

    ctx.lineWidth = 1;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        dx = a.x - b.x;
        dy = a.y - b.y;
        if (dx > LINK_DISTANCE || dx < -LINK_DISTANCE || dy > LINK_DISTANCE || dy < -LINK_DISTANCE) continue;
        dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DISTANCE) {
          ctx.strokeStyle = 'rgba(96,165,250,' + ((1 - dist / LINK_DISTANCE) * 0.42).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      ctx.fillStyle = 'rgba(' + a.color + ",0.9)";
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step(dt) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      // ao sair da tela, o ponto reaparece do lado oposto
      if (n.x < -10) n.x = width + 10; else if (n.x > width + 10) n.x = -10;
      if (n.y < -10) n.y = height + 10; else if (n.y > height + 10) n.y = -10;
    }
  }

  function frame(now) {
    rafId = window.requestAnimationFrame(frame);
    var elapsed = now - lastFrame;
    if (elapsed < FRAME_MS) return;
    lastFrame = now;
    step(Math.min(elapsed, 100) / 1000);
    draw();
  }

  function start() {
    if (reduceMotion || rafId || document.hidden) return;
    lastFrame = performance.now();
    rafId = window.requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
  }

  resize();
  draw();
  start();

  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 200);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  // Botão "Reduzir animações" do painel de acessibilidade
  document.addEventListener('sitecalmchange', function () {
    reduceMotion = isCalm();
    if (reduceMotion) { stop(); draw(); } else { start(); }
  });
})();
