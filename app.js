(() => {
  "use strict";

  // ---------- Datos ----------
  const PERSONAS = [
    { id: "roy",   nombre: "Roy",   color: "#2f63c9" },
    { id: "jos",   nombre: "Jos",   color: "#e0457b" },
    { id: "luigi", nombre: "Luigi", color: "#2e9e5b" },
    { id: "idoia", nombre: "Idoia", color: "#f08a24" },
    { id: "pablo", nombre: "Pablo", color: "#8b4fd1" }
  ];
  // A quienes se les hace la broma (giro largo + falso final + susto)
  const BROMA = ["pablo", "luigi", "jos"];

  // Quién le da a quién (decidido de antemano; codificado para no spoilear).
  const P = "fSJzb2oiOiJvbGJhcCIsInlvciI6ImFpb2RpIiwiYWlvZGkiOiJpZ2l1bCIsIm9sYmFwIjoic29qIiwiaWdpdWwiOiJ5b3Iiew==";
  const PLAN = JSON.parse(atob(P).split("").reverse().join(""));

  const CLAVE = "ruleta-gomitas-usados-v1";
  const FOTOS = (window.FOTOS && window.FOTOS.caras) || {};

  const $ = (id) => document.getElementById(id);
  const porId = (id) => PERSONAS.find((p) => p.id === id);

  // ---------- Memoria de quién ya giró ----------
  const locales = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
  // Quién ya giró en CUALQUIER celular (se guarda en Supabase)
  const SB_URL = "https://vvsylkdsrdeytuthkmir.supabase.co";
  const SB_KEY = "sb_publishable_dWmg3_sZgq4mqdLU9ZmPXQ_mVtR3EmB"; // llave pública (hecha para ir en la página)
  const SB_HDR = { apikey: SB_KEY, "Content-Type": "application/json" };
  let remotos = [];
  async function cargarGiros() {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/giros?select=persona`, { headers: SB_HDR, cache: "no-store" });
      if (r.ok) remotos = (await r.json()).map((x) => x.persona);
    } catch {}
    return remotos;
  }
  // true = este giro es válido (nadie había girado por esa persona)
  async function reclamarGiro(id) {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/reclamar_giro`, { method: "POST", headers: SB_HDR, body: JSON.stringify({ p: id }) });
    if (!r.ok) throw new Error("sin conexión");
    return (await r.json()) === true;
  }
  // Solo cuenta lo que está en internet (las marcas viejas de pruebas en el celular se ignoran)
  const usados = () => remotos.slice();
  const marcarUsado = (id) => { const u = locales(); if (!u.includes(id)) u.push(id); localStorage.setItem(CLAVE, JSON.stringify(u)); };

  // ---------- Caras ----------
  const imagenes = {};
  PERSONAS.forEach((p) => {
    const img = new Image();
    img.onload = () => { imagenes[p.id] = img; pintarCaras(); if (segmentos.length) dibujarRuleta(); };
    if (FOTOS[p.id]) img.src = FOTOS[p.id];
  });

  function caraHTML(p, clase = "") {
    return `<div class="cara ${clase}" data-cara="${p.id}" style="--color:${p.color}">${p.nombre[0]}</div>`;
  }
  function pintarCaras() {
    document.querySelectorAll("[data-cara]").forEach((el) => {
      const img = imagenes[el.dataset.cara];
      if (img) { el.style.backgroundImage = `url("${img.src}")`; el.textContent = ""; }
    });
  }

  // ---------- Pantallas ----------
  const pasos = ["paso-quien", "paso-confirmar", "paso-ruleta", "paso-resultado"];
  function mostrar(id) {
    pasos.forEach((p) => $(p).classList.toggle("oculto", p !== id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  let yo = null;

  function pintarLista() {
    const u = usados();
    $("lista-personas").innerHTML = PERSONAS.map((p) => {
      const usada = u.includes(p.id);
      return `<button class="persona ${usada ? "usada" : ""}" data-id="${p.id}" ${usada ? "disabled" : ""}>
        ${caraHTML(p)}<span>${p.nombre}</span>${usada ? '<span class="estado">Ya giró ✔</span>' : ""}
      </button>`;
    }).join("");
    pintarCaras();
  }

  $("lista-personas").addEventListener("click", (e) => {
    const b = e.target.closest(".persona");
    if (!b || b.disabled) return;
    yo = porId(b.dataset.id);
    $("confirmar-cara").outerHTML = `<div id="confirmar-cara">${caraHTML(yo, "grande")}</div>`;
    $("confirmar-texto").textContent = `¿Eres ${yo.nombre}?`;
    pintarCaras();
    mostrar("paso-confirmar");
  });
  $("btn-no").addEventListener("click", () => { yo = null; mostrar("paso-quien"); });
  $("btn-si").addEventListener("click", async () => {
    await cargarGiros();
    if (usados().includes(yo.id)) { pintarLista(); mostrar("paso-quien"); return; }
    sonido.activar();
    prepararRuleta();
    if (yo.id !== "roy") await teaser(yo); // Roy no tiene teaser
    mostrar("paso-ruleta");
  });

  // ---------- Teaser tráiler (invitación) ----------
  const FRASES = {
    jos:   ["Llegó la noche…", "en que Jos", "descubrirá su destino gomitero."],
    luigi: ["Luigi entrenó toda su vida", "para este momento.", "¿Estará listo? 🍬"],
    idoia: ["Una noche.", "Cinco personas.", "Y una sola reina de las gomitas: Idoia."],
    pablo: ["Nadie sabe qué hará", "Pablo Salamanca", "cuando gire la ruleta…"]
  };
  const SANBORNS = ((window.FOTOS && window.FOTOS.sanborns) || []).slice();
  const VIDEOS = ((window.FOTOS && window.FOTOS.verticales) || []).slice();

  function teaser(p) {
    return new Promise((fin) => {
      const el = $("teaser");
      const frases = FRASES[p.id] || ["Una noche…", "un intercambio…", "y muchas gomitas."];
      // Cada persona ve los videos en distinto orden
      const orden = barajar(VIDEOS);
      const vid = (i) => orden.length
        ? `<video class="t-foto t-video" src="${orden[i % orden.length]}" autoplay muted playsinline loop></video>`
        : `<div class="t-foto" style="background-image:url('${SANBORNS[i % (SANBORNS.length || 1)] || ""}')"></div>`;
      const cara = (FOTOS[p.id] || "");
      const escenas = [
        { t: 0,     html: `<div class="t-txt chico">Una invitación exclusiva para…</div>` },
        { t: 2600,  html: `<div class="t-cara" style="background-image:url('${cara}')"></div><div class="t-txt nombre">${p.nombre.toUpperCase()}</div>` },
        { t: 5800,  html: `${vid(0)}<div class="t-txt">${frases[0]}</div>` },
        { t: 9000,  html: `${vid(1)}<div class="t-txt">${frases[1]}</div>` },
        { t: 12200, html: `${vid(2)}<div class="t-txt">${frases[2]}</div>` },
        { t: 15400, html: `${vid(3)}<div class="t-txt">Lo que pasa en Sanborns…</div>` },
        { t: 18600, html: `${vid(4)}<div class="t-txt">…se queda en Sanborns.</div>` },
        { t: 21600, html: `<div class="t-txt grande">ESTE DOMINGO</div>` },
        { t: 23400, html: `<div class="t-txt grande rojo">8:00 PM</div>` },
        { t: 25200, html: `${vid(5)}<div class="t-cara mini" style="background-image:url('${cara}')"></div><div class="t-txt grande">EN SANBORNS</div><div class="t-txt chico abajo">Intercambio de gomitas 🍬</div>` }
      ];
      const DURA = 30000;
      // Precarga los videos para que no se traben
      orden.forEach((src) => { const v = document.createElement("video"); v.preload = "auto"; v.muted = true; v.src = src; });
      const audio = new Audio("audio/trailer.mp3");
      audio.volume = 0.9;
      audio.play().catch(() => {});
      el.classList.remove("oculto");
      const timers = escenas.map((e) => setTimeout(() => {
        el.querySelector(".t-escena")?.remove();
        const d = document.createElement("div");
        d.className = "t-escena";
        d.innerHTML = e.html;
        el.insertBefore(d, el.firstChild);
      }, e.t));
      const terminar = () => {
        timers.forEach(clearTimeout); clearTimeout(tFin);
        let v = audio.volume;
        const baja = setInterval(() => { v -= 0.1; if (v <= 0) { clearInterval(baja); audio.pause(); } else audio.volume = v; }, 60);
        el.classList.add("oculto");
        el.querySelector(".t-escena")?.remove();
        fin();
      };
      const tFin = setTimeout(terminar, DURA);
      $("t-saltar").onclick = terminar;
    });
  }
  $("btn-inicio").addEventListener("click", () => { yo = null; pintarLista(); mostrar("paso-quien"); });

  // ---------- Ruleta ----------
  const canvas = $("ruleta");
  const ctx = canvas.getContext("2d");
  let segmentos = [];
  let angulo = 0; // grados, sentido horario

  function barajar(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function prepararRuleta() {
    segmentos = barajar(PERSONAS.filter((p) => p.id !== yo.id));
    angulo = Math.random() * 360;
    canvas.style.transform = `rotate(${angulo}deg)`;
    $("ruleta-titulo").textContent = `${yo.nombre}, ¡gira la ruleta!`;
    $("ruleta-msg").textContent = "";
    $("btn-girar").disabled = false;
    $("btn-girar").classList.remove("oculto");
    dibujarRuleta();
  }

  function dibujarRuleta() {
    const W = canvas.width, c = W / 2, r = c - 4, n = segmentos.length, seg = (Math.PI * 2) / n;
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(-Math.PI / 2); // el segmento 0 empieza arriba
    segmentos.forEach((p, i) => {
      const a0 = i * seg, a1 = a0 + seg, am = a0 + seg / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath();
      ctx.fillStyle = i % 2 ? p.color : shade(p.color, 18); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = "#fff"; ctx.stroke();

      // cara
      const fr = r * 0.62, rc = Math.min(r * 0.24, Math.sin(seg / 2) * fr * 0.85);
      const x = Math.cos(am) * fr, y = Math.sin(am) * fr;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(am + Math.PI / 2);
      ctx.beginPath(); ctx.arc(0, 0, rc, 0, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.save(); ctx.clip();
      const img = imagenes[p.id];
      if (img) {
        const s = Math.max((rc * 2) / img.width, (rc * 2) / img.height);
        ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      } else {
        ctx.fillStyle = shade(p.color, -25); ctx.fillRect(-rc, -rc, rc * 2, rc * 2);
        ctx.fillStyle = "#fff"; ctx.font = `800 ${rc}px system-ui, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.nombre[0], 0, rc * 0.06);
      }
      ctx.restore();
      ctx.lineWidth = 7; ctx.strokeStyle = "#f6c343"; ctx.stroke();
      // nombre
      ctx.fillStyle = "#fff"; ctx.font = `800 ${r * 0.1}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 6;
      ctx.fillText(p.nombre, 0, rc + r * 0.1);
      ctx.restore();
    });
    ctx.restore();
  }

  function shade(hex, pct) {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v + (pct / 100) * 255)));
    return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  // Ángulo de rotación para que la flecha (arriba) apunte a cierto punto de la ruleta.
  const apuntaA = (anguloRueda) => (360 - (anguloRueda % 360) + 360) % 360;
  // Primer valor >= minimo que sea congruente con objetivo (mod 360)
  const siguiente = (minimo, objetivo) => minimo + (((objetivo - minimo) % 360) + 360) % 360;

  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

  // ---- Giro por velocidad (grados/seg), sin pausas ni saltos ----
  // Cada fase es { dur (seg), pos(t) = grados recorridos al tiempo t }.
  // Frena de v0 a v1 (v1 > 0: nunca se para), suave al final.
  const frenar = (v0, v1, ms) => {
    const T = ms / 1000;
    return { dur: T, pos: (t) => v1 * t + (v0 - v1) * (T / 4) * (1 - Math.pow(1 - t / T, 4)) };
  };
  // Acelera de v0 a v1 con curva suave.
  const acelerar = (v0, v1, ms) => {
    const T = ms / 1000;
    return { dur: T, pos: (t) => { const u = t / T; return v0 * t + (v1 - v0) * T * (u * u * u - u * u * u * u / 2); } };
  };
  function fase(f) {
    return new Promise((ok) => {
      const inicio = angulo, t0 = performance.now(), seg = 360 / segmentos.length;
      let ultimo = Math.floor(inicio / seg);
      const paso = (ahora) => {
        const t = Math.min(f.dur, (ahora - t0) / 1000);
        angulo = inicio + f.pos(t);
        canvas.style.transform = `rotate(${angulo}deg)`;
        const tick = Math.floor(angulo / seg);
        if (tick !== ultimo) { ultimo = tick; sonido.tick(); }
        t < f.dur ? requestAnimationFrame(paso) : ok();
      };
      requestAnimationFrame(paso);
    });
  }
  // Frena desde v0 hasta 0 y cae exactamente en el punto de la ruleta deseado.
  function alto(v0, puntoRueda, segAprox) {
    const minimo = angulo + (v0 * segAprox) / 3;
    const D = siguiente(minimo, apuntaA(puntoRueda)) - angulo;
    const T = (3 * D) / v0; // v(t) = v0·(1 - t/T)², distancia = v0·T/3
    return fase({ dur: T, pos: (t) => (v0 * T / 3) * (1 - Math.pow(1 - t / T, 3)) });
  }

  $("btn-girar").addEventListener("click", async () => {
    sonido.activar();
    $("btn-girar").disabled = true;
    // Se aparta el giro en internet: si alguien ya giró por esta persona, no se puede.
    let ok;
    try { ok = await reclamarGiro(yo.id); }
    catch { $("ruleta-msg").textContent = "Sin internet 😕 Intenta otra vez."; $("btn-girar").disabled = false; return; }
    if (!ok) {
      marcarUsado(yo.id);
      $("ruleta-msg").textContent = `¡Alguien ya giró la ruleta de ${yo.nombre}! 🚫`;
      setTimeout(() => { yo = null; cargarGiros().then(pintarLista); mostrar("paso-quien"); }, 2500);
      return;
    }
    $("btn-girar").classList.add("oculto");
    marcarUsado(yo.id); // se cuenta desde que gira (recargar no da otro intento)

    const destino = porId(PLAN[yo.id]);
    const n = segmentos.length, seg = 360 / n;
    const k = segmentos.findIndex((p) => p.id === destino.id);
    const finalRueda = k * seg + seg * (0.25 + Math.random() * 0.5);
    $("ruleta-msg").textContent = "Girando… 🍬";

    if (BROMA.includes(yo.id)) {
      // Nunca se detiene del todo: gira muy rápido, frena hasta casi pararse
      // y, justo cuando parece que ya va a parar, vuelve a acelerar. Dos veces.
      await fase(frenar(1500, 22, 7000));       // rapidísimo → casi se para
      vibrar([60]);
      await fase(acelerar(22, 1600, 700));      // ¡zas! más rápido que antes
      await fase(frenar(1600, 18, 6500));       // otra vez casi se para…
      vibrar([60]);
      await fase(acelerar(18, 1800, 600));      // ¡y otra vez acelera!
      await alto(1800, finalRueda, 6.5);        // ahora sí, se detiene
      $("ruleta-msg").textContent = "…";
      await espera(600);
      await susto();                            // susto antes del nombre
    } else {
      await alto(1200, finalRueda, 5);
      await espera(500);
    }
    revelar(destino);
  });

  function revelar(p) {
    $("resultado-cara").outerHTML = `<div id="resultado-cara">${caraHTML(p, "enorme")}</div>`;
    $("resultado-nombre").textContent = `¡${p.nombre}!`;
    const mamados = ["luigi", "pablo", "jos"];
    $("mamado").classList.toggle("oculto", !mamados.includes(p.id));
    if (mamados.includes(p.id)) {
      $("mamado-img").src = `img/mamados/${p.id}.jpg`;
      $("mamado-txt").textContent = `Así de mamado te espera ${p.nombre} 💪🍬`;
    }
    pintarCaras();
    mostrar("paso-resultado");
    sonido.tada();
    confeti();
    vibrar([60, 60, 120]);
  }

  // ---------- Susto (animatrónico original) ----------
  const CARA_SUSTO = `
  <svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="g" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#6b4424"/><stop offset="1" stop-color="#1c0f06"/></radialGradient>
      <radialGradient id="ojo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#ff2a2a"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="80" cy="70" r="55" fill="#3b2412"/><circle cx="80" cy="70" r="28" fill="#140a03"/>
    <circle cx="320" cy="70" r="55" fill="#3b2412"/><circle cx="320" cy="70" r="28" fill="#140a03"/>
    <ellipse cx="200" cy="190" rx="165" ry="150" fill="url(#g)"/>
    <path d="M120 95 l30 60 -15 20 M270 90 l-20 55 25 30 M200 60 l-8 40" stroke="#0a0502" stroke-width="5" fill="none"/>
    <ellipse cx="135" cy="165" rx="48" ry="42" fill="#000"/>
    <ellipse cx="265" cy="165" rx="48" ry="42" fill="#000"/>
    <circle cx="140" cy="168" r="22" fill="url(#ojo)"/><circle cx="140" cy="168" r="5" fill="#fff"/>
    <circle cx="262" cy="162" r="22" fill="url(#ojo)"/><circle cx="262" cy="162" r="5" fill="#fff"/>
    <path d="M85 125 q50 -30 95 10" stroke="#000" stroke-width="12" fill="none"/>
    <path d="M315 125 q-50 -30 -95 10" stroke="#000" stroke-width="12" fill="none"/>
    <ellipse cx="200" cy="225" rx="26" ry="18" fill="#0b0603"/>
    <path d="M70 255 Q200 420 330 255 Q200 300 70 255 Z" fill="#000"/>
    <path d="M85 262 l15 35 12 -30 14 40 14 -38 14 42 14 -40 14 44 14 -44 14 42 14 -40 14 40 14 -38 12 32 14 -36 Q200 300 85 262 Z" fill="#d9d2b8"/>
    <path d="M110 340 l14 -32 14 30 14 -36 14 34 14 -38 14 36 14 -38 14 36 14 -34 14 32 14 -30 Q200 400 110 340 Z" fill="#cfc6a6"/>
    <path d="M150 330 q10 20 0 45 M250 330 q-12 25 0 45" stroke="#7a0000" stroke-width="4" fill="none"/>
  </svg>`;

  async function susto() {
    const el = $("susto");
    el.innerHTML = CARA_SUSTO;
    el.classList.remove("oculto");
    el.classList.add("flash");
    sonido.grito();
    vibrar([400, 50, 400, 50, 600]);
    await espera(1900);
    el.classList.add("oculto");
    el.classList.remove("flash");
    el.innerHTML = "";
  }

  // ---------- Sonidos (sin archivos, generados) ----------
  const sonido = (() => {
    let ac = null;
    const activar = () => {
      try {
        if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === "suspended") ac.resume();
      } catch {}
    };
    const tick = () => {
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = "square"; o.frequency.value = 1400;
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.04);
    };
    const grito = () => {
      if (!ac) return;
      const t = ac.currentTime, dur = 1.8;
      const master = ac.createGain();
      master.gain.setValueAtTime(0.0001, t);
      master.gain.exponentialRampToValueAtTime(0.9, t + 0.04);
      master.gain.setValueAtTime(0.9, t + dur - 0.3);
      master.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const comp = ac.createDynamicsCompressor();
      master.connect(comp).connect(ac.destination);
      // ruido chirriante
      const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ruido = ac.createBufferSource(); ruido.buffer = buf;
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2500; bp.Q.value = 0.8;
      ruido.connect(bp).connect(master); ruido.start(t);
      // chillido metálico
      [380, 395, 760, 1130].forEach((f, i) => {
        const o = ac.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * 1.6, t + 0.25);
        o.frequency.linearRampToValueAtTime(f * 1.3, t + dur);
        const lfo = ac.createOscillator(), lg = ac.createGain();
        lfo.frequency.value = 23 + i * 4; lg.gain.value = f * 0.08;
        lfo.connect(lg).connect(o.frequency);
        const g = ac.createGain(); g.gain.value = 0.25;
        o.connect(g).connect(master);
        o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
      });
    };
    const tada = () => {
      if (!ac) return;
      const t = ac.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.12 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.6);
        o.connect(g).connect(ac.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.65);
      });
    };
    return { activar, tick, grito, tada };
  })();

  function vibrar(p) { try { navigator.vibrate && navigator.vibrate(p); } catch {} }

  function confeti() {
    const caja = $("confeti"), simbolos = ["🍬", "🧸", "🍭", "🎁", "🍬"];
    for (let i = 0; i < 45; i++) {
      const s = document.createElement("span");
      s.className = "gomita";
      s.textContent = simbolos[i % simbolos.length];
      s.style.left = Math.random() * 100 + "vw";
      s.style.animationDuration = 2.2 + Math.random() * 2.5 + "s";
      s.style.animationDelay = Math.random() * 0.8 + "s";
      s.style.fontSize = 20 + Math.random() * 22 + "px";
      caja.appendChild(s);
      setTimeout(() => s.remove(), 6000);
    }
  }

  // ---------- Fondo con videos de Sanborns ----------
  const fondo = VIDEOS.length ? VIDEOS : SANBORNS;
  if (fondo.length) {
    $("fotos-fondo").innerHTML = barajar(fondo).slice(0, 6).map((src) =>
      /\.mp4$/i.test(src)
        ? `<video src="${src}" autoplay muted loop playsinline></video>`
        : `<img src="${src}" alt="" loading="lazy">`
    ).join("");
  }

  pintarLista();
  cargarGiros().then(pintarLista);
  // Si alguien gira en otro celular, se actualiza solo
  setInterval(() => { if (!$("paso-quien").classList.contains("oculto")) cargarGiros().then(pintarLista); }, 15000);
})();
