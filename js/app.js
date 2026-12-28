// VDM: todo lo que se puede probar dentro de la página.
// Tema claro/oscuro, instalar como app, sin internet, giros, credencial con QR, QR para tu negocio,
// lectura de fotos, asistente y la vitrina 3D.
import { matriz } from "./qr.js";
import { iniciarNegocio } from "./negocio.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const vibrar = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };

/* ---------- Aviso breve que se quita solo ---------- */
let tAviso;
function aviso(texto) {
  const el = $("#aviso"); if (!el) return;
  el.textContent = texto; el.classList.add("visible");
  clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove("visible"), 2600);
}

/* ---------- Tema ---------- */
const TEMAS = ["auto", "claro", "oscuro"];
function aplicarTema(t) {
  const raiz = document.documentElement;
  if (t === "auto") raiz.removeAttribute("data-tema"); else raiz.setAttribute("data-tema", t);
  const oscuro = t === "oscuro" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  $('meta[name="theme-color"]').setAttribute("content", oscuro ? "#0c0e12" : "#f7f5f0");
  const b = $("#boton-tema");
  if (b) { b.dataset.modo = t; b.setAttribute("aria-label", "Tema: " + (t === "auto" ? "automático, como tu celular" : t) + ". Toca para cambiar."); }
}
function iniciarTema() {
  let t = "auto"; try { t = localStorage.getItem("vdm-tema") || "auto"; } catch (e) {}
  aplicarTema(t);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { let x = "auto"; try { x = localStorage.getItem("vdm-tema") || "auto"; } catch (e) {} if (x === "auto") aplicarTema("auto"); });
  const b = $("#boton-tema"); if (!b) return;
  b.addEventListener("click", () => {
    vibrar();
    const sig = TEMAS[(TEMAS.indexOf(b.dataset.modo || "auto") + 1) % 3];
    try { localStorage.setItem("vdm-tema", sig); } catch (e) {}
    aplicarTema(sig);
    aviso(sig === "auto" ? "Tema automático, igual que tu celular" : sig === "claro" ? "Modo claro" : "Modo oscuro");
  });
}

/* ---------- Instalar como app ---------- */
function iniciarInstalar() {
  const botones = $$("[data-instalar]"), hoja = $("#hoja-iphone");
  const instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const esIphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let pendiente = null;
  const estado = $("#estado-instalar");
  const decir = (t) => { if (estado) estado.textContent = t; };
  if (instalada) { decir("Ya la tienes instalada. Estás usando VDM como app."); botones.forEach((b) => { b.disabled = true; b.textContent = "Ya está instalada"; }); return; }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); pendiente = e; decir("Lista para instalar con un toque."); });
  window.addEventListener("appinstalled", () => { decir("Listo, ya quedó en tu pantalla de inicio."); aviso("VDM quedó instalada"); botones.forEach((b) => { b.disabled = true; b.textContent = "Ya está instalada"; }); });
  botones.forEach((b) => b.addEventListener("click", async () => {
    vibrar();
    if (pendiente) { pendiente.prompt(); const r = await pendiente.userChoice.catch(() => null); pendiente = null; if (r && r.outcome === "accepted") decir("Instalando…"); return; }
    if (esIphone && hoja) { hoja.showModal(); return; }
    if (hoja) { $("#hoja-titulo").textContent = "Instálala desde el menú del navegador"; $("#hoja-pasos").innerHTML = "<li>Toca el menú de tres puntos del navegador.</li><li>Elige <strong>Instalar app</strong> o <strong>Agregar a pantalla de inicio</strong>.</li><li>Confirma y listo: queda con su ícono.</li>"; hoja.showModal(); }
  }));
  if (hoja) { hoja.addEventListener("click", (e) => { if (e.target === hoja) hoja.close(); }); $$("[data-cerrar]", hoja).forEach((x) => x.addEventListener("click", () => hoja.close())); }
}

/* ---------- Sin internet ---------- */
function iniciarSinInternet() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  const banda = $("#sin-red");
  const ver = () => { if (banda) banda.hidden = navigator.onLine; };
  window.addEventListener("online", () => { ver(); aviso("Volvió la conexión"); });
  window.addEventListener("offline", ver); ver();
}

