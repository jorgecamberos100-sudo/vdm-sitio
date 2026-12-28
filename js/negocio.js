// "Tu negocio de ejemplo": un sistema chiquito que funciona de verdad dentro de VDM.
// Menú y pedido por WhatsApp, citas, cobros, tabla de resultados, reporte para imprimir y permisos por encargado.
// Todo con datos de EJEMPLO que se guardan solo en este aparato. No cobra nada ni manda nada solo.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LLAVE = "vdm-ejemplo-v1";
const pesos = (n) => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " MXN";
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const INICIO = () => ({
  menu: [
    { id: "m1", nombre: "Tacos de asada (3)", precio: 95 },
    { id: "m2", nombre: "Quesadilla", precio: 65 },
    { id: "m3", nombre: "Agua fresca", precio: 30 },
    { id: "m4", nombre: "Flan de la casa", precio: 45 },
  ],
  carrito: {},
  citas: [{ dia: 1, hora: "11:00", nombre: "Cliente de ejemplo" }],
  clientes: [
    { nombre: "Ana (ejemplo)", monto: 500, pagado: true },
    { nombre: "Luis (ejemplo)", monto: 500, pagado: false },
    { nombre: "Marta (ejemplo)", monto: 350, pagado: false },
  ],
  equipos: ["Halcones", "Toros", "Pumas", "Lobos"],
  partidos: [{ a: "Halcones", b: "Toros", ga: 2, gb: 1 }, { a: "Pumas", b: "Lobos", ga: 0, gb: 0 }],
  rol: "dueno",
  bitacora: [],
});
let D;
function cargar() { try { D = JSON.parse(localStorage.getItem(LLAVE)) || INICIO(); } catch (e) { D = INICIO(); } }
function guardar() { try { localStorage.setItem(LLAVE, JSON.stringify(D)); } catch (e) {} }
function anotar(t) { const h = new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: "America/Tijuana" }); D.bitacora.unshift(`${h} · ${D.rol === "dueno" ? "Dueño" : "Encargado"}: ${t}`); D.bitacora = D.bitacora.slice(0, 20); }
function avisar(t) { const el = $("#aviso"); if (!el) return; el.textContent = t; el.classList.add("visible"); clearTimeout(avisar.t); avisar.t = setTimeout(() => el.classList.remove("visible"), 2400); }

/* ---------- Menú y pedido ---------- */
function pintarMenu() {
  const lista = $("#neg-menu"); let total = 0, piezas = 0;
  lista.innerHTML = D.menu.map((p) => {
    const n = D.carrito[p.id] || 0; total += n * p.precio; piezas += n;
    return `<li class="neg-fila"><div><strong>${esc(p.nombre)}</strong><span>${pesos(p.precio)}</span></div>
    <div class="contador" role="group" aria-label="Cantidad de ${esc(p.nombre)}"><button type="button" data-menos="${p.id}" aria-label="Quitar uno">−</button><output aria-live="polite">${n}</output><button type="button" data-mas="${p.id}" aria-label="Agregar uno">+</button></div></li>`;
  }).join("");
  $("#neg-total").textContent = pesos(total);
  const b = $("#neg-pedir"); b.disabled = !piezas; b.textContent = piezas ? `Mandar pedido por WhatsApp (${piezas})` : "Agrega algo al pedido";
}
function textoPedido() {
  let total = 0; const lineas = D.menu.filter((p) => D.carrito[p.id]).map((p) => { const n = D.carrito[p.id]; total += n * p.precio; return `• ${n} × ${p.nombre}: ${pesos(n * p.precio)}`; });
  return `Hola, quiero hacer este pedido (ejemplo hecho en VDM):\n${lineas.join("\n")}\nTotal: ${pesos(total)}`;
}

/* ---------- Citas ---------- */
const HORAS = ["09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00"];
function dias() { const r = [], hoy = new Date(); for (let i = 0; i < 5; i++) { const d = new Date(hoy); d.setDate(hoy.getDate() + i); r.push(d); } return r; }
let diaElegido = 0;
function pintarCitas() {
  const ds = dias();
  $("#neg-dias").innerHTML = ds.map((d, i) => `<button type="button" class="chip" data-dia="${i}" aria-pressed="${i === diaElegido}">${i === 0 ? "Hoy" : d.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", timeZone: "America/Tijuana" })}</button>`).join("");
  $("#neg-horas").innerHTML = HORAS.map((h) => {
    const ocupada = D.citas.find((c) => c.dia === diaElegido && c.hora === h);
    return `<button type="button" class="hora${ocupada ? " ocupada" : ""}" data-hora="${h}" ${ocupada ? 'aria-disabled="true"' : ""}>${h}${ocupada ? "<small>Ocupada</small>" : "<small>Libre</small>"}</button>`;
  }).join("");
  const mias = D.citas.filter((c) => c.dia === diaElegido).sort((a, b) => a.hora.localeCompare(b.hora));
  $("#neg-agenda").innerHTML = mias.length ? mias.map((c) => `<li class="neg-fila"><div><strong>${c.hora}</strong><span>${esc(c.nombre)}</span></div><button type="button" class="enlace" data-cancelar="${c.hora}">Cancelar</button></li>`).join("") : `<li class="neg-vacio">No hay citas este día. Toca una hora libre.</li>`;
}

