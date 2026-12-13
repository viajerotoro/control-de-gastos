// =====================================================================
// Control de gastos — toda la lógica de la página
// Los datos se guardan en el navegador con localStorage (no hay servidor).
// =====================================================================

// ---------- 1. Datos fijos ----------

// Categorías disponibles para cada tipo de movimiento, con su ícono y color.
const CATEGORIAS = {
  gasto: [
    { nombre: "Comida", icono: "🛒", color: "#f59e0b" },
    { nombre: "Transporte", icono: "🚌", color: "#3b82f6" },
    { nombre: "Servicios", icono: "💡", color: "#8b5cf6" },
    { nombre: "Alquiler", icono: "🏠", color: "#ef4444" },
    { nombre: "Salud", icono: "💊", color: "#10b981" },
    { nombre: "Ocio", icono: "🎮", color: "#ec4899" },
    { nombre: "Educación", icono: "📚", color: "#06b6d4" },
    { nombre: "Otros", icono: "📦", color: "#6b7280" },
  ],
  ingreso: [
    { nombre: "Sueldo", icono: "💼", color: "#16a34a" },
    { nombre: "Trabajo extra", icono: "🛠️", color: "#22c55e" },
    { nombre: "Otros ingresos", icono: "💵", color: "#84cc16" },
  ],
};

// Nombre con el que se guardan los datos en el navegador.
const CLAVE_GUARDADO = "control-gastos-movimientos";

// Formateador de plata en pesos argentinos: 1234.5 -> "$ 1.234,50"
const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

// ---------- 2. Estado de la aplicación ----------

// Lista de movimientos. Cada uno es un objeto así:
// { id, tipo: "gasto" | "ingreso", descripcion, monto, categoria, fecha: "AAAA-MM-DD" }
let movimientos = cargarMovimientos();

// Si estoy editando un movimiento, acá guardo su id. Si es null, estoy creando uno nuevo.
let idEditando = null;

// ---------- 3. Elementos de la página ----------

// document.querySelector busca un elemento del HTML por su id (con #).
const $ = (selector) => document.querySelector(selector);

const formulario = $("#formulario");
const campoDescripcion = $("#descripcion");
const campoMonto = $("#monto");
const campoCategoria = $("#categoria");
const campoFecha = $("#fecha");
const textoError = $("#error");
const botonGuardar = $("#boton-guardar");
const botonCancelar = $("#boton-cancelar");
const tituloFormulario = $("#titulo-formulario");

const filtroTexto = $("#filtro-texto");
const filtroMes = $("#filtro-mes");
const filtroTipo = $("#filtro-tipo");
const filtroCategoria = $("#filtro-categoria");

const lista = $("#lista");
const mensajeVacio = $("#vacio");
const canvas = $("#grafico");
const leyenda = $("#leyenda");

// ---------- 4. Guardar y leer del navegador ----------

function cargarMovimientos() {
  // localStorage solo guarda texto, por eso se usa JSON para pasar de texto a lista y viceversa.
  try {
    const texto = localStorage.getItem(CLAVE_GUARDADO);
    return texto ? JSON.parse(texto) : [];
  } catch {
    return []; // si algo falla (datos rotos o navegador bloqueado), arranca vacío
  }
}

function guardarMovimientos() {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(movimientos));
  } catch {
    // Si el navegador no deja guardar (por ejemplo, en modo privado), la app sigue funcionando igual.
  }
}

// ---------- 5. Funciones de ayuda ----------

function tipoElegido() {
  return formulario.querySelector('input[name="tipo"]:checked').value;
}

function buscarCategoria(nombre) {
  const todas = [...CATEGORIAS.gasto, ...CATEGORIAS.ingreso];
  return todas.find((c) => c.nombre === nombre) || { icono: "❔", color: "#9ca3af" };
}

function hoy() {
  // Devuelve la fecha de hoy en formato AAAA-MM-DD, que es el que usa <input type="date">.
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().slice(0, 10);
}

function fechaLinda(fechaTexto) {
  // "2026-12-13" -> "13/12/2026"
  const [anio, mes, dia] = fechaTexto.split("-");
  return `${dia}/${mes}/${anio}`;
}

// Llena un <select> de categorías según el tipo (gasto o ingreso).
function llenarCategoriasDelFormulario() {
  const tipo = tipoElegido();
  campoCategoria.innerHTML = CATEGORIAS[tipo]
    .map((c) => `<option value="${c.nombre}">${c.icono} ${c.nombre}</option>`)
    .join("");
}