/* ---------- Por giro ---------- */
function iniciarGiros() {
  const tabs = $$('[role="tab"]', $("#giros")); if (!tabs.length) return;
  const elegir = (t, foco) => {
    tabs.forEach((x) => { const si = x === t; x.setAttribute("aria-selected", si); x.tabIndex = si ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !si; });
    if (foco) t.focus();
    t.scrollIntoView({ block: "nearest", inline: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { vibrar(); elegir(t); });
    t.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      e.preventDefault(); elegir(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
}

/* ---------- QR dibujado en un lienzo ---------- */
function pintarQR(g, texto, x, y, lado) {
  const m = matriz(texto), n = m.length, borde = 2, celda = lado / (n + borde * 2);
  g.fillStyle = "#fff"; g.fillRect(x, y, lado, lado); g.fillStyle = "#0c0e12";
  m.forEach((fila, r) => fila.forEach((v, q) => { if (v) g.fillRect(Math.floor(x + (q + borde) * celda), Math.floor(y + (r + borde) * celda), Math.ceil(celda), Math.ceil(celda)); }));
}
function descargar(lienzo, nombre) {
  lienzo.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); aviso("Imagen guardada"); }, "image/png");
}
function compartirImagen(lienzo, nombre, texto) {
  lienzo.toBlob(async (b) => {
    if (!b) return;
    const f = new File([b], nombre, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: texto }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    descargar(lienzo, nombre);
  }, "image/png");
}
function cortarTexto(g, t, max) { if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); return t + "…"; }