/* ---------- Cobros ---------- */
function pintarCobros() {
  const t = D.clientes.reduce((s, c) => s + c.monto, 0), p = D.clientes.filter((c) => c.pagado).reduce((s, c) => s + c.monto, 0);
  $("#neg-cobros").innerHTML = D.clientes.map((c, i) => `<li class="neg-fila"><div><strong>${esc(c.nombre)}</strong><span>${pesos(c.monto)}</span></div><button type="button" class="estado ${c.pagado ? "pagado" : "debe"}" data-pago="${i}" aria-pressed="${c.pagado}">${c.pagado ? "Pagó" : "Debe"}</button></li>`).join("");
  $("#neg-resumen").innerHTML = `<div><span>Entró</span><strong>${pesos(p)}</strong></div><div><span>Falta</span><strong>${pesos(t - p)}</strong></div>`;
  $("#neg-barra").style.width = (t ? (p / t) * 100 : 0) + "%";
}

/* ---------- Tabla de resultados ---------- */
function tabla() {
  const T = Object.fromEntries(D.equipos.map((e) => [e, { e, pj: 0, g: 0, em: 0, p: 0, gf: 0, gc: 0, pts: 0 }]));
  D.partidos.forEach(({ a, b, ga, gb }) => {
    const A = T[a], B = T[b]; if (!A || !B) return;
    A.pj++; B.pj++; A.gf += ga; A.gc += gb; B.gf += gb; B.gc += ga;
    if (ga > gb) { A.g++; B.p++; A.pts += 3; } else if (ga < gb) { B.g++; A.p++; B.pts += 3; } else { A.em++; B.em++; A.pts++; B.pts++; }
  });
  return Object.values(T).sort((x, y) => y.pts - x.pts || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf || x.e.localeCompare(y.e));
}
function pintarTabla() {
  $("#neg-tabla").innerHTML = tabla().map((r, i) => `<tr><td>${i + 1}</td><th scope="row">${esc(r.e)}</th><td>${r.pj}</td><td>${r.gf - r.gc > 0 ? "+" : ""}${r.gf - r.gc}</td><td><strong>${r.pts}</strong></td></tr>`).join("");
  $("#neg-partidos").innerHTML = D.partidos.slice(-4).reverse().map((m) => `<li>${esc(m.a)} <strong>${m.ga} – ${m.gb}</strong> ${esc(m.b)}</li>`).join("");
}