function llenarFiltroDeCategorias() {
  const todas = [...CATEGORIAS.gasto, ...CATEGORIAS.ingreso];
  filtroCategoria.innerHTML =
    `<option value="todas">Todas las categorías</option>` +
    todas.map((c) => `<option value="${c.nombre}">${c.icono} ${c.nombre}</option>`).join("");
}

// Confirmación en dos toques, sin ventanas emergentes: el primer toque cambia el texto
// del botón y, si se vuelve a tocar en los próximos 3 segundos, se ejecuta la acción.
function pedirConfirmacion(boton, texto, accion) {
  if (boton.dataset.confirmando === "si") {
    boton.dataset.confirmando = "";
    boton.textContent = boton.dataset.textoOriginal;
    accion();
    return;
  }
  boton.dataset.textoOriginal = boton.textContent;
  boton.dataset.confirmando = "si";
  boton.textContent = texto;
  setTimeout(() => {
    if (!boton.isConnected || boton.dataset.confirmando !== "si") return;
    boton.dataset.confirmando = "";
    boton.textContent = boton.dataset.textoOriginal;
  }, 3000);
}

// Evita que un texto escrito por el usuario se interprete como HTML (por seguridad).
function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ---------- 6. Filtros ----------

// Devuelve solo los movimientos que cumplen con todos los filtros elegidos.
function movimientosFiltrados() {
  const texto = filtroTexto.value.trim().toLowerCase();
  const mes = filtroMes.value; // "AAAA-MM" o vacío
  const tipo = filtroTipo.value;
  const categoria = filtroCategoria.value;

  return movimientos
    .filter((m) => !texto || m.descripcion.toLowerCase().includes(texto))
    .filter((m) => !mes || m.fecha.startsWith(mes))
    .filter((m) => tipo === "todos" || m.tipo === tipo)
    .filter((m) => categoria === "todas" || m.categoria === categoria)
    .sort((a, b) => b.fecha.localeCompare(a.fecha)); // los más nuevos primero
}

// ---------- 7. Mostrar todo en pantalla ----------

function actualizarPantalla() {
  const visibles = movimientosFiltrados();
  mostrarResumen(visibles);
  mostrarLista(visibles);
  dibujarGrafico(visibles);
}

function mostrarResumen(lista) {
  // reduce recorre la lista y va acumulando un total.
  const ingresos = lista.filter((m) => m.tipo === "ingreso").reduce((total, m) => total + m.monto, 0);
  const gastos = lista.filter((m) => m.tipo === "gasto").reduce((total, m) => total + m.monto, 0);
  const saldo = ingresos - gastos;

  $("#total-ingresos").textContent = formatoPesos.format(ingresos);
  $("#total-gastos").textContent = formatoPesos.format(gastos);
  const elementoSaldo = $("#saldo");
  elementoSaldo.textContent = formatoPesos.format(saldo);
  elementoSaldo.className = "monto " + (saldo >= 0 ? "positivo" : "negativo");
}

function mostrarLista(visibles) {
  mensajeVacio.hidden = visibles.length > 0;
  if (movimientos.length > 0 && visibles.length === 0) {
    mensajeVacio.textContent = "No hay movimientos con esos filtros.";
  } else {
    mensajeVacio.textContent = 'Todavía no hay movimientos. Cargá uno o tocá "Cargar ejemplo".';
  }

  lista.innerHTML = visibles
    .map((m) => {
      const cat = buscarCategoria(m.categoria);
      const signo = m.tipo === "gasto" ? "−" : "+";
      const clase = m.tipo === "gasto" ? "negativo" : "positivo";
      return `
        <li class="movimiento">
          <span class="icono">${cat.icono}</span>
          <div class="detalle">
            <strong>${escaparHTML(m.descripcion)}</strong>
            <small>${m.categoria} · ${fechaLinda(m.fecha)}</small>
          </div>
          <strong class="${clase}">${signo} ${formatoPesos.format(m.monto)}</strong>
          <div class="botones-fila">
            <button class="mini" data-accion="editar" data-id="${m.id}" aria-label="Editar">✏️</button>
            <button class="mini borrar" data-accion="borrar" data-id="${m.id}" aria-label="Borrar">🗑️</button>
          </div>
        </li>`;
    })
    .join("");
}