/* ---------- Credencial digital ---------- */
function iniciarCredencial() {
  const form = $("#form-credencial"), lienzo = $("#lienzo-credencial"); if (!form || !lienzo) return;
  const g = lienzo.getContext("2d"), W = 1012, H = 638;
  lienzo.width = W; lienzo.height = H;
  const fuente = getComputedStyle(document.body).fontFamily;
  let folio = String(Math.floor(100000 + Math.random() * 899999));
  function dibujar() {
    const d = Object.fromEntries(new FormData(form));
    const nombre = (d.nombre || "").trim() || "Tu nombre", rol = (d.rol || "").trim() || "Cliente frecuente", negocio = (d.negocio || "").trim() || "Tu negocio";
    const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#14171d"); f.addColorStop(1, "#0a0b0e");
    g.clearRect(0, 0, W, H); g.save(); rr(g, 0, 0, W, H, 44); g.clip(); g.fillStyle = f; g.fillRect(0, 0, W, H);
    const brillo = g.createRadialGradient(W * .85, -40, 10, W * .85, -40, 520); brillo.addColorStop(0, "rgba(240,180,41,.35)"); brillo.addColorStop(1, "rgba(240,180,41,0)");
    g.fillStyle = brillo; g.fillRect(0, 0, W, H);
    g.fillStyle = "#f0b429"; g.fillRect(0, H - 14, W, 14);
    g.fillStyle = "#f0b429"; rr(g, 56, 52, 64, 64, 16); g.fill();
    g.strokeStyle = "#12100a"; g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(72, 70); g.lineTo(88, 98); g.lineTo(104, 70); g.stroke();
    g.fillStyle = "#eef1f5"; g.font = `800 30px ${fuente}`; g.textBaseline = "middle"; g.fillText(cortarTexto(g, negocio, 470), 140, 84);
    g.fillStyle = "#aab3bf"; g.font = `600 22px ${fuente}`; g.fillText("CREDENCIAL DIGITAL", 56, 190);
    g.fillStyle = "#eef1f5"; g.font = `800 58px ${fuente}`; g.fillText(cortarTexto(g, nombre, 540), 56, 262);
    g.fillStyle = "#f0b429"; g.font = `700 30px ${fuente}`; g.fillText(cortarTexto(g, rol, 540), 56, 326);
    g.fillStyle = "#7f8a98"; g.font = `600 22px ${fuente}`; g.fillText("FOLIO", 56, 470); g.fillText("VIGENCIA", 260, 470);
    g.fillStyle = "#eef1f5"; g.font = `700 30px ${fuente}`; g.fillText(folio, 56, 508);
    const hoy = new Date(); const vig = new Date(hoy.getFullYear() + 1, hoy.getMonth(), hoy.getDate());
    g.fillText(vig.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Tijuana" }), 260, 508);
    g.fillStyle = "#fff"; rr(g, 668, 150, 290, 290, 22); g.fill();
    pintarQR(g, `Credencial de muestra · ${negocio} · ${nombre} · ${rol} · Folio ${folio}`.slice(0, 200), 680, 162, 266);
    g.fillStyle = "#aab3bf"; g.font = `600 20px ${fuente}`; g.textAlign = "center"; g.fillText("Escanéala para validar", 813, 476); g.textAlign = "left";
    g.fillStyle = "#7f8a98"; g.font = `500 18px ${fuente}`; g.fillText("Muestra hecha por VDM, Vitrina Digital México", 56, 572);
    g.restore();
  }
  form.addEventListener("input", dibujar);
  form.addEventListener("submit", (e) => { e.preventDefault(); vibrar(); compartirImagen(lienzo, "credencial-vdm.png", "Mi credencial digital"); });
  $("#credencial-nueva").addEventListener("click", () => { folio = String(Math.floor(100000 + Math.random() * 899999)); dibujar(); vibrar(); });
  dibujar();
  document.fonts && document.fonts.ready.then(dibujar);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- QR para tu negocio ---------- */
function iniciarQR() {
  const form = $("#form-qr"), lienzo = $("#lienzo-qr"), err = $("#qr-error"), destino = $("#qr-destino"); if (!form) return;
  const g = lienzo.getContext("2d"); lienzo.width = lienzo.height = 720;
  const tipo = () => form.querySelector('[name="tipo"]:checked').value;
  const campo = $("#qr-dato"), etiqueta = $('label[for="qr-dato"]');
  function ajustarCampo() {
    const w = tipo() === "whatsapp";
    etiqueta.textContent = w ? "Número de WhatsApp (10 dígitos)" : "Dirección de tu página";
    campo.inputMode = w ? "tel" : "url"; campo.type = w ? "tel" : "url"; campo.placeholder = w ? "664 123 4567" : "https://minegocio.com";
    campo.autocomplete = w ? "tel" : "url";
  }
  function enlace() {
    const v = campo.value.trim();
    if (tipo() === "whatsapp") {
      let n = v.replace(/\D/g, ""); if (n.length === 12 && n.startsWith("52")) n = n.slice(2);
      if (n.length !== 10) return { error: "Escribe los 10 dígitos del número, sin el +52." };
      const msj = ($("#qr-mensaje").value.trim() || "Hola, vi su código y quiero información.");
      return { url: `https://wa.me/52${n}?text=${encodeURIComponent(msj)}` };
    }
    let u = v; if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
    try { const x = new URL(u); if (!x.hostname.includes(".")) throw 0; return { url: x.href }; } catch (e) { return { error: "Escribe una dirección completa, por ejemplo minegocio.com" }; }
  }
  function dibujar(mostrarError) {
    const r = enlace();
    g.fillStyle = "#fff"; g.fillRect(0, 0, 720, 720);
    if (r.error) {
      campo.setAttribute("aria-invalid", mostrarError ? "true" : "false"); err.textContent = mostrarError ? r.error : "";
      pintarQR(g, "https://vdm-sitio.vercel.app/", 40, 40, 640); g.fillStyle = "rgba(255,255,255,.82)"; g.fillRect(0, 0, 720, 720);
      destino.textContent = "Escribe tu dato y aparece tu código."; return null;
    }
    campo.setAttribute("aria-invalid", "false"); err.textContent = "";
    if (r.url.length > 200) { err.textContent = "El texto es muy largo para un código. Hazlo más corto."; return null; }
    pintarQR(g, r.url, 40, 40, 640);
    destino.textContent = tipo() === "whatsapp" ? "Al escanearlo se abre un chat de WhatsApp con ese número." : "Al escanearlo se abre " + new URL(r.url).hostname;
    return r.url;
  }
  form.addEventListener("change", (e) => { if (e.target.name === "tipo") { ajustarCampo(); campo.value = ""; } dibujar(false); });
  form.addEventListener("input", () => dibujar(false));
  form.addEventListener("submit", (e) => { e.preventDefault(); vibrar(); if (dibujar(true)) compartirImagen(lienzo, "codigo-qr.png", "Código QR de mi negocio"); else campo.focus(); });
  ajustarCampo(); dibujar(false);
}

/* ---------- Leer una foto (en el mismo celular) ---------- */
function iniciarFoto() {
  const entrada = $("#foto-archivo"), estado = $("#foto-estado"), salida = $("#foto-texto"), vista = $("#foto-vista"), copiar = $("#foto-copiar"); if (!entrada) return;
  entrada.addEventListener("change", async () => {
    const f = entrada.files && entrada.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { estado.textContent = "Ese archivo no es una foto. Elige una imagen."; return; }
    vista.src = URL.createObjectURL(f); vista.hidden = false; salida.value = ""; copiar.disabled = true;
    estado.textContent = navigator.onLine ? "Leyendo la foto en tu celular… la primera vez tarda un poco más." : "Sin internet: la primera lectura necesita conexión para bajar el lector.";
    if (!navigator.onLine) return;
    const barra = $("#foto-barra"); barra.hidden = false; barra.value = 0;
    try {
      const m = await import("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js");
      const crear = m.createWorker || (m.default && m.default.createWorker);
      const w = await crear("spa", 1, { logger: (x) => { if (x.status === "recognizing text") barra.value = x.progress; } });
      const r = await w.recognize(f); await w.terminate();
      const t = String(r.data.text || "").trim();
      salida.value = t; copiar.disabled = !t;
      estado.textContent = t ? "Listo. Revisa el texto: la letra a mano a veces se lee mal." : "No encontré letras claras. Prueba con una foto más cerca y con buena luz.";
      if (t) aviso("Foto leída");
    } catch (e) {
      estado.textContent = "No se pudo leer la foto. Revisa tu conexión e intenta de nuevo.";
    } finally { barra.hidden = true; }
  });
  copiar.addEventListener("click", async () => { try { await navigator.clipboard.writeText(salida.value); aviso("Texto copiado"); } catch (e) { salida.select(); } });
}

/* ---------- Asistente ---------- */
const RESPUESTAS = [
  { k: ["precio", "cuesta", "cobran", "costo", "cuanto", "paquete", "mensualidad"], r: "Los precios están en la sección Precios de esta página. Las apps y sistemas a la medida se cotizan según lo que necesites, después de la auditoría gratis.", ir: "#precios", boton: "Ver precios" },
  { k: ["tarda", "tiempo", "dias", "rapido", "cuando"], r: "Una página queda lista en máximo 3 días hábiles. Una app o un sistema más grande depende de lo que lleve; en la auditoría te decimos el tiempo exacto." },
  { k: ["pagar", "pago", "adelantado", "anticipo"], r: "Primero ves la vista previa de tu proyecto y lo apruebas. Después pagas." },
  { k: ["app", "aplicacion", "instalar", "icono", "descargar"], r: "Hacemos apps que se instalan en el celular desde el navegador, con su ícono, sin pasar por tiendas. Esta misma página se instala: pruébalo con el botón Instalar.", ir: "#demo-app", boton: "Probar instalar" },
  { k: ["3d", "recorrido", "showroom", "departamento", "inmobiliaria", "maqueta"], r: "Hacemos showrooms y recorridos 3D para que tus clientes vean tu local, tus departamentos o tus productos como si estuvieran ahí. Arriba hay una vitrina 3D que puedes mover con el dedo.", ir: "#demo-3d", boton: "Ver la vitrina 3D" },
  { k: ["internet", "señal", "offline", "conexion"], r: "Nuestras apps siguen abriendo sin internet con lo último que se cargó. Esta página también: si se va la señal, lo que ya viste sigue aquí." },
  { k: ["google", "cuenta", "contraseña", "entrar", "sesion"], r: "Podemos poner entrada con un toque usando la cuenta de Google de tus clientes o tu equipo, sin contraseñas." },
  { k: ["credencial", "qr", "codigo"], r: "Hacemos credenciales digitales con código QR para socios, jugadores o clientes, y códigos QR que abren tu WhatsApp o tu página. Los dos se pueden probar aquí abajo.", ir: "#demo-credencial", boton: "Probar credencial" },
  { k: ["foto", "ticket", "hoja", "leer", "acta", "documento"], r: "Tomas foto a una hoja o ticket y la app saca el texto sola, en el mismo celular. Lo puedes probar en la sección Leer una foto.", ir: "#demo-foto", boton: "Probar con una foto" },
  { k: ["liga", "equipo", "futbol", "torneo", "tabla", "goleo", "club"], r: "Para ligas y equipos hacemos apps con tabla de posiciones, goleo, calendario, alineaciones, cobros de cada jugador y credenciales." },
  { k: ["restaurante", "menu", "comida", "taqueria", "cafe"], r: "Para restaurantes: página con menú, botón de WhatsApp para pedidos, Google Maps al día y un asistente que contesta horarios y pedidos frecuentes." },
  { k: ["cita", "reserva", "agenda", "consultorio", "clinica", "doctor", "dentista", "estetica", "barberia"], r: "Para negocios con citas: página con reservas en línea, recordatorio por WhatsApp y un asistente que responde las dudas de siempre." },
  { k: ["giro", "negocio", "sirve", "que hacen", "servicios", "ofrecen"], r: "Hacemos páginas web, Google Maps, WhatsApp Business, apps instalables, showrooms 3D, asistentes que responden solos, credenciales con QR, cobros, reservas y reportes. Mira la sección Por giro para ver lo que va con tu negocio.", ir: "#giros", boton: "Ver por giro" },
  { k: ["redes", "facebook", "instagram", "tiktok", "publicaciones", "community"], r: "No manejamos redes sociales ni publicaciones. Nos enfocamos en tu página, tus apps y que te encuentren en Google." },
  { k: ["hola", "buenas", "que tal", "buen dia"], r: "Hola. Pregúntame lo que quieras de VDM: qué hacemos, cuánto tarda, precios o apps." },
  { k: ["gracias", "ok", "va", "perfecto"], r: "Con gusto. Si quieres empezar, déjanos tus datos en el formulario y te respondemos.", ir: "#contacto", boton: "Ir al formulario" },
  { k: ["contacto", "whatsapp", "telefono", "hablar", "persona", "asesor"], r: "Déjanos tus datos en el formulario de abajo y te respondemos al teléfono o correo que nos dejes.", ir: "#contacto", boton: "Ir al formulario" },
];
const limpiar = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function responder(texto) {
  const t = limpiar(texto); let mejor = null, puntos = 0;
  for (const x of RESPUESTAS) { const p = x.k.reduce((s, k) => s + (t.includes(limpiar(k)) ? k.length : 0), 0); if (p > puntos) { puntos = p; mejor = x; } }
  return mejor || { r: "Esa no la sé contestar todavía. Déjanos tu pregunta en el formulario y te responde una persona.", ir: "#contacto", boton: "Ir al formulario" };
}
function iniciarAsistente() {
  const caja = $("#chat-mensajes"), form = $("#form-chat"), campo = $("#chat-campo"); if (!form) return;
  const poner = (quien, texto, x) => {
    const p = document.createElement("div"); p.className = "burbuja burbuja-" + quien; p.textContent = texto;
    if (x && x.ir) { const a = document.createElement("a"); a.href = x.ir; a.className = "burbuja-enlace"; a.textContent = x.boton; p.appendChild(a); }
    caja.appendChild(p); caja.scrollTop = caja.scrollHeight;
  };
  const preguntar = (texto) => {
    if (!texto.trim()) return; vibrar(); poner("tu", texto);
    const esp = document.createElement("div"); esp.className = "burbuja burbuja-vdm escribiendo"; esp.setAttribute("aria-label", "Escribiendo"); esp.innerHTML = "<i></i><i></i><i></i>"; caja.appendChild(esp); caja.scrollTop = caja.scrollHeight;
    setTimeout(() => { esp.remove(); const r = responder(texto); poner("vdm", r.r, r); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550);
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); preguntar(campo.value); campo.value = ""; });
  $$("[data-pregunta]").forEach((b) => b.addEventListener("click", () => preguntar(b.dataset.pregunta)));
}

/* ---------- Vitrina 3D (se carga al acercarse) ---------- */
function hayWebGL() { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
function iniciar3D() {
  const zona = $("#demo-3d"), lienzo = $("#lienzo-3d"); if (!zona || !lienzo) return;
  const botones = $$("[data-vista]", zona), estado = $("#estado-3d");
  conectarBotones();
  if (!hayWebGL()) { zona.classList.add("sin-3d"); if (estado) estado.textContent = "Tu navegador no muestra 3D. Abre el recorrido completo de Torre Mirador desde otro navegador."; return; }
  let api = null, cargando = false;
  const cargar = () => {
    if (cargando) return; cargando = true;
    import("./vitrina3d.js").then((m) => {
      api = m.iniciarVitrina(lienzo, { alCambiar: (i) => botones.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.vista === i))) });
      zona.classList.add("listo-3d");
    }).catch(() => { zona.classList.add("sin-3d"); if (estado) estado.textContent = "No se pudo cargar la vitrina 3D. Revisa tu conexión y vuelve a abrir la página."; });
  };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { cargar(); o.disconnect(); } }, { rootMargin: "400px" }).observe(zona);
  function conectarBotones() {
  const TEXTOS = [
    "Página web: tu negocio en el celular de tus clientes, con WhatsApp, mapa y reseñas a un toque.",
    "Departamentos: recorridos y maquetas 3D para vender antes de terminar la obra.",
    "Apps para ligas: tabla, goleo, credenciales y cobros en el celular de cada equipo.",
    "Toda la vitrina: gírala con el dedo o acércate a cada pieza.",
  ];
  botones.forEach((b) => b.addEventListener("click", () => {
    vibrar(); const i = +b.dataset.vista;
    $("#vitrina-texto").textContent = TEXTOS[i];
    botones.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    api && api.enfocar(i);
  }));
  }
}

