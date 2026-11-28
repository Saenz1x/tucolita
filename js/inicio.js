/* ============================================================
   TU COLITA LOUNGE — inicio.js
   Página central: estado abierto/cerrado, tabla de horarios,
   textos editables, nav de vidrio, muro perezoso, video de la noche, revelado
   escalonado, emblema que responde al puntero y acceso al panel.
   ============================================================ */
(function () {
  "use strict";

  var $ = function (sel) { return document.querySelector(sel); };
  var CLAVES_DIA = TuColitaHorario.CLAVES_DIA;
  var ROTULOS_TABLA = [
    { clave: "lun", rotulo: "Lunes" }, { clave: "mar", rotulo: "Martes" },
    { clave: "mie", rotulo: "Miércoles" }, { clave: "jue", rotulo: "Jueves" },
    { clave: "vie", rotulo: "Viernes" }, { clave: "sab", rotulo: "Sábado" },
    { clave: "dom", rotulo: "Domingo" }
  ];

  var horariosNegocio = null;
  var pocoMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- estado abierto / cerrado ---------- */

  function pintarEstado(preapertura) {
    var caja = $("#estado-negocio");
    var kicker = $("#hero-kicker");
    if (!caja || !horariosNegocio) return;
    var texto = caja.querySelector(".estado__texto");

    if (preapertura) {
      caja.classList.remove("estado--abierto");
      texto.textContent = "Abrimos pronto";
      if (kicker) kicker.textContent = "Café · Cocina · Lounge — El Centro de Buenaventura";
      return;
    }
    var e = TuColitaHorario.estado(horariosNegocio);
    caja.classList.toggle("estado--abierto", e.abierto);
    texto.textContent = e.texto;
    // El encabezado saluda según la hora de Buenaventura.
    if (kicker) kicker.textContent = TuColitaHorario.saludo(horariosNegocio);
  }

  function pintarTablaHorarios() {
    var tabla = $("#tabla-horarios tbody");
    if (!tabla || !horariosNegocio) return;
    var hoy = CLAVES_DIA[TuColitaHorario.ahoraEnColombia().dia];
    tabla.innerHTML = ROTULOS_TABLA.map(function (d) {
      var h = horariosNegocio[d.clave];
      var valor = (!h || h.cerrado) ? "Cerrado"
        : TuColitaHorario.horaBonita(h.abre) + " – " + TuColitaHorario.horaBonita(h.cierra);
      return "<tr" + (d.clave === hoy ? ' class="hoy"' : "") + "><td>" + d.rotulo + "</td><td>" + valor + "</td></tr>";
    }).join("");
  }

  /* ---------- horarios del pie, agrupados ---------- */

  // "Lunes a jueves y domingo", "Viernes y sábado": junta los días con el
  // mismo horario y los nombra por tramos seguidos.
  function nombrarDias(claves) {
    var orden = ROTULOS_TABLA.map(function (d) { return d.clave; });
    var nombre = {};
    ROTULOS_TABLA.forEach(function (d) { nombre[d.clave] = d.rotulo.toLowerCase(); });
    var idx = claves.map(function (k) { return orden.indexOf(k); }).sort(function (a, b) { return a - b; });

    var tramos = [], actual = [idx[0]];
    for (var i = 1; i < idx.length; i++) {
      if (idx[i] === idx[i - 1] + 1) actual.push(idx[i]);
      else { tramos.push(actual); actual = [idx[i]]; }
    }
    tramos.push(actual);

    var partes = tramos.map(function (t) {
      var a = nombre[orden[t[0]]], b = nombre[orden[t[t.length - 1]]];
      if (t.length === 1) return a;
      if (t.length === 2) return a + " y " + b;
      return a + " a " + b;
    });
    var texto = partes.length > 1
      ? partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1]
      : partes[0];
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  function pintarHorariosPie() {
    var caja = $("#footer-horarios");
    if (!caja || !horariosNegocio) return;
    var grupos = {};
    ROTULOS_TABLA.forEach(function (d) {
      var h = horariosNegocio[d.clave];
      if (!h || h.cerrado) return;
      var llave = h.abre + "-" + h.cierra;
      (grupos[llave] = grupos[llave] || { h: h, dias: [] }).dias.push(d.clave);
    });
    var html = Object.keys(grupos).map(function (k) {
      var g = grupos[k];
      return '<div class="footer__horario"><p class="footer__dias">' + nombrarDias(g.dias) +
        "</p><p>De " + TuColitaHorario.horaBonita(g.h.abre) + " a " +
        TuColitaHorario.horaBonita(g.h.cierra) + "</p></div>";
    }).join("");
    if (html) caja.innerHTML = html;
  }

  /* ---------- textos editables desde negocio.json ---------- */

  function pintarTextos(t) {
    if (!t) return;
    var mapa = {
      "hero-titulo": t.heroTitulo, "hero-bajada": t.heroBajada, "hero-voz": t.heroVoz,
      "concepto-titulo": t.conceptoTitulo, "concepto-p1": t.conceptoParrafo1,
      "concepto-p2": t.conceptoParrafo2, "noche-titulo": t.nocheTitulo,
      "noche-parrafo": t.nocheParrafo, "noche-epigrafe": t.nocheEpigrafe,
      "muro-parrafo": t.muroParrafo, "carta-titulo": t.cartaTitulo
    };
    Object.keys(mapa).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && mapa[id]) el.textContent = mapa[id];
    });
  }

  /* ---------- nav: gana vidrio al hacer scroll ---------- */

  var nav = $("#nav");
  function ajustarNav() { nav.classList.toggle("con-fondo", window.scrollY > 28); }
  window.addEventListener("scroll", ajustarNav, { passive: true });
  ajustarNav();

  /* ---------- el emblema sigue al puntero, muy poquito ---------- */

  /* ---------- conmutador Día / Noche ---------- */

  function temaActual() {
    var guardado = document.documentElement.getAttribute("data-tema");
    if (guardado) return guardado;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "dia" : "noche";
  }

  function prepararTema() {
    var caja = $("#conmutador-tema");
    if (!caja) return;
    var marcar = function (tema) {
      caja.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.tema === tema ? "true" : "false");
      });
    };
    marcar(temaActual());
    caja.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-tema]");
      if (!b) return;
      document.documentElement.setAttribute("data-tema", b.dataset.tema);
      try { localStorage.setItem("tucolita_tema", b.dataset.tema); } catch (e) { }
      marcar(b.dataset.tema);
    });
  }

  function prepararEmblema() {
    // Hay dos marcas (noche y día); se inclinan las dos, porque la
    // visible depende del tema y puede cambiar sin recargar.
    var emblemas = document.querySelectorAll(".hero__marca");
    if (!emblemas.length || pocoMovimiento) return;
    if (!window.matchMedia("(hover: hover)").matches) return;   // en táctil, quieto

    var hero = emblemas[0].closest(".hero");
    var pendiente = false, x = 0, y = 0;

    hero.addEventListener("pointermove", function (ev) {
      var caja = hero.getBoundingClientRect();
      x = ((ev.clientX - caja.left) / caja.width - .5) * 2;
      y = ((ev.clientY - caja.top) / caja.height - .5) * 2;
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(function () {
        pendiente = false;
        var t = "perspective(900px) rotateY(" + (x * 7).toFixed(2) + "deg) rotateX(" +
                (-y * 7).toFixed(2) + "deg) translateZ(0)";
        emblemas.forEach(function (el) { el.style.transform = t; });
      });
    });
    hero.addEventListener("pointerleave", function () {
      emblemas.forEach(function (el) { el.style.transform = ""; });
    });
  }

  /* ---------- muro: el iframe entra solo cuando se ve ---------- */

  function prepararMuro() {
    var marco = $("#muro-marco");
    if (!marco) return;
    // Con JS se reserva el alto del Padlet; si no carga en 12 s, la caja vuelve a ser corta (sin hueco)
    marco.classList.add("muro__marco--vivo");
    var aviso = marco.querySelector(".muro__cargando");
    if (aviso) aviso.textContent = "Cargando el muro…";
    var cargar = function () {
      if (marco.dataset.cargado) return;
      marco.dataset.cargado = "1";
      var iframe = document.createElement("iframe");
      var listo = false;
      iframe.onload = function () { listo = true; };
      iframe.src = marco.dataset.muro;
      iframe.loading = "lazy";
      iframe.title = "Muro de la comunidad de Tu Colita en Padlet";
      iframe.allow = "camera;microphone;geolocation";
      marco.innerHTML = "";
      marco.appendChild(iframe);
      setTimeout(function () {
        if (listo) return;
        marco.classList.remove("muro__marco--vivo");
        marco.innerHTML = '<p class="muro__cargando">No pudimos mostrar el muro aquí. Ábrelo completo en Padlet.</p>';
      }, 12000);
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) { cargar(); io.disconnect(); }
        });
      }, { rootMargin: "300px" });
      io.observe(marco);
    } else {
      cargar();
    }
  }

  /* ---------- video de la noche: siempre en bucle, sin sonido ---------- */

  function prepararVideo() {
    var video = $("#video-noche");
    if (!video) return;
    var reproducir = function () {
      var intento = video.play();
      if (intento && intento.catch) intento.catch(function () {});
    };
    // Algunos celulares (ahorro de batería) frenan el autoplay: se reintenta
    // al primer toque o scroll, y se pausa fuera de pantalla para no gastar.
    ["touchstart", "scroll", "click"].forEach(function (ev) {
      window.addEventListener(ev, function () { if (video.paused) reproducir(); }, { once: true, passive: true });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) reproducir(); else video.pause();
        });
      }, { threshold: .2 }).observe(video);
    } else {
      reproducir();
    }
  }

  /* ---------- revelado al hacer scroll, escalonado por grupo ---------- */

  // Regla: el contenido nunca depende de la animación.
  // - Sin IntersectionObserver o con "reducir movimiento": todo visible, sin animar.
  // - Lo que ya está en pantalla (o arriba) al cargar se muestra de una.
  // - Umbral 0 y margen positivo: se activa un poco antes de entrar.
  // - Red de seguridad: si la persona salta (enlace #, recarga a mitad de página), lo que quedó arriba se muestra.
  function prepararRevelado() {
    // Las fichas entran una tras otra, no todas de golpe.
    document.querySelectorAll(".fichas .ficha").forEach(function (f, i) {
      f.classList.add("revelar");
      f.style.setProperty("--retraso", (i * 90) + "ms");
    });
    var elementos = Array.prototype.slice.call(document.querySelectorAll(".revelar"));
    if (pocoMovimiento || !("IntersectionObserver" in window)) {
      elementos.forEach(function (el) { el.classList.add("visto"); });
      return;
    }
    var alto = window.innerHeight;
    var pendientes = elementos.filter(function (el) {
      if (el.getBoundingClientRect().top < alto) { el.classList.add("visto"); return false; }
      return true;
    });
    document.documentElement.classList.add("revelar-listo");
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("visto");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px 10% 0px", threshold: 0 });
    pendientes.forEach(function (el) { io.observe(el); });
    var esperando = false;
    window.addEventListener("scroll", function () {
      if (esperando || !pendientes.length) return;
      esperando = true;
      requestAnimationFrame(function () {
        esperando = false;
        var h = window.innerHeight;
        pendientes = pendientes.filter(function (el) {
          if (el.classList.contains("visto")) return false;
          if (el.getBoundingClientRect().top < h) { el.classList.add("visto"); io.unobserve(el); return false; }
          return true;
        });
      });
    }, { passive: true });
  }

  /* ---------- acceso al panel de Saenz Deluxe ---------- */
  // La carta, los precios, las fotos y los agotados se editan en el panel general.
  var PANEL = "https://panel.saenzdeluxe.site";
  function prepararAdmin() {
    var boton = $("#boton-admin");
    if (boton) boton.addEventListener("click", function () { location.href = PANEL; });
  }

  /* ---------- arranque ---------- */

  Promise.all([
    fetch("datos/negocio.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }),
    fetch("datos/preapertura.json").then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return null; })
  ]).then(function (res) {
    var negocio = res[0], pre = res[1];
    horariosNegocio = negocio.horarios;
    pintarTextos(negocio.textos);
    pintarTablaHorarios();
    pintarHorariosPie();

    // El estado se recalcula cada medio minuto, así que cuando el
    // contador llega a cero la página pasa a modo en vivo sola.
    var apertura = pre ? Date.parse(pre.apertura) : 0;
    var enPreapertura = function () { return !!(pre && pre.modo && Date.now() < apertura); };
    pintarEstado(enPreapertura());
    setInterval(function () { pintarEstado(enPreapertura()); }, 30000);
    document.addEventListener("tucolita:abierto", function () { pintarEstado(false); });
  }).catch(function () {
    // Sin datos no hay indicador en vivo; la página sigue siendo usable.
    var caja = $("#estado-negocio");
    if (caja) caja.querySelector(".estado__texto").textContent = "Lunes a domingo desde la 1:00 p.m.";
    var tabla = $("#tabla-horarios tbody");
    if (tabla) tabla.innerHTML = "<tr><td>Lunes a jueves y domingo</td><td>1:00 p.m. – 11:00 p.m.</td></tr>" +
      "<tr><td>Viernes y sábado</td><td>1:00 p.m. – 3:00 a.m.</td></tr>";
  });

  // El revelado va primero: si otra función falla, el contenido igual se ve.
  prepararRevelado();
  [prepararTema, prepararEmblema, prepararMuro, prepararVideo, prepararAdmin].forEach(function (f) {
    try { f(); } catch (e) { if (window.console) console.error(e); }
  });
})();