/* ---------- Permisos ---------- */
function pintarRol() {
  const enc = D.rol === "encargado";
  $$("[data-rol]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rol === D.rol)));
  $("#neg-sin-permiso").hidden = !enc; $("#neg-cobros-zona").hidden = enc;
  $("#neg-rol-nota").textContent = enc ? "Como encargado ves pedidos, citas y la tabla, pero no los cobros." : "Como dueño ves todo, incluidos los cobros.";
  $("#neg-bitacora").innerHTML = D.bitacora.length ? D.bitacora.map((t) => `<li>${esc(t)}</li>`).join("") : "<li class=\"neg-vacio\">Aquí queda quién hizo cada cambio.</li>";
}

function pintar() { pintarMenu(); pintarCitas(); pintarCobros(); pintarTabla(); pintarRol(); }

/* ---------- Reporte para imprimir o guardar en PDF ---------- */
function reporte() {
  const v = window.open("", "_blank"); if (!v) { avisar("Permite ventanas nuevas para ver el reporte"); return; }
  const hoy = new Date().toLocaleString("es-MX", { dateStyle: "long", timeStyle: "short", timeZone: "America/Tijuana" });
  const t = D.clientes.reduce((s, c) => s + c.monto, 0), p = D.clientes.filter((c) => c.pagado).reduce((s, c) => s + c.monto, 0);
  v.document.write(`<!doctype html><html lang="es-MX"><meta charset="utf-8"><title>Reporte de ejemplo · VDM</title><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>body{font:16px/1.5 system-ui,sans-serif;color:#16181d;max-width:720px;margin:32px auto;padding:0 20px}h1{font-size:24px;margin:0}h2{font-size:17px;margin:28px 0 8px}p.n{color:#626b77;margin:4px 0 0}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:8px;border-bottom:1px solid #e3ddd2;font-variant-numeric:tabular-nums}.e{display:inline-block;background:#f0b429;color:#1a1406;font-weight:700;font-size:12px;padding:2px 10px;border-radius:99px}button{font:inherit;font-weight:700;background:#f0b429;border:0;border-radius:99px;padding:12px 22px;margin-top:24px;cursor:pointer}@media print{button{display:none}}</style>
  <span class="e">EJEMPLO</span><h1>Reporte del negocio</h1><p class="n">${esc(hoy)} · hecho en VDM, Vitrina Digital México</p>
  <h2>Cobros</h2><table><tr><th>Cliente</th><th>Monto</th><th>Estado</th></tr>${D.clientes.map((c) => `<tr><td>${esc(c.nombre)}</td><td>${pesos(c.monto)}</td><td>${c.pagado ? "Pagó" : "Debe"}</td></tr>`).join("")}<tr><th>Entró</th><th>${pesos(p)}</th><th>Falta ${pesos(t - p)}</th></tr></table>
  <h2>Citas</h2><table><tr><th>Día</th><th>Hora</th><th>Nombre</th></tr>${D.citas.map((c) => `<tr><td>${dias()[c.dia] ? dias()[c.dia].toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "short", timeZone: "America/Tijuana" }) : ""}</td><td>${c.hora}</td><td>${esc(c.nombre)}</td></tr>`).join("") || "<tr><td colspan=3>Sin citas</td></tr>"}</table>
  <h2>Tabla de posiciones</h2><table><tr><th>#</th><th>Equipo</th><th>PJ</th><th>Pts</th></tr>${tabla().map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.e)}</td><td>${r.pj}</td><td>${r.pts}</td></tr>`).join("")}</table>
  <button onclick="print()">Imprimir o guardar en PDF</button></html>`);
  v.document.close();
}

export function iniciarNegocio() {
  const raiz = $("#demo-negocio"); if (!raiz) return;
  cargar();
  // Pestañas
  const tabs = $$('[role="tab"]', raiz);
  const elegir = (t) => { tabs.forEach((x) => { const si = x === t; x.setAttribute("aria-selected", si); x.tabIndex = si ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !si; }); t.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); };
  tabs.forEach((t, i) => { t.addEventListener("click", () => elegir(t)); t.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; elegir(n); n.focus(); } }); });

  raiz.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mas) { D.carrito[b.dataset.mas] = (D.carrito[b.dataset.mas] || 0) + 1; }
    else if (b.dataset.menos) { D.carrito[b.dataset.menos] = Math.max(0, (D.carrito[b.dataset.menos] || 0) - 1); }
    else if (b.id === "neg-pedir") { window.open("https://wa.me/?text=" + encodeURIComponent(textoPedido()), "_blank", "noopener"); anotar("mandó un pedido"); }
    else if (b.dataset.dia) { diaElegido = +b.dataset.dia; }
    else if (b.dataset.hora) {
      if (b.getAttribute("aria-disabled")) { avisar("Esa hora ya está ocupada"); return; }
      const nombre = ($("#neg-cita-nombre").value || "").trim() || "Cliente de ejemplo";
      D.citas.push({ dia: diaElegido, hora: b.dataset.hora, nombre }); anotar(`apartó cita ${b.dataset.hora}`); avisar(`Cita apartada a las ${b.dataset.hora}`);
    }
    else if (b.dataset.cancelar) { if (!confirm(`¿Cancelar la cita de las ${b.dataset.cancelar}?`)) return; D.citas = D.citas.filter((c) => !(c.dia === diaElegido && c.hora === b.dataset.cancelar)); anotar(`canceló cita ${b.dataset.cancelar}`); }
    else if (b.dataset.pago) { const c = D.clientes[+b.dataset.pago]; c.pagado = !c.pagado; anotar(`${c.pagado ? "registró pago de" : "quitó pago de"} ${c.nombre}`); }
    else if (b.dataset.rol) { D.rol = b.dataset.rol; anotar("entró"); }
    else if (b.id === "neg-reporte") { reporte(); return; }
    else if (b.id === "neg-reiniciar") { if (!confirm("¿Regresar el ejemplo como venía?")) return; D = INICIO(); avisar("Ejemplo reiniciado"); }
    else return;
    try { navigator.vibrate && navigator.vibrate(8); } catch (x) {}
    guardar(); pintar();
  });
  $("#form-resultado").addEventListener("submit", (e) => {
    e.preventDefault(); const f = new FormData(e.target), a = f.get("a"), b = f.get("b"), ga = +f.get("ga"), gb = +f.get("gb");
    const err = $("#neg-res-error");
    if (a === b) { err.textContent = "Elige dos equipos distintos."; return; }
    if (!Number.isInteger(ga) || !Number.isInteger(gb) || ga < 0 || gb < 0 || ga > 30 || gb > 30) { err.textContent = "Escribe los goles de cada equipo, de 0 a 30."; return; }
    err.textContent = ""; D.partidos.push({ a, b, ga, gb }); anotar(`capturó ${a} ${ga}–${gb} ${b}`); guardar(); pintar(); avisar("Resultado guardado y tabla al día");
  });
  const opts = D.equipos.map((x) => `<option>${esc(x)}</option>`).join("");
  $("#neg-a").innerHTML = opts; $("#neg-b").innerHTML = opts; $("#neg-b").selectedIndex = 1;
  pintar();
}