/* ---------- Aparecer al bajar ---------- */
function iniciarAparecer() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const els = $$(".aparece"); document.documentElement.classList.add("con-movimiento");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  els.forEach((el) => io.observe(el));
}

/* ---------- Compartir por WhatsApp ---------- */
function iniciarCompartir() {
  $$("[data-compartir]").forEach((b) => b.addEventListener("click", async () => {
    vibrar();
    const datos = { title: "VDM — Vitrina Digital México", text: "Mira esto: páginas web, apps y showrooms 3D para negocios.", url: "https://vdm-sitio.vercel.app/" };
    if (navigator.share) { try { await navigator.share(datos); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    window.open("https://wa.me/?text=" + encodeURIComponent(datos.text + " " + datos.url), "_blank", "noopener");
  }));
}

/* ---------- Toque: estado presionado ---------- */
document.addEventListener("pointerdown", (e) => { const b = e.target.closest(".boton, .chip, [role=tab]"); if (b) b.classList.add("presionado"); }, { passive: true });
["pointerup", "pointercancel", "pointerleave"].forEach((ev) => document.addEventListener(ev, () => $$(".presionado").forEach((b) => b.classList.remove("presionado")), { passive: true }));

/* ---------- "Quiero esto": deja escrito el giro en el formulario ---------- */
function iniciarAbrir() {
  $$("[data-abrir]").forEach((a) => a.addEventListener("click", () => { const t = document.getElementById(a.dataset.abrir); t && t.click(); }));
}
function iniciarPedir() {
  $$("[data-pedir]").forEach((a) => a.addEventListener("click", () => {
    const m = $("#mensaje"); if (m && !m.value.trim()) m.value = a.dataset.pedir + ". Me interesa lo que vi en la página.";
  }));
}

iniciarPedir(); iniciarNegocio(); iniciarAbrir(); iniciarTema(); iniciarInstalar(); iniciarSinInternet(); iniciarGiros(); iniciarCredencial(); iniciarQR(); iniciarFoto(); iniciarAsistente(); iniciar3D(); iniciarAparecer(); iniciarCompartir();