// Dibuja un gráfico de dona con los gastos agrupados por categoría.
function dibujarGrafico(visibles) {
  const ctx = canvas.getContext("2d");
  const ancho = canvas.width;
  const alto = canvas.height;
  ctx.clearRect(0, 0, ancho, alto);

  // Sumar los gastos de cada categoría: { Comida: 50000, Transporte: 12000, ... }
  const porCategoria = {};
  for (const m of visibles) {
    if (m.tipo !== "gasto") continue;
    porCategoria[m.categoria] = (porCategoria[m.categoria] || 0) + m.monto;
  }
  const total = Object.values(porCategoria).reduce((a, b) => a + b, 0);

  const centroX = ancho / 2;
  const centroY = alto / 2;
  const radio = Math.min(ancho, alto) / 2 - 10;

  if (total === 0) {
    // Sin gastos: un círculo gris y un mensaje.
    ctx.beginPath();
    ctx.arc(centroX, centroY, radio, 0, Math.PI * 2);
    ctx.arc(centroX, centroY, radio * 0.6, 0, Math.PI * 2, true);
    ctx.fillStyle = "#e5e7eb";
    ctx.fill();
    ctx.fillStyle = "#6b7280";
    ctx.font = "15px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Sin gastos", centroX, centroY + 5);
    leyenda.innerHTML = "";
    return;
  }

  // Ordenar de mayor a menor y dibujar cada porción.
  const porciones = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]);
  let anguloInicio = -Math.PI / 2; // empezar arriba, como un reloj

  for (const [nombre, monto] of porciones) {
    const angulo = (monto / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centroX, centroY);
    ctx.arc(centroX, centroY, radio, anguloInicio, anguloInicio + angulo);
    ctx.closePath();
    ctx.fillStyle = buscarCategoria(nombre).color;
    ctx.fill();
    anguloInicio += angulo;
  }

  // Agujero del medio para que quede como una dona, con el total adentro.
  ctx.beginPath();
  ctx.arc(centroX, centroY, radio * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.textAlign = "center";
  ctx.font = "13px system-ui";
  ctx.fillText("Total gastado", centroX, centroY - 8);
  ctx.font = "bold 18px system-ui";
  ctx.fillText(formatoPesos.format(total), centroX, centroY + 16);

  // Leyenda con el porcentaje de cada categoría.
  leyenda.innerHTML = porciones
    .map(([nombre, monto]) => {
      const cat = buscarCategoria(nombre);
      const porcentaje = Math.round((monto / total) * 100);
      return `<li><span class="color" style="background:${cat.color}"></span>
                ${cat.icono} ${nombre}
                <span class="porcentaje">${formatoPesos.format(monto)} · ${porcentaje}%</span></li>`;
    })
    .join("");
}

// ---------- 8. Formulario: agregar y editar ----------

function limpiarFormulario() {
  formulario.reset();
  campoFecha.value = hoy();
  llenarCategoriasDelFormulario();
  textoError.textContent = "";
  idEditando = null;
  tituloFormulario.textContent = "Nuevo movimiento";
  botonGuardar.textContent = "Agregar";
  botonCancelar.hidden = true;
}

// Revisa que los datos estén bien. Devuelve un texto de error, o "" si está todo bien.
function validar(descripcion, monto, fecha) {
  if (descripcion === "") return "Escribí una descripción.";
  if (!Number.isFinite(monto) || monto <= 0) return "El monto tiene que ser mayor a cero.";
  if (fecha === "") return "Elegí una fecha.";
  return "";
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault(); // evita que la página se recargue al enviar el formulario

  const descripcion = campoDescripcion.value.trim();
  const monto = Number(campoMonto.value);
  const fecha = campoFecha.value;

  const error = validar(descripcion, monto, fecha);
  if (error) {
    textoError.textContent = error;
    return;
  }

  const datos = { tipo: tipoElegido(), descripcion, monto, categoria: campoCategoria.value, fecha };

  if (idEditando) {
    // Editar: reemplazar el movimiento que tiene ese id.
    movimientos = movimientos.map((m) => (m.id === idEditando ? { ...m, ...datos } : m));
  } else {
    // Nuevo: crear un id único y agregarlo a la lista.
    movimientos.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), ...datos });
  }

  guardarMovimientos();
  limpiarFormulario();
  actualizarPantalla();
});

botonCancelar.addEventListener("click", limpiarFormulario);

// Cuando se cambia entre "Gasto" e "Ingreso", cambian las categorías.
formulario.querySelectorAll('input[name="tipo"]').forEach((radio) =>
  radio.addEventListener("change", llenarCategoriasDelFormulario)
);

// ---------- 9. Botones de cada fila (editar y borrar) ----------

// Un solo "escuchador" en la lista sirve para todos los botones (se llama delegación de eventos).
lista.addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-accion]");
  if (!boton) return;
  const id = boton.dataset.id;
  const movimiento = movimientos.find((m) => m.id === id);
  if (!movimiento) return;

  if (boton.dataset.accion === "borrar") {
    // Primer toque: pide confirmación. Segundo toque: borra.
    pedirConfirmacion(boton, "¿Borrar?", () => {
      movimientos = movimientos.filter((m) => m.id !== id);
      guardarMovimientos();
      if (idEditando === id) limpiarFormulario();
      actualizarPantalla();
    });
  }

  if (boton.dataset.accion === "editar") {
    idEditando = id;
    formulario.querySelector(`input[value="${movimiento.tipo}"]`).checked = true;
    llenarCategoriasDelFormulario();
    campoDescripcion.value = movimiento.descripcion;
    campoMonto.value = movimiento.monto;
    campoCategoria.value = movimiento.categoria;
    campoFecha.value = movimiento.fecha;
    tituloFormulario.textContent = "Editar movimiento";
    botonGuardar.textContent = "Guardar cambios";
    botonCancelar.hidden = false;
    campoDescripcion.focus();
  }
});

// ---------- 10. Filtros: se actualiza la pantalla cada vez que cambian ----------

[filtroTexto, filtroMes, filtroTipo, filtroCategoria].forEach((filtro) =>
  filtro.addEventListener("input", actualizarPantalla)
);

// ---------- 11. Botones extra ----------

// Carga movimientos de ejemplo del mes actual, para mostrar la app funcionando.
$("#boton-ejemplo").addEventListener("click", () => {
  const mes = hoy().slice(0, 7); // "AAAA-MM"
  const ejemplo = [
    ["ingreso", "Sueldo del mes", 950000, "Sueldo", "01"],
    ["ingreso", "Arreglo de una PC", 60000, "Trabajo extra", "09"],
    ["gasto", "Alquiler", 320000, "Alquiler", "02"],
    ["gasto", "Supermercado", 145000, "Comida", "04"],
    ["gasto", "Verdulería", 28000, "Comida", "10"],
    ["gasto", "Carga de SUBE", 30000, "Transporte", "03"],
    ["gasto", "Luz e internet", 62000, "Servicios", "05"],
    ["gasto", "Farmacia", 18500, "Salud", "07"],
    ["gasto", "Curso de JavaScript", 40000, "Educación", "06"],
    ["gasto", "Salida con amigos", 35000, "Ocio", "08"],
  ];
  for (const [tipo, descripcion, monto, categoria, dia] of ejemplo) {
    movimientos.push({ id: String(Date.now() + Math.random()), tipo, descripcion, monto, categoria, fecha: `${mes}-${dia}` });
  }
  guardarMovimientos();
  actualizarPantalla();
});

// Descarga los movimientos filtrados como archivo CSV (se abre con Excel o Google Sheets).
$("#boton-exportar").addEventListener("click", () => {
  const visibles = movimientosFiltrados();
  if (visibles.length === 0) return; // no hay nada para exportar
  const filas = [["Fecha", "Tipo", "Descripción", "Categoría", "Monto"]];
  for (const m of visibles) {
    filas.push([m.fecha, m.tipo, m.descripcion, m.categoria, m.monto]);
  }
  // Cada valor entre comillas y separado por ";" (así Excel en español lo abre bien).
  const csv = filas.map((fila) => fila.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(";")).join("\n");
  const archivo = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = "movimientos.csv";
  enlace.click();
  URL.revokeObjectURL(enlace.href);
});

$("#boton-borrar-todo").addEventListener("click", (evento) => {
  if (movimientos.length === 0) return;
  pedirConfirmacion(evento.currentTarget, "¿Seguro? Tocá de nuevo", () => {
    movimientos = [];
    guardarMovimientos();
    limpiarFormulario();
    actualizarPantalla();
  });
});

// ---------- 12. Arranque ----------

llenarFiltroDeCategorias();
limpiarFormulario();
actualizarPantalla();
