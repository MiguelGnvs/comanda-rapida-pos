const MENU_INICIAL = [
  { id: 1, nombre: "Perro caliente sin queso", precioUsd: 2.0 },
  { id: 2, nombre: "Perro caliente con queso", precioUsd: 2.5 },
  { id: 3, nombre: "Perro caliente Jumbo sin queso", precioUsd: 3.5 },
  { id: 4, nombre: "Perro caliente Jumbo con queso", precioUsd: 4.5 },
  { id: 5, nombre: "Perro caliente Jumbo especial sin queso", precioUsd: 5.0 },
  { id: 6, nombre: "Perro caliente Jumbo especial con queso", precioUsd: 6.0 },
  { id: 7, nombre: "Hamburguesa clásica", precioUsd: 6.5 },
  { id: 8, nombre: "Hamburguesa especial", precioUsd: 7.5 },
  { id: 9, nombre: "Maxiburger", precioUsd: 10.0 },
  { id: 10, nombre: "Nestea", precioUsd: 1.5 },
  { id: 11, nombre: "Refresco 1 litro", precioUsd: 2.0 },
  { id: 999, nombre: "Otro", precioUsd: 0, esManual: true }
];

const OPCIONES_VARIANTE = {
  hamburguesa: ["Carne", "Pollo"],
  maxiburger: ["Mixta", "Doble carne", "Doble pollo"],
  perro_jumbo_esp: ["Polaca", "Alemana", "Chorifrito", "Picante", "Frankfurt"]
};

const EXTRAS_PERRO = [
  "Sin cebolla",
  "Sin repollo",
  "Sin papas",
  "Solo papas",
  "Sin salsa de tomate",
  "Sin mostaza",
  "Sin salsa de la casa",
  "Pocas salsas"
];

const EXTRAS_HAMBURGUESA = [
  "Sin papas",
  "Sin queso",
  "Sin tocineta",
  "Sin huevo",
  "Sin lechuga",
  "Sin tomate",
  "Sin cebolla",
  "Sin salsa de tomate",
  "Sin mostaza",
  "Sin salsa de la casa",
  "En pan de jumbo"
];

function esBebida(id) {
  return id === 10 || id === 11;
}

function esPerroCaliente(id) {
  return id >= 1 && id <= 6;
}

function esHamburguesa(id) {
  return id === 7 || id === 8 || id === 9;
}

function soportaNotaOtros(id) {
  return !esBebida(id);
}

function obtenerClaseCategoria(prod) {
  if (prod.esManual) return "producto-manual";
  if (prod.id === 1 || prod.id === 2) return "cat-perro";
  if (prod.id === 3 || prod.id === 4) return "cat-jumbo";
  if (prod.id === 5 || prod.id === 6) return "cat-jumbo-especial";
  if (prod.id >= 7 && prod.id <= 9) return "cat-hamburguesa";
  if (prod.id === 10 || prod.id === 11) return "cat-bebida";
  return "";
}

function obtenerExtrasDisponibles(id) {
  if (esPerroCaliente(id)) return EXTRAS_PERRO;
  if (esHamburguesa(id)) return EXTRAS_HAMBURGUESA;
  return [];
}

function obtenerTipoVarianteProducto(id) {
  if (id === 7 || id === 8) return "hamburguesa";
  if (id === 9) return "maxiburger";
  if (id === 5 || id === 6) return "perro_jumbo_esp";
  return null;
}

function obtenerOpcionesVariante(id) {
  const tipo = obtenerTipoVarianteProducto(id);
  return tipo ? OPCIONES_VARIANTE[tipo] : [];
}

function variantePorDefecto(id) {
  const opts = obtenerOpcionesVariante(id);
  return opts.length > 0 ? opts[0] : "";
}

const METODOS_PAGO = [
  "Punto de Venta",
  "Pago Móvil",
  "Efectivo en Bs.",
  "Efectivo en Divisas",
  "Cuentas por Cobrar"
];

const CLAVE_CIERRE = "1973";
const CLAVE_ELIMINAR = "1106";

let estado = {
  tasa: Number(localStorage.getItem("pos_tasa")) || 45.0,
  tasaFecha: localStorage.getItem("pos_tasa_fecha") || "",
  tasaModo: localStorage.getItem("pos_tasa_modo") === "manual" ? "manual" : "auto",
  carrito: [],
  servicioModo: "aqui", // "aqui" | "llevar" | "mixto"
  alternadorMixto: "aqui",
  pagos: [],
  ventas: JSON.parse(localStorage.getItem("pos_ventas")) || [],
  correlativo: Number(localStorage.getItem("pos_correlativo")) || 1
};

let ultimaOrdenRegistrada = null;
let imprimiendoBT = false;
let indiceEditando = null;
let borradorEdicion = null;
let destinoEdicionOtro = false;
let cierreDesbloqueado = false;

const elProductos = document.getElementById("lista-productos");
const elCarrito = document.getElementById("lista-carrito");
const elListaPagos = document.getElementById("lista-pagos");
const elTotalPagadoUsd = document.getElementById("total-pagado-usd");
const elEstadoSaldo = document.getElementById("estado-saldo");
const elTotalUsd = document.getElementById("total-usd");
const elTotalBs = document.getElementById("total-bs");
const elInputTasa = document.getElementById("input-tasa");
const elEstadoConexion = document.getElementById("estado-conexion");
const elNumComanda = document.getElementById("numero-comanda");
const elComandaPreview = document.getElementById("vista-comanda");
const elBtnImprimirUltimo = document.getElementById("btn-imprimir-ultimo");

const modalOtro = document.getElementById("modal-otro-producto");
const otroNombre = document.getElementById("otro-nombre");
const otroPrecio = document.getElementById("otro-precio");
const otroDescripcion = document.getElementById("otro-descripcion");

function sincronizarScrollBodyModales() {
  const hayAbierto = Boolean(document.querySelector(".modal:not(.oculto)"));
  document.body.classList.toggle("modal-abierto", hayAbierto);
}

function etiquetaServicio(tipo) {
  if (tipo === "llevar") return "PARA LLEVAR";
  if (tipo === "mixto") return "MIXTO";
  return "COMER AQUI";
}

function resolverTipoServicioItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) return estado.servicioModo || "aqui";
  const tipos = new Set(items.map((i) => (i.servicio === "llevar" ? "llevar" : "aqui")));
  if (tipos.size > 1) return "mixto";
  return tipos.has("llevar") ? "llevar" : "aqui";
}

function actualizarBotonesServicio() {
  const activo = estado.servicioModo || "aqui";
  document.querySelectorAll(".btn-servicio").forEach((btn) => {
    btn.classList.toggle("activo", btn.dataset.servicio === activo);
  });
}

function aplicarModoServicio(nuevoModo) {
  estado.servicioModo = nuevoModo;

  if (nuevoModo === "aqui" || nuevoModo === "llevar") {
    estado.carrito.forEach((item) => {
      item.servicio = nuevoModo;
    });
    estado.alternadorMixto = nuevoModo;
  } else if (nuevoModo === "mixto") {
    const expandido = [];
    estado.carrito.forEach((item) => {
      const cant = Math.max(1, Number(item.cantidad) || 1);
      for (let k = 0; k < cant; k++) {
        expandido.push({
          ...item,
          cantidad: 1,
          servicio: item.servicio || "aqui"
        });
      }
    });
    if (expandido.length >= 2) {
      const todosIguales = expandido.every((x) => x.servicio === expandido[0].servicio);
      if (todosIguales) {
        for (let k = 1; k < expandido.length; k += 2) {
          expandido[k].servicio = "llevar";
        }
      }
    }
    estado.carrito = consolidarCarrito(expandido);
    estado.alternadorMixto = "aqui";
  }

  actualizarBotonesServicio();
  renderCarrito();
}

function consolidarCarrito(lista) {
  const mapa = new Map();
  lista.forEach((it) => {
    const srv = it.servicio === "llevar" ? "llevar" : "aqui";
    const varnt = it.variante || "";
    const extras = Array.isArray(it.extras) ? [...it.extras].sort().join(",") : "";
    const nota = (it.notaOtros || "").trim();
    const desc = (it.descripcion || "").trim();
    const key = `${it.id}|${it.nombre}|${srv}|${varnt}|${extras}|${nota}|${desc}|${Number(it.precioUsd) || 0}`;
    if (mapa.has(key)) {
      mapa.get(key).cantidad += Number(it.cantidad) || 1;
    } else {
      mapa.set(key, {
        ...it,
        cantidad: Number(it.cantidad) || 1,
        servicio: srv,
        variante: varnt,
        extras: Array.isArray(it.extras) ? [...it.extras] : [],
        notaOtros: nota,
        descripcion: desc
      });
    }
  });
  return Array.from(mapa.values());
}

function formatoBs(montoUsd) {
  return (montoUsd * estado.tasa).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function guardarEstado() {
  localStorage.setItem("pos_tasa", String(estado.tasa));
  localStorage.setItem("pos_tasa_fecha", String(estado.tasaFecha || ""));
  localStorage.setItem("pos_tasa_modo", estado.tasaModo === "manual" ? "manual" : "auto");
  localStorage.setItem("pos_ventas", JSON.stringify(estado.ventas));
  localStorage.setItem("pos_correlativo", String(estado.correlativo));
}

function parsearFechaValor(raw) {
  if (!raw) return 0;
  const s = String(raw).trim();
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    return Date.parse(iso) || 0;
  }
  const ts = Date.parse(s);
  return Number.isNaN(ts) ? 0 : ts;
}

function parsearNumeroVe(str) {
  const clean = String(str || "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = parseFloat(clean);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function consultarJsonTasa(url, parser) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5500);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    if (!resp.ok) return null;
    const data = await resp.json();
    return parser(data);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function consultarHtmlBcvDirecto() {
  const proxies = [
    "https://api.allorigins.win/raw?url=" + encodeURIComponent("https://www.bcv.org.ve/"),
    "https://corsproxy.io/?" + encodeURIComponent("https://www.bcv.org.ve/")
  ];

  for (const url of proxies) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    try {
      const resp = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!resp.ok) continue;
      const html = await resp.text();
      const usdMatch = html.match(/id=["']dolar["'][\s\S]*?<strong>\s*([0-9.,]+)\s*<\/strong>/i);
      const val = usdMatch ? parsearNumeroVe(usdMatch[1]) : null;
      if (!val) continue;
      const fechaMatch = html.match(/Fecha\s*Valor[:\s]*<\/span>[\s\S]*?<span[^>]*>\s*([^<]+)/i)
        || html.match(/(\d{1,2}\s+de\s+[a-zA-Z]+\s+de\s+\d{4})/i);
      const fechaTxt = fechaMatch ? fechaMatch[1].trim() : "BCV";
      return {
        fuente: "BCV Oficial",
        valor: val,
        fecha: fechaTxt,
        ts: parsearFechaValor(fechaTxt) || (Date.now() + 86400000)
      };
    } catch {
      // Siguiente proxy
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function obtenerTasaAutomatica() {
  elEstadoConexion.textContent = "Consultando tasa BCV...";

  const resultados = await Promise.all([
    consultarJsonTasa("https://rates.dolarvzla.com/api/v1/bcv.json", (d) => {
      const val = Number(d?.usd ?? d?.dollar ?? d?.rate ?? d?.promedio);
      if (!val || val <= 0) return null;
      const fecha = d?.date || d?.fecha || d?.updated_at || "";
      return { fuente: "DolarVZLA", valor: val, fecha, ts: parsearFechaValor(fecha) };
    }),
    consultarJsonTasa("https://bcv.today/api/v1/rate.json", (d) => {
      const val = Number(d?.USD);
      if (!val || val <= 0) return null;
      const fecha = d?.effective_date || d?.date || d?.updated_at || "";
      return { fuente: "BCV Today", valor: val, fecha, ts: parsearFechaValor(fecha) };
    }),
    consultarJsonTasa("https://ve.dolarapi.com/v1/dolares/oficial", (d) => {
      const val = Number(d?.promedio);
      if (!val || val <= 0) return null;
      const fecha = d?.fechaActualizacion || "";
      return { fuente: "DolarAPI", valor: val, fecha, ts: parsearFechaValor(fecha) };
    }),
    consultarJsonTasa("https://cotizave.com/v2/fx/VE/rates", (d) => {
      const lista = Array.isArray(d?.rates) ? d.rates : [];
      const bcv = lista.find((r) => r?.id === "ve-bcv") || lista[0];
      const val = Number(bcv?.mid);
      if (!val || val <= 0) return null;
      const fecha = bcv?.effective_date || bcv?.updated_at || "";
      return { fuente: "Cotizave", valor: val, fecha, ts: parsearFechaValor(fecha) };
    }),
    consultarHtmlBcvDirecto()
  ]);

  const fuentes = resultados.filter(Boolean);

  if (fuentes.length > 0) {
    fuentes.sort((a, b) => (b.ts - a.ts) || (b.valor - a.valor));
    const mejor = fuentes[0];
    estado.tasa = Number(mejor.valor.toFixed(2));
    estado.tasaFecha = String(mejor.fecha || "").slice(0, 24);
    estado.tasaModo = "auto";
    elInputTasa.value = estado.tasa;
    const fechaTxt = estado.tasaFecha ? ` (${estado.tasaFecha})` : "";
    elEstadoConexion.textContent = `Tasa ${mejor.fuente}${fechaTxt}: Bs. ${estado.tasa.toFixed(2)}`;
    guardarEstado();
    sincronizarPagoUnicoSiAplica();
    renderTodo();
    return;
  }

  elInputTasa.value = estado.tasa;
  const fechaTxt = estado.tasaFecha ? ` (${estado.tasaFecha})` : "";
  elEstadoConexion.textContent = `Sin red / Respaldo${fechaTxt}: Bs. ${estado.tasa.toFixed(2)}`;
}

function calcularTotales() {
  const totalUsd = estado.carrito.reduce(
    (acc, item) => acc + item.precioUsd * item.cantidad,
    0
  );
  const totalBs = totalUsd * estado.tasa;
  return { totalUsd, totalBs };
}

function asegurarPagoInicial() {
  if (!Array.isArray(estado.pagos) || estado.pagos.length === 0) {
    const { totalUsd } = calcularTotales();
    estado.pagos = [{
      id: Date.now(),
      metodo: METODOS_PAGO[0],
      moneda: "USD",
      monto: Number(totalUsd.toFixed(2)),
      editadoManual: false
    }];
  }
}

function pagoAUsdConTasa(pago, tasaRef = estado.tasa) {
  const monto = Number(pago.monto) || 0;
  if (pago.moneda === "BS") {
    return tasaRef > 0 ? monto / tasaRef : 0;
  }
  return monto;
}

function pagoAUsd(pago) {
  return pagoAUsdConTasa(pago, estado.tasa);
}

function calcularBalancePagos() {
  const { totalUsd, totalBs } = calcularTotales();
  const pagadoUsd = estado.pagos.reduce((acc, p) => acc + pagoAUsd(p), 0);
  const diferenciaUsd = totalUsd - pagadoUsd;
  const tieneCuentaPorCobrar = estado.pagos.some((p) => p.metodo === "Cuentas por Cobrar");

  return {
    totalUsd,
    totalBs,
    pagadoUsd,
    restanteUsd: Math.max(0, diferenciaUsd),
    vueltoUsd: Math.max(0, -diferenciaUsd),
    tieneCuentaPorCobrar
  };
}

function sincronizarPagoUnicoSiAplica() {
  asegurarPagoInicial();
  const { totalUsd } = calcularTotales();
  if (estado.pagos.length === 1 && !estado.pagos[0].editadoManual) {
    estado.pagos[0].monto =
      estado.pagos[0].moneda === "BS"
        ? Number((totalUsd * estado.tasa).toFixed(2))
        : Number(totalUsd.toFixed(2));
  }
}

function renderMenu() {
  elProductos.innerHTML = "";
  MENU_INICIAL.forEach((prod) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const catClass = obtenerClaseCategoria(prod);
    btn.className = `producto-card ${catClass}`.trim();
    const opts = obtenerOpcionesVariante(prod.id);
    const hintExtras = obtenerExtrasDisponibles(prod.id).length > 0 ? "Extras/sin salsas" : "";
    const hint = prod.esManual
      ? "Nombre, precio y descripción"
      : [opts.length ? `Elegir: ${opts.join(" / ")}` : "", hintExtras]
          .filter(Boolean)
          .join(" · ");

    btn.innerHTML = `
      <strong>${prod.nombre}</strong>
      ${hint ? `<small class="producto-hint">${hint}</small>` : ""}
      ${
        prod.esManual
          ? `<span class="producto-precio-usd">Manual</span>`
          : `<span class="producto-precio-usd">$${prod.precioUsd.toFixed(2)}</span>
             <span class="producto-precio-bs">Bs. ${formatoBs(prod.precioUsd)}</span>`
      }
    `;
    btn.addEventListener("click", () => {
      if (prod.esManual) {
        abrirModalOtro(false);
      } else {
        agregarAlCarrito(prod);
      }
    });
    elProductos.appendChild(btn);
  });
}

function abrirModalOtro(desdeEdicion = false) {
  destinoEdicionOtro = desdeEdicion;
  otroNombre.value = "";
  otroPrecio.value = "";
  otroDescripcion.value = "";
  modalOtro.classList.remove("oculto");
  sincronizarScrollBodyModales();
  otroNombre.focus();
}

document.getElementById("btn-cancelar-otro").addEventListener("click", () => {
  modalOtro.classList.add("oculto");
  destinoEdicionOtro = false;
  sincronizarScrollBodyModales();
});

document.getElementById("btn-confirmar-otro").addEventListener("click", () => {
  const nombre = otroNombre.value.trim();
  const precio = parseFloat(otroPrecio.value);
  const descripcion = otroDescripcion.value.trim();

  if (!nombre) {
    alert("Escribe el nombre del producto.");
    return;
  }
  if (isNaN(precio) || precio <= 0) {
    alert("Ingresa un precio válido mayor a 0.");
    return;
  }

  const itemManual = {
    id: 999,
    nombre,
    precioUsd: Number(precio.toFixed(2)),
    cantidad: 1,
    variante: "",
    extras: [],
    notaOtros: "",
    descripcion
  };

  if (destinoEdicionOtro && borradorEdicion) {
    const srvDef = resolverTipoServicioItems(borradorEdicion.items) === "llevar" ? "llevar" : "aqui";
    borradorEdicion.items.push({ ...itemManual, servicio: srvDef });
    renderEditorItems();
    renderEditorPagos();
    actualizarResumenEdicion();
  } else {
    const servicioItem = siguienteServicioParaNuevoItem();
    estado.carrito.push({ ...itemManual, servicio: servicioItem });
    sincronizarPagoUnicoSiAplica();
    actualizarBotonesServicio();
    renderCarrito();
    renderPagos();
  }

  modalOtro.classList.add("oculto");
  destinoEdicionOtro = false;
  sincronizarScrollBodyModales();
});

function siguienteServicioParaNuevoItem() {
  if (estado.servicioModo === "llevar") return "llevar";
  if (estado.servicioModo === "mixto") {
    const elegido = estado.alternadorMixto;
    estado.alternadorMixto = elegido === "aqui" ? "llevar" : "aqui";
    return elegido;
  }
  return "aqui";
}

function agregarAlCarrito(prod) {
  const servicioItem = siguienteServicioParaNuevoItem();
  const variante = variantePorDefecto(prod.id);

  if (variante || obtenerExtrasDisponibles(prod.id).length > 0 || soportaNotaOtros(prod.id)) {
    estado.carrito.push({
      ...prod,
      cantidad: 1,
      servicio: servicioItem,
      variante,
      extras: [],
      notaOtros: "",
      descripcion: ""
    });
  } else {
    const existente = estado.carrito.find(
      (item) =>
        item.id === prod.id &&
        (item.servicio || "aqui") === servicioItem &&
        !item.variante &&
        !item.notaOtros &&
        !item.descripcion
    );
    if (existente) {
      existente.cantidad += 1;
    } else {
      estado.carrito.push({
        ...prod,
        cantidad: 1,
        servicio: servicioItem,
        variante: "",
        extras: [],
        notaOtros: "",
        descripcion: ""
      });
    }
  }

  sincronizarPagoUnicoSiAplica();
  actualizarBotonesServicio();
  renderCarrito();
  renderPagos();
}

function cambiarCantidad(idx, delta) {
  const item = estado.carrito[idx];
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    estado.carrito.splice(idx, 1);
  }
  sincronizarPagoUnicoSiAplica();
  actualizarBotonesServicio();
  renderCarrito();
  renderPagos();
}

function alternarServicioItem(idx) {
  const item = estado.carrito[idx];
  if (!item) return;
  item.servicio = item.servicio === "llevar" ? "aqui" : "llevar";
  estado.servicioModo = resolverTipoServicioItems(estado.carrito);
  actualizarBotonesServicio();
  renderCarrito();
}

function cambiarVarianteItem(idx, nuevaVariante) {
  const item = estado.carrito[idx];
  if (!item) return;
  item.variante = nuevaVariante;
}

function alternarExtraItem(idx, extra) {
  const item = estado.carrito[idx];
  if (!item) return;
  if (!Array.isArray(item.extras)) item.extras = [];
  const pos = item.extras.indexOf(extra);
  if (pos >= 0) {
    item.extras.splice(pos, 1);
  } else {
    item.extras.push(extra);
  }
  renderCarrito();
}

function editarNotaOtrosCarrito(idx) {
  const item = estado.carrito[idx];
  if (!item || !soportaNotaOtros(item.id)) return;
  const actual = item.notaOtros || "";
  const nueva = prompt(
    `Nota específica ("Otros") para ${item.nombre}:\n(Déjalo vacío para quitar la nota)`,
    actual
  );
  if (nueva === null) return;
  item.notaOtros = nueva.trim();
  renderCarrito();
}

function renderExtrasChips(opciones, listaExtras = [], onClickExpr, opts = {}) {
  const { incluirOtros = false, notaOtros = "", onOtrosClickExpr = "" } = opts;
  const tieneNota = Boolean((notaOtros || "").trim());
  const botonesExtras = opciones
    .map((ext) => {
      const activa = listaExtras.includes(ext);
      return `<button type="button" class="chip-extra ${activa ? "activo" : ""}" onclick="${onClickExpr(ext)}">${ext}</button>`;
    })
    .join("");

  const botonOtros = incluirOtros
    ? `<button type="button" class="chip-extra ${tieneNota ? "activo" : ""}" onclick="${onOtrosClickExpr}">${tieneNota ? `Otros: ${notaOtros}` : "Otros"}</button>`
    : "";

  return `
    <div class="extras-grid">
      ${botonesExtras}
      ${botonOtros}
    </div>
  `;
}

function renderCarrito() {
  elCarrito.innerHTML = "";
  if (estado.carrito.length === 0) {
    elCarrito.innerHTML = "<li>Selecciona productos del menú...</li>";
  } else {
    estado.carrito.forEach((item, idx) => {
      const srv = item.servicio === "llevar" ? "llevar" : "aqui";
      const opts = obtenerOpcionesVariante(item.id);
      const extrasDisp = obtenerExtrasDisponibles(item.id);
      const conOtros = soportaNotaOtros(item.id);
      const li = document.createElement("li");
      li.className = "carrito-item";

      let selectHtml = "";
      if (opts.length > 0) {
        const opcionesHtml = opts
          .map((o) => `<option value="${o}" ${item.variante === o ? "selected" : ""}>${o}</option>`)
          .join("");
        selectHtml = `<select class="select-variante" onchange="cambiarVarianteItem(${idx}, this.value)">${opcionesHtml}</select>`;
      }

      const extrasHtml =
        extrasDisp.length > 0 || conOtros
          ? renderExtrasChips(
              extrasDisp,
              item.extras || [],
              (ext) => `alternarExtraItem(${idx}, '${ext.replace(/'/g, "\\'")}')`,
              {
                incluirOtros: conOtros,
                notaOtros: item.notaOtros || "",
                onOtrosClickExpr: `editarNotaOtrosCarrito(${idx})`
              }
            )
          : "";

      const descHtml = item.descripcion
        ? `<small class="producto-desc">Desc: ${item.descripcion}</small>`
        : "";

      li.innerHTML = `
        <div class="carrito-item-info">
          <span>${item.cantidad}x ${item.nombre} ($${(item.precioUsd * item.cantidad).toFixed(2)})</span>
          ${descHtml}
          <div class="carrito-item-tags">
            <button type="button" class="chip-servicio ${srv}" onclick="alternarServicioItem(${idx})">
              ${srv === "llevar" ? "Para llevar" : "Comer aquí"}
            </button>
            ${selectHtml}
          </div>
          ${extrasHtml}
        </div>
        <div>
          <button type="button" class="btn-secundario" onclick="cambiarCantidad(${idx}, -1)">-</button>
          <button type="button" class="btn-secundario" onclick="cambiarCantidad(${idx}, 1)">+</button>
        </div>
      `;
      elCarrito.appendChild(li);
    });
  }

  const { totalUsd, totalBs } = calcularTotales();
  elTotalUsd.textContent = `$${totalUsd.toFixed(2)}`;
  elTotalBs.textContent = `Bs. ${totalBs.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
  elNumComanda.textContent = `#${estado.correlativo}`;
  actualizarBotonesServicio();
}

function construirFilaPagoUI(pago, tasaRef, onChangeCallback, onRemoveCallback, puedeQuitar) {
  const fila = document.createElement("div");
  fila.className = "pago-fila";

  const selectMetodo = document.createElement("select");
  METODOS_PAGO.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    if (m === pago.metodo) opt.selected = true;
    selectMetodo.appendChild(opt);
  });
  selectMetodo.addEventListener("change", (e) => {
    pago.metodo = e.target.value;
    onChangeCallback("metodo");
  });

  const selectMoneda = document.createElement("select");
  ["USD", "BS"].forEach((mon) => {
    const opt = document.createElement("option");
    opt.value = mon;
    opt.textContent = mon === "USD" ? "$" : "Bs.";
    if (mon === pago.moneda) opt.selected = true;
    selectMoneda.appendChild(opt);
  });
  selectMoneda.addEventListener("change", (e) => {
    const nuevaMoneda = e.target.value;
    const montoActual = Number(pago.monto) || 0;
    if (pago.moneda === "USD" && nuevaMoneda === "BS") {
      pago.monto = Number((montoActual * tasaRef).toFixed(2));
    } else if (pago.moneda === "BS" && nuevaMoneda === "USD") {
      pago.monto = tasaRef > 0 ? Number((montoActual / tasaRef).toFixed(2)) : 0;
    }
    pago.moneda = nuevaMoneda;
    onChangeCallback("moneda");
  });

  const inputMonto = document.createElement("input");
  inputMonto.type = "number";
  inputMonto.inputMode = "decimal";
  inputMonto.step = "0.01";
  inputMonto.min = "0";
  inputMonto.value = pago.monto;
  inputMonto.placeholder = "Monto";
  inputMonto.addEventListener("input", (e) => {
    pago.monto = parseFloat(e.target.value) || 0;
    pago.editadoManual = true;
    onChangeCallback("monto");
  });

  const btnQuitar = document.createElement("button");
  btnQuitar.type = "button";
  btnQuitar.className = "btn-quitar-pago";
  btnQuitar.textContent = "✕";
  btnQuitar.title = "Quitar forma de pago";
  btnQuitar.disabled = !puedeQuitar;
  btnQuitar.addEventListener("click", onRemoveCallback);

  fila.append(selectMetodo, selectMoneda, inputMonto, btnQuitar);
  return fila;
}

function renderPagos() {
  asegurarPagoInicial();
  elListaPagos.innerHTML = "";

  estado.pagos.forEach((pago, idx) => {
    const fila = construirFilaPagoUI(
      pago,
      estado.tasa,
      (tipo) => {
        if (tipo === "moneda") renderPagos();
        else actualizarResumenPagos();
      },
      () => {
        estado.pagos.splice(idx, 1);
        sincronizarPagoUnicoSiAplica();
        renderPagos();
      },
      estado.pagos.length > 1
    );
    elListaPagos.appendChild(fila);
  });

  actualizarResumenPagos();
}

function actualizarResumenPagos() {
  const { pagadoUsd, restanteUsd, vueltoUsd, totalUsd, tieneCuentaPorCobrar } = calcularBalancePagos();
  elTotalPagadoUsd.textContent = `$${pagadoUsd.toFixed(2)}`;

  elEstadoSaldo.className = "";
  if (totalUsd === 0) {
    elEstadoSaldo.textContent = "Resta: $0.00";
  } else if (vueltoUsd > 0.01) {
    elEstadoSaldo.className = "saldo-vuelto";
    elEstadoSaldo.textContent = `Vuelto: $${vueltoUsd.toFixed(2)} (Bs. ${formatoBs(vueltoUsd)})`;
  } else if (restanteUsd > 0.01) {
    elEstadoSaldo.className = tieneCuentaPorCobrar ? "saldo-ok" : "saldo-falta";
    elEstadoSaldo.textContent = tieneCuentaPorCobrar
      ? `Por cobrar: $${restanteUsd.toFixed(2)}`
      : `Falta: $${restanteUsd.toFixed(2)} (Bs. ${formatoBs(restanteUsd)})`;
  } else {
    elEstadoSaldo.className = "saldo-ok";
    elEstadoSaldo.textContent = "Completo ✓";
  }
}

document.getElementById("btn-agregar-pago").addEventListener("click", () => {
  const { restanteUsd } = calcularBalancePagos();
  estado.pagos.push({
    id: Date.now() + Math.random(),
    metodo: "Efectivo en Bs.",
    moneda: "BS",
    monto: Number((restanteUsd * estado.tasa).toFixed(2)),
    editadoManual: true
  });
  renderPagos();
});

function formatoItemLinea(item) {
  const varTxt = item.variante ? ` (${item.variante})` : "";
  const extrasArr = Array.isArray(item.extras) ? item.extras : [];
  const extrasTxt = extrasArr.length > 0 ? ` — ${extrasArr.join(", ")}` : "";
  const notaTxt = item.notaOtros ? ` [Otros: ${item.notaOtros}]` : "";
  const descTxt = item.descripcion ? ` [${item.descripcion}]` : "";
  return `${item.cantidad}x ${item.nombre}${varTxt}${extrasTxt}${notaTxt}${descTxt}`;
}

function construirTextoComandaTablet(orden) {
  const tipo = orden.tipoServicio || resolverTipoServicioItems(orden.items);
  const lineasPago = (orden.pagos || [])
    .map((p) => `- ${p.metodo}: $${Number(p.usd || 0).toFixed(2)} (Bs. ${Number(p.bs || 0).toFixed(2)})`)
    .join("\n");

  const itemsAqui = (orden.items || []).filter((i) => (i.servicio || "aqui") === "aqui");
  const itemsLlevar = (orden.items || []).filter((i) => i.servicio === "llevar");

  let bloqueItems = "";
  if (tipo === "mixto") {
    if (itemsAqui.length > 0) {
      bloqueItems += `[COMER AQUI]\n${itemsAqui.map(formatoItemLinea).join("\n")}\n`;
    }
    if (itemsLlevar.length > 0) {
      bloqueItems += `[PARA LLEVAR]\n${itemsLlevar.map(formatoItemLinea).join("\n")}\n`;
    }
    bloqueItems = bloqueItems.trimEnd();
  } else {
    bloqueItems = (orden.items || []).map(formatoItemLinea).join("\n");
  }

  return (
`*** COMANDA #${orden.numero} ***
Servicio: ${etiquetaServicio(tipo)}
Hora: ${orden.hora}
Cliente/Nota: ${orden.cliente}
-------------------------------
${bloqueItems}
-------------------------------
Total: $${Number(orden.totalUsd || 0).toFixed(2)} | Bs. ${Number(orden.totalBs || 0).toFixed(2)}
Pagos:
${lineasPago}
${orden.vueltoUsd > 0 ? `Vuelto: $${Number(orden.vueltoUsd).toFixed(2)}\n` : ""}Tasa: ${Number(orden.tasa || estado.tasa).toFixed(2)}`
  );
}

function registrarPedido() {
  if (estado.carrito.length === 0) {
    alert("Agrega al menos un producto al pedido.");
    return;
  }

  const { totalUsd, totalBs, restanteUsd, vueltoUsd, tieneCuentaPorCobrar } = calcularBalancePagos();
  const pagosValidos = estado.pagos
    .map((p) => {
      const usd = Number(pagoAUsd(p).toFixed(2));
      const bs = Number((usd * estado.tasa).toFixed(2));
      return { metodo: p.metodo, moneda: p.moneda, montoOriginal: Number(p.monto) || 0, usd, bs };
    })
    .filter((p) => p.usd > 0);

  if (pagosValidos.length === 0) {
    alert("Ingresa al menos un monto de pago.");
    return;
  }

  if (restanteUsd > 0.02 && !tieneCuentaPorCobrar) {
    alert(`Falta por cubrir $${restanteUsd.toFixed(2)}. Agrega otro pago o usa Cuentas por Cobrar.`);
    return;
  }

  const cliente = document.getElementById("cliente-nombre").value.trim() || "Sin especificar";
  const ahora = new Date();
  const itemsClonados = estado.carrito.map((i) => ({
    ...i,
    servicio: i.servicio || "aqui",
    variante: i.variante || variantePorDefecto(i.id),
    extras: Array.isArray(i.extras) ? [...i.extras] : [],
    notaOtros: (i.notaOtros || "").trim(),
    descripcion: (i.descripcion || "").trim()
  }));

  const orden = {
    numero: estado.correlativo,
    hora: ahora.toLocaleTimeString("es-VE"),
    cliente,
    tipoServicio: resolverTipoServicioItems(itemsClonados),
    pagos: pagosValidos,
    metodoPago: pagosValidos.map((p) => p.metodo).join(" + "),
    vueltoUsd: Number(vueltoUsd.toFixed(2)),
    tasa: estado.tasa,
    totalUsd: Number(totalUsd.toFixed(2)),
    totalBs: Number(totalBs.toFixed(2)),
    despachado: false,
    items: itemsClonados
  };

  estado.ventas.push(orden);
  estado.correlativo += 1;
  estado.carrito = [];
  estado.servicioModo = "aqui";
  estado.alternadorMixto = "aqui";
  estado.pagos = [];
  document.getElementById("cliente-nombre").value = "";
  guardarEstado();

  ultimaOrdenRegistrada = orden;
  elBtnImprimirUltimo.disabled = false;
  elComandaPreview.textContent = construirTextoComandaTablet(orden);

  renderTodo();
}

function renderTodo() {
  renderMenu();
  renderCarrito();
  renderPagos();
}

document.querySelectorAll(".btn-servicio").forEach((btn) => {
  btn.addEventListener("click", () => aplicarModoServicio(btn.dataset.servicio));
});

elInputTasa.inputMode = "decimal";
elInputTasa.value = estado.tasa;
elInputTasa.addEventListener("change", () => {
  const nuevaTasa = parseFloat(elInputTasa.value);
  if (!isNaN(nuevaTasa) && nuevaTasa > 0) {
    estado.tasa = nuevaTasa;
    estado.tasaFecha = "";
    estado.tasaModo = "manual";
    elEstadoConexion.textContent = `Tasa manual (fija): Bs. ${estado.tasa.toFixed(2)}`;
    guardarEstado();
    sincronizarPagoUnicoSiAplica();
    renderTodo();
  }
});
document.getElementById("btn-actualizar-tasa").addEventListener("click", obtenerTasaAutomatica);

document.getElementById("btn-limpiar-carrito").addEventListener("click", () => {
  estado.carrito = [];
  estado.servicioModo = "aqui";
  estado.alternadorMixto = "aqui";
  estado.pagos = [];
  renderTodo();
});
document.getElementById("btn-registrar-pedido").addEventListener("click", registrarPedido);

// =========================================================
// VENTANA / MODAL: PEDIDOS DEL DIA + EDICION + ELIMINAR
// =========================================================
const modalPedidos = document.getElementById("modal-pedidos");
const listaPedidosDia = document.getElementById("lista-pedidos-dia");

const modalEditar = document.getElementById("modal-editar-pedido");
const editarCuerpoScroll = modalEditar.querySelector(".modal-cuerpo-scroll");
const editarTituloNumero = document.getElementById("editar-titulo-numero");
const editarCliente = document.getElementById("editar-cliente");
const editarSelectProducto = document.getElementById("editar-agregar-producto");
const editarListaItems = document.getElementById("editar-lista-items");
const editarListaPagos = document.getElementById("editar-lista-pagos");
const editarResumen = document.getElementById("editar-resumen");

function poblarSelectProductosEdicion() {
  editarSelectProducto.innerHTML = "";
  MENU_INICIAL.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = String(p.id);
    opt.textContent = p.esManual ? "Otro (manual)" : `${p.nombre} ($${p.precioUsd.toFixed(2)})`;
    editarSelectProducto.appendChild(opt);
  });
}

function abrirEditorPedido(idx) {
  const orden = estado.ventas[idx];
  if (!orden) return;
  indiceEditando = idx;
  const tasaRef = Number(orden.tasa) > 0 ? Number(orden.tasa) : estado.tasa;
  const pagosBase = Array.isArray(orden.pagos) && orden.pagos.length > 0
    ? orden.pagos.map((p, k) => ({
        id: Date.now() + k,
        metodo: p.metodo || METODOS_PAGO[0],
        moneda: p.moneda === "BS" ? "BS" : "USD",
        monto: p.moneda === "BS"
          ? Number((p.montoOriginal ?? p.bs ?? 0).toFixed(2))
          : Number((p.usd ?? p.montoOriginal ?? 0).toFixed(2)),
        editadoManual: true
      }))
    : [{
        id: Date.now(),
        metodo: orden.metodoPago || METODOS_PAGO[0],
        moneda: "USD",
        monto: Number((orden.totalUsd || 0).toFixed(2)),
        editadoManual: true
      }];

  borradorEdicion = {
    tasa: tasaRef,
    cliente: orden.cliente || "Sin especificar",
    items: (orden.items || []).map((i) => ({
      ...i,
      servicio: i.servicio || "aqui",
      variante: i.variante || variantePorDefecto(i.id),
      extras: Array.isArray(i.extras) ? [...i.extras] : [],
      notaOtros: i.notaOtros || "",
      descripcion: i.descripcion || ""
    })),
    pagos: pagosBase
  };

  editarTituloNumero.textContent = `#${orden.numero}`;
  editarCliente.value = borradorEdicion.cliente;
  poblarSelectProductosEdicion();
  renderEditorItems();
  renderEditorPagos();
  actualizarResumenEdicion();
  modalEditar.classList.remove("oculto");
  if (editarCuerpoScroll) editarCuerpoScroll.scrollTop = 0;
  sincronizarScrollBodyModales();
}

function renderEditorPagos() {
  if (!borradorEdicion) return;
  editarListaPagos.innerHTML = "";
  const tasaRef = Number(borradorEdicion.tasa) > 0 ? Number(borradorEdicion.tasa) : estado.tasa;

  if (!Array.isArray(borradorEdicion.pagos) || borradorEdicion.pagos.length === 0) {
    borradorEdicion.pagos = [{
      id: Date.now(),
      metodo: METODOS_PAGO[0],
      moneda: "USD",
      monto: 0,
      editadoManual: true
    }];
  }

  borradorEdicion.pagos.forEach((pago, idx) => {
    const fila = construirFilaPagoUI(
      pago,
      tasaRef,
      (tipo) => {
        if (tipo === "moneda") renderEditorPagos();
        else actualizarResumenEdicion();
      },
      () => {
        borradorEdicion.pagos.splice(idx, 1);
        renderEditorPagos();
        actualizarResumenEdicion();
      },
      borradorEdicion.pagos.length > 1
    );
    editarListaPagos.appendChild(fila);
  });
}

document.getElementById("btn-editar-agregar-pago").addEventListener("click", () => {
  if (!borradorEdicion) return;
  const tasaRef = Number(borradorEdicion.tasa) > 0 ? Number(borradorEdicion.tasa) : estado.tasa;
  const nuevoTotalUsd = borradorEdicion.items.reduce(
    (acc, it) => acc + (Number(it.precioUsd) || 0) * (Number(it.cantidad) || 0),
    0
  );
  const pagadoUsd = (borradorEdicion.pagos || []).reduce(
    (acc, p) => acc + pagoAUsdConTasa(p, tasaRef),
    0
  );
  const restanteUsd = Math.max(0, nuevoTotalUsd - pagadoUsd);

  borradorEdicion.pagos.push({
    id: Date.now() + Math.random(),
    metodo: "Pago Móvil",
    moneda: "BS",
    monto: Number((restanteUsd * tasaRef).toFixed(2)),
    editadoManual: true
  });
  renderEditorPagos();
  actualizarResumenEdicion();
});

function actualizarResumenEdicion() {
  if (!borradorEdicion || indiceEditando === null) return;
  const ordenOriginal = estado.ventas[indiceEditando];
  const tasa = Number(borradorEdicion.tasa) > 0 ? Number(borradorEdicion.tasa) : estado.tasa;
  const nuevoTotalUsd = borradorEdicion.items.reduce(
    (acc, it) => acc + (Number(it.precioUsd) || 0) * (Number(it.cantidad) || 0),
    0
  );
  const nuevoTotalBs = nuevoTotalUsd * tasa;
  const pagadoNuevoUsd = (borradorEdicion.pagos || []).reduce(
    (acc, p) => acc + pagoAUsdConTasa(p, tasa),
    0
  );
  const diferenciaUsd = nuevoTotalUsd - pagadoNuevoUsd;
  const vueltoNuevoUsd = Math.max(0, -diferenciaUsd);
  const tieneCxC = (borradorEdicion.pagos || []).some((p) => p.metodo === "Cuentas por Cobrar");
  const tipoNuevo = resolverTipoServicioItems(borradorEdicion.items);
  const deltaVentaUsd = nuevoTotalUsd - (Number(ordenOriginal?.totalUsd) || 0);

  editarResumen.innerHTML = `
    <div>Servicio: <strong>${etiquetaServicio(tipoNuevo)}</strong></div>
    <div>Nuevo Total: <strong>$${nuevoTotalUsd.toFixed(2)}</strong> (Bs. ${nuevoTotalBs.toFixed(2)}) ${
      Math.abs(deltaVentaUsd) > 0.005
        ? `<small>(${deltaVentaUsd > 0 ? "+" : ""}$${deltaVentaUsd.toFixed(2)} vs anterior)</small>`
        : ""
    }</div>
    <div>Pagado en comanda: <strong>$${pagadoNuevoUsd.toFixed(2)}</strong></div>
    ${
      vueltoNuevoUsd > 0.02
        ? `<div class="saldo-vuelto">Vuelto: $${vueltoNuevoUsd.toFixed(2)}</div>`
        : diferenciaUsd > 0.02
          ? `<div class="${tieneCxC ? "saldo-ok" : "saldo-falta"}">${tieneCxC ? "Por cobrar" : "Falta por cubrir"}: $${diferenciaUsd.toFixed(2)}</div>`
          : `<div class="saldo-ok">Pago completo ✓</div>`
    }
  `;
}

function eliminarPedido(idx) {
  const orden = estado.ventas[idx];
  if (!orden) return;

  const clave = prompt(`Ingresa la clave para eliminar la comanda #${orden.numero}:`);
  if (clave === null) return;
  if (clave.trim() !== CLAVE_ELIMINAR) {
    alert("Clave incorrecta. No se eliminó la comanda.");
    return;
  }

  estado.ventas.splice(idx, 1);
  guardarEstado();

  if (ultimaOrdenRegistrada && ultimaOrdenRegistrada.numero === orden.numero) {
    ultimaOrdenRegistrada = null;
    elBtnImprimirUltimo.disabled = true;
    elComandaPreview.textContent = "";
  }

  pintarPedidosDelDia();
  if (cierreDesbloqueado && !reporteCierre.classList.contains("oculto")) {
    pintarResumenCierre();
  }
  alert(`Comanda #${orden.numero} eliminada. El monto fue descontado del total del día.`);
}

function alternarDespachoPedido(idx) {
  const orden = estado.ventas[idx];
  if (!orden) return;

  if (!orden.despachado) {
    const confirma = confirm(
      `Comanda #${orden.numero}: ¿El pedido está despachado completo?\n\nAceptar = Sí  |  Cancelar = No`
    );
    if (confirma) {
      orden.despachado = true;
      guardarEstado();
      pintarPedidosDelDia();
    }
  } else {
    const sigueDespachado = confirm(
      `Comanda #${orden.numero} está marcada como DESPACHADA.\n\n¿Sigue despachada completa?\n• Aceptar (Sí): se queda como despachada.\n• Cancelar (No): vuelve a estado normal.`
    );
    if (!sigueDespachado) {
      orden.despachado = false;
      guardarEstado();
      pintarPedidosDelDia();
    }
  }
}

function renderEditorItems() {
  if (!borradorEdicion) return;
  editarListaItems.innerHTML = "";

  if (borradorEdicion.items.length === 0) {
    editarListaItems.innerHTML = "<p>Sin ítems en la comanda.</p>";
  } else {
    borradorEdicion.items.forEach((item, i) => {
      const srv = item.servicio === "llevar" ? "llevar" : "aqui";
      const opts = obtenerOpcionesVariante(item.id);
      const extrasDisp = obtenerExtrasDisponibles(item.id);
      const conOtros = soportaNotaOtros(item.id);
      const fila = document.createElement("div");
      fila.className = "editar-item-fila";

      let selectHtml = "";
      if (opts.length > 0) {
        const opcionesHtml = opts
          .map((o) => `<option value="${o}" ${item.variante === o ? "selected" : ""}>${o}</option>`)
          .join("");
        selectHtml = `<select class="select-variante" data-act="var" data-i="${i}">${opcionesHtml}</select>`;
      }

      const extrasHtml =
        extrasDisp.length > 0 || conOtros
          ? `
            <div class="extras-grid">
              ${extrasDisp
                .map((ext) => {
                  const activa = (item.extras || []).includes(ext);
                  return `<button type="button" class="chip-extra ${activa ? "activo" : ""}" data-act="ext" data-i="${i}" data-ext="${ext}">${ext}</button>`;
                })
                .join("")}
              ${
                conOtros
                  ? `<button type="button" class="chip-extra ${item.notaOtros ? "activo" : ""}" data-act="otros" data-i="${i}">${item.notaOtros ? `Otros: ${item.notaOtros}` : "Otros"}</button>`
                  : ""
              }
            </div>
          `
          : "";

      const descHtml = item.descripcion
        ? `<small class="producto-desc">Desc: ${item.descripcion}</small>`
        : "";

      fila.innerHTML = `
        <div class="carrito-item-info">
          <strong>${item.nombre}</strong> <small>($${Number(item.precioUsd || 0).toFixed(2)})</small>
          ${descHtml}
          ${selectHtml}
          ${extrasHtml}
        </div>
        <div class="editar-item-controles">
          <button type="button" class="chip-servicio ${srv}" data-act="srv" data-i="${i}">
            ${srv === "llevar" ? "Llevar" : "Aquí"}
          </button>
          <button type="button" class="btn-secundario btn-sm" data-act="menos" data-i="${i}">-</button>
          <span><strong>${item.cantidad}</strong></span>
          <button type="button" class="btn-secundario btn-sm" data-act="mas" data-i="${i}">+</button>
        </div>
      `;
      editarListaItems.appendChild(fila);
    });

    editarListaItems.querySelectorAll("button").forEach((btn) => {
      const i = Number(btn.dataset.i);
      const act = btn.dataset.act;
      btn.addEventListener("click", () => {
        const it = borradorEdicion.items[i];
        if (!it) return;
        if (act === "srv") {
          it.servicio = it.servicio === "llevar" ? "aqui" : "llevar";
        } else if (act === "mas") {
          it.cantidad += 1;
        } else if (act === "menos") {
          it.cantidad -= 1;
          if (it.cantidad <= 0) borradorEdicion.items.splice(i, 1);
        } else if (act === "ext") {
          const ext = btn.dataset.ext;
          if (!Array.isArray(it.extras)) it.extras = [];
          const pos = it.extras.indexOf(ext);
          if (pos >= 0) it.extras.splice(pos, 1);
          else it.extras.push(ext);
        } else if (act === "otros") {
          const nueva = prompt(
            `Nota específica ("Otros") para ${it.nombre}:\n(Déjalo vacío para quitar la nota)`,
            it.notaOtros || ""
          );
          if (nueva !== null) {
            it.notaOtros = nueva.trim();
          }
        }
        renderEditorItems();
        actualizarResumenEdicion();
      });
    });

    editarListaItems.querySelectorAll("select[data-act='var']").forEach((sel) => {
      const i = Number(sel.dataset.i);
      sel.addEventListener("change", (e) => {
        if (borradorEdicion.items[i]) {
          borradorEdicion.items[i].variante = e.target.value;
        }
      });
    });
  }
}

document.getElementById("btn-editar-agregar-item").addEventListener("click", () => {
  if (!borradorEdicion) return;
  const idProd = Number(editarSelectProducto.value);
  const prod = MENU_INICIAL.find((p) => p.id === idProd);
  if (!prod) return;

  if (prod.esManual) {
    abrirModalOtro(true);
    return;
  }

  const srvDef = resolverTipoServicioItems(borradorEdicion.items) === "llevar" ? "llevar" : "aqui";
  const variante = variantePorDefecto(prod.id);

  if (variante || obtenerExtrasDisponibles(prod.id).length > 0 || soportaNotaOtros(prod.id)) {
    borradorEdicion.items.push({
      ...prod,
      cantidad: 1,
      servicio: srvDef,
      variante,
      extras: [],
      notaOtros: "",
      descripcion: ""
    });
  } else {
    const existente = borradorEdicion.items.find(
      (it) =>
        it.id === prod.id &&
        (it.servicio || "aqui") === srvDef &&
        !it.variante &&
        !it.notaOtros &&
        !it.descripcion
    );
    if (existente) {
      existente.cantidad += 1;
    } else {
      borradorEdicion.items.push({
        ...prod,
        cantidad: 1,
        servicio: srvDef,
        variante: "",
        extras: [],
        notaOtros: "",
        descripcion: ""
      });
    }
  }
  renderEditorItems();
  actualizarResumenEdicion();
});

document.getElementById("btn-guardar-edicion").addEventListener("click", () => {
  if (indiceEditando === null || !borradorEdicion) return;
  if (borradorEdicion.items.length === 0) {
    alert("La comanda debe tener al menos un producto.");
    return;
  }

  const orden = estado.ventas[indiceEditando];
  const tasa = Number(orden.tasa) > 0 ? Number(orden.tasa) : estado.tasa;
  const nuevoTotalUsd = Number(
    borradorEdicion.items
      .reduce((acc, it) => acc + (Number(it.precioUsd) || 0) * (Number(it.cantidad) || 0), 0)
      .toFixed(2)
  );
  const nuevoTotalBs = Number((nuevoTotalUsd * tasa).toFixed(2));

  const pagosValidos = (borradorEdicion.pagos || [])
    .map((p) => {
      const usd = Number(pagoAUsdConTasa(p, tasa).toFixed(2));
      const bs = Number((usd * tasa).toFixed(2));
      return {
        metodo: p.metodo,
        moneda: p.moneda,
        montoOriginal: Number(p.monto) || 0,
        usd,
        bs
      };
    })
    .filter((p) => p.usd > 0);

  if (pagosValidos.length === 0) {
    alert("Ingresa al menos un monto de pago válido mayor a 0.");
    return;
  }

  const pagadoUsd = pagosValidos.reduce((acc, p) => acc + p.usd, 0);
  const diferenciaUsd = nuevoTotalUsd - pagadoUsd;
  const tieneCxC = pagosValidos.some((p) => p.metodo === "Cuentas por Cobrar");

  if (diferenciaUsd > 0.02 && !tieneCxC) {
    alert(`Falta por cubrir $${diferenciaUsd.toFixed(2)}. Agrega o ajusta una forma de pago o usa Cuentas por Cobrar.`);
    return;
  }

  orden.cliente = editarCliente.value.trim() || "Sin especificar";
  orden.items = borradorEdicion.items.map((it) => ({ ...it }));
  orden.tipoServicio = resolverTipoServicioItems(orden.items);
  orden.totalUsd = nuevoTotalUsd;
  orden.totalBs = nuevoTotalBs;
  orden.pagos = pagosValidos;
  orden.metodoPago = pagosValidos.map((p) => p.metodo).join(" + ");
  orden.vueltoUsd = Number(Math.max(0, -diferenciaUsd).toFixed(2));

  guardarEstado();
  if (ultimaOrdenRegistrada && ultimaOrdenRegistrada.numero === orden.numero) {
    ultimaOrdenRegistrada = orden;
    elComandaPreview.textContent = construirTextoComandaTablet(orden);
  }

  modalEditar.classList.add("oculto");
  indiceEditando = null;
  borradorEdicion = null;
  sincronizarScrollBodyModales();
  pintarPedidosDelDia();
  if (cierreDesbloqueado && !reporteCierre.classList.contains("oculto")) {
    pintarResumenCierre();
  }
});

document.getElementById("btn-cancelar-edicion").addEventListener("click", () => {
  modalEditar.classList.add("oculto");
  indiceEditando = null;
  borradorEdicion = null;
  sincronizarScrollBodyModales();
});

function pintarPedidosDelDia() {
  if (!Array.isArray(estado.ventas) || estado.ventas.length === 0) {
    listaPedidosDia.innerHTML = "<p>No hay pedidos registrados hoy.</p>";
    return;
  }

  listaPedidosDia.innerHTML = "";
  estado.ventas.forEach((orden, idx) => {
    const despachado = Boolean(orden.despachado);
    const card = document.createElement("div");
    card.className = `pedido-dia-card${despachado ? " despachado" : ""}`;

    const tipoSrv = orden.tipoServicio || resolverTipoServicioItems(orden.items);
    const itemsLineasHtml = (orden.items || [])
      .map((i) => {
        const srvBadge = i.servicio === "llevar" ? "Llevar" : "Aquí";
        return `<div class="pedido-dia-linea">• ${formatoItemLinea(i)} <strong>[${srvBadge}]</strong></div>`;
      })
      .join("");

    const pagosTexto = (orden.pagos || [])
      .map((p) => `${p.metodo}: $${Number(p.usd || 0).toFixed(2)}`)
      .join(" | ");

    card.innerHTML = `
      <button
        type="button"
        class="btn-tilde-despacho"
        data-act="despachar"
        title="${despachado ? "Despachado (tocar para cambiar)" : "Marcar como despachado"}"
        aria-label="Marcar despacho comanda #${orden.numero}"
      >✓</button>
      <div class="pedido-dia-header">
        <strong>#${orden.numero}</strong> — <span class="chip-servicio ${tipoSrv}">${etiquetaServicio(tipoSrv)}</span> — ${orden.hora || ""} — <span>${orden.cliente || "Sin especificar"}</span>
      </div>
      <div class="pedido-dia-items">${itemsLineasHtml}</div>
      <div class="pedido-dia-meta">
        Total: <strong>$${Number(orden.totalUsd || 0).toFixed(2)}</strong> (Bs. ${Number(orden.totalBs || 0).toFixed(2)})
        ${pagosTexto ? `<br><small>Pagos: ${pagosTexto}</small>` : ""}
      </div>
      <div class="pedido-dia-acciones">
        <button type="button" class="btn-secundario btn-sm" data-act="editar">Editar</button>
        <button type="button" class="btn-secundario btn-sm" data-act="imprimir">Imprimir comanda</button>
        <button type="button" class="btn-peligro btn-sm" data-act="eliminar">Eliminar</button>
      </div>
      ${despachado ? `<span class="badge-despachado">DESPACHADO</span>` : ""}
    `;

    card.querySelector('[data-act="despachar"]').addEventListener("click", () => {
      alternarDespachoPedido(idx);
    });
    card.querySelector('[data-act="editar"]').addEventListener("click", () => {
      abrirEditorPedido(idx);
    });
    card.querySelector('[data-act="imprimir"]').addEventListener("click", () => {
      printKitchenOrderBT(orden);
    });
    card.querySelector('[data-act="eliminar"]').addEventListener("click", () => {
      eliminarPedido(idx);
    });

    listaPedidosDia.appendChild(card);
  });
}

document.getElementById("btn-abrir-pedidos").addEventListener("click", () => {
  pintarPedidosDelDia();
  modalPedidos.classList.remove("oculto");
  sincronizarScrollBodyModales();
});

document.getElementById("btn-cerrar-pedidos").addEventListener("click", () => {
  modalPedidos.classList.add("oculto");
  sincronizarScrollBodyModales();
});

// =========================================================
// MODAL: CIERRE DEL DIA (PROTEGIDO CON CLAVE)
// =========================================================
const modalCierre = document.getElementById("modal-cierre");
const pasoPin = document.getElementById("paso-pin");
const reporteCierre = document.getElementById("reporte-cierre");
const resumenMetodos = document.getElementById("resumen-metodos");
const inputPin = document.getElementById("input-pin");
const btnDescargarPdf = document.getElementById("btn-descargar-pdf");
const btnNuevoDia = document.getElementById("btn-nuevo-dia");

if (inputPin) {
  inputPin.inputMode = "numeric";
  inputPin.setAttribute("pattern", "[0-9]*");
}

function bloquearCierre() {
  cierreDesbloqueado = false;
  inputPin.value = "";
  resumenMetodos.innerHTML = "";
  pasoPin.classList.remove("oculto");
  pasoPin.style.display = "block";
  reporteCierre.classList.add("oculto");
  reporteCierre.style.display = "none";
  if (btnDescargarPdf) btnDescargarPdf.disabled = true;
  if (btnNuevoDia) btnNuevoDia.disabled = true;
}

bloquearCierre();

document.getElementById("btn-abrir-cierre").addEventListener("click", () => {
  bloquearCierre();
  modalCierre.classList.remove("oculto");
  sincronizarScrollBodyModales();
  inputPin.focus();
});

document.getElementById("btn-cerrar-modal").addEventListener("click", () => {
  bloquearCierre();
  modalCierre.classList.add("oculto");
  sincronizarScrollBodyModales();
});

document.getElementById("btn-validar-pin").addEventListener("click", () => {
  const pinIngresado = inputPin.value.trim();
  if (pinIngresado !== CLAVE_CIERRE) {
    bloquearCierre();
    alert("Clave incorrecta.");
    return;
  }
  cierreDesbloqueado = true;
  pasoPin.classList.add("oculto");
  pasoPin.style.display = "none";
  reporteCierre.classList.remove("oculto");
  reporteCierre.style.display = "block";
  if (btnDescargarPdf) btnDescargarPdf.disabled = false;
  if (btnNuevoDia) btnNuevoDia.disabled = false;
  pintarResumenCierre();
});

inputPin.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    document.getElementById("btn-validar-pin").click();
  }
});

function obtenerTotalesPorMetodo() {
  const mapa = {};
  METODOS_PAGO.forEach((m) => {
    mapa[m] = { brutoUsd: 0, brutoBs: 0, vueltoUsd: 0, vueltoBs: 0, usd: 0, bs: 0, cantidad: 0 };
  });

  let totalVueltoUsd = 0;
  let totalVueltoBs = 0;

  estado.ventas.forEach((v) => {
    const tasaOrden = Number(v.tasa) > 0 ? Number(v.tasa) : estado.tasa;
    const vueltoOrdenUsd = Number(v.vueltoUsd) || 0;
    totalVueltoUsd += vueltoOrdenUsd;
    totalVueltoBs += vueltoOrdenUsd * tasaOrden;

    const pagosOrden = Array.isArray(v.pagos) && v.pagos.length > 0
      ? v.pagos
      : [{
          metodo: v.metodoPago || "Efectivo en Bs.",
          usd: Number(v.totalUsd) || 0,
          bs: Number(v.totalBs) || 0
        }];

    pagosOrden.forEach((p) => {
      const metodo = p.metodo;
      if (!mapa[metodo]) {
        mapa[metodo] = { brutoUsd: 0, brutoBs: 0, vueltoUsd: 0, vueltoBs: 0, usd: 0, bs: 0, cantidad: 0 };
      }
      const usd = Number(p.usd) || 0;
      const bs = Number(p.bs) || (usd * tasaOrden);
      mapa[metodo].brutoUsd += usd;
      mapa[metodo].brutoBs += bs;
      mapa[metodo].cantidad += 1;
    });

    let vueltoPendienteUsd = vueltoOrdenUsd;
    if (vueltoPendienteUsd > 0) {
      const ordenPrioridadEfectivo = ["Efectivo en Bs.", "Efectivo en Divisas"];
      for (const metodoEf of ordenPrioridadEfectivo) {
        if (vueltoPendienteUsd <= 0) break;
        const pagoEf = pagosOrden.find((p) => p.metodo === metodoEf && (Number(p.usd) || 0) > 0);
        if (!pagoEf) continue;

        const disponibleUsd = Number(pagoEf.usd) || 0;
        const descuentoUsd = Math.min(disponibleUsd, vueltoPendienteUsd);

        mapa[metodoEf].vueltoUsd += descuentoUsd;
        mapa[metodoEf].vueltoBs += descuentoUsd * tasaOrden;
        vueltoPendienteUsd -= descuentoUsd;
      }
    }
  });

  Object.keys(mapa).forEach((metodo) => {
    const d = mapa[metodo];
    d.usd = d.brutoUsd - d.vueltoUsd;
    d.bs = d.brutoBs - d.vueltoBs;
  });

  return {
    porMetodo: mapa,
    totalVueltoUsd,
    totalVueltoBs
  };
}

function pintarResumenCierre() {
  if (!cierreDesbloqueado) return;
  const { porMetodo, totalVueltoUsd, totalVueltoBs } = obtenerTotalesPorMetodo();
  let html = "<ul>";
  let granTotalNetoUsd = 0;
  let granTotalNetoBs = 0;

  METODOS_PAGO.forEach((metodo) => {
    const d = porMetodo[metodo];
    granTotalNetoUsd += d.usd;
    granTotalNetoBs += d.bs;

    const detalleVuelto = d.vueltoUsd > 0.005
      ? ` <small>(Bruto: $${d.brutoUsd.toFixed(2)} - Vuelto: $${d.vueltoUsd.toFixed(2)})</small>`
      : "";

    html += `<li><strong>${metodo}</strong> (${d.cantidad} pag.): $${d.usd.toFixed(2)} — Bs. ${d.bs.toFixed(2)}${detalleVuelto}</li>`;
  });

  html += `</ul><hr>`;
  html += `<p><strong>Vuelto total entregado:</strong> $${totalVueltoUsd.toFixed(2)} | Bs. ${totalVueltoBs.toFixed(2)}</p>`;
  html += `<p><strong>TOTAL NETO EN CAJA:</strong> $${granTotalNetoUsd.toFixed(2)} | Bs. ${granTotalNetoBs.toFixed(2)}</p>`;
  resumenMetodos.innerHTML = html;
}

function sinTildes(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ");
}

function escaparPdf(texto) {
  return sinTildes(texto)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function generarPdfCierre() {
  if (!cierreDesbloqueado || reporteCierre.classList.contains("oculto")) {
    alert("Debes ingresar la clave de cierre para descargar el PDF.");
    return;
  }

  try {
    const { porMetodo, totalVueltoUsd, totalVueltoBs } = obtenerTotalesPorMetodo();
    const ahora = new Date();
    const fecha = [
      ahora.getFullYear(),
      String(ahora.getMonth() + 1).padStart(2, "0"),
      String(ahora.getDate()).padStart(2, "0")
    ].join("-");
    const hora = ahora.toLocaleTimeString("es-VE");

    let totalVentasUsd = 0;
    let totalVentasBs = 0;
    let granTotalBrutoUsd = 0;
    let granTotalNetoUsd = 0;
    let granTotalNetoBs = 0;

    estado.ventas.forEach((v) => {
      totalVentasUsd += Number(v.totalUsd) || 0;
      totalVentasBs += Number(v.totalBs) || 0;
    });

    const filas = METODOS_PAGO.map((metodo) => {
      const d = porMetodo[metodo] || {
        brutoUsd: 0,
        vueltoUsd: 0,
        usd: 0,
        bs: 0,
        cantidad: 0
      };
      granTotalBrutoUsd += d.brutoUsd;
      granTotalNetoUsd += d.usd;
      granTotalNetoBs += d.bs;
      return {
        metodo,
        pagos: d.cantidad,
        brutoUsd: d.brutoUsd,
        vueltoUsd: d.vueltoUsd,
        netoUsd: d.usd,
        netoBs: d.bs
      };
    });

    const textoAbs = (fuente, tam, r, g, b, x, y, txt) =>
      `BT ${fuente} ${tam} Tf ${r} ${g} ${b} rg 1 0 0 1 ${x} ${y} Tm (${escaparPdf(txt)}) Tj ET`;

    const ops = [];

    ops.push("0.12 0.16 0.23 rg 0 712 612 80 re f");
    ops.push(textoAbs("/F2", 18, 1, 1, 1, 40, 755, "CIERRE DE CAJA - COMANDA RAPIDA"));
    ops.push(
      textoAbs(
        "/F1",
        9.5,
        0.85,
        0.88,
        0.92,
        40,
        734,
        `Fecha: ${fecha}   Hora: ${hora}   Tasa: Bs. ${estado.tasa.toFixed(2)}   Comandas: ${estado.ventas.length}`
      )
    );

    ops.push("0.95 0.98 0.96 rg 40 648 532 48 re f");
    ops.push("0.09 0.64 0.29 RG 1 w 40 648 532 48 re S");
    ops.push(textoAbs("/F2", 10.5, 0.08, 0.5, 0.24, 54, 676, "TOTAL DE VENTAS DEL DIA"));
    ops.push(
      textoAbs(
        "/F2",
        13.5,
        0.07,
        0.09,
        0.15,
        54,
        656,
        `USD $${totalVentasUsd.toFixed(2)}   |   Bs. ${totalVentasBs.toFixed(2)}`
      )
    );

    const tableTop = 618;
    const rowH = 32;
    ops.push(`0.90 0.92 0.95 rg 40 ${tableTop - rowH} 532 ${rowH} re f`);
    ops.push(`0.75 0.78 0.82 RG 0.8 w 40 ${tableTop - rowH} 532 ${rowH} re S`);

    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 48, tableTop - 20, "Metodo de Pago"));
    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 198, tableTop - 20, "Pagos"));
    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 252, tableTop - 20, "Bruto USD"));
    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 325, tableTop - 20, "Vuelto USD"));
    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 398, tableTop - 20, "Neto USD"));
    ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 478, tableTop - 20, "Neto Bs."));

    let y = tableTop - rowH * 2;
    filas.forEach((f, idx) => {
      if (idx % 2 === 1) {
        ops.push(`0.98 0.98 0.99 rg 40 ${y} 532 ${rowH} re f`);
      }
      ops.push(`0.85 0.87 0.90 RG 0.6 w 40 ${y} 532 ${rowH} re S`);

      ops.push(textoAbs("/F1", 9.5, 0.07, 0.09, 0.15, 48, y + 12, f.metodo));
      ops.push(textoAbs("/F1", 9.5, 0.07, 0.09, 0.15, 212, y + 12, String(f.pagos)));
      ops.push(textoAbs("/F1", 9.5, 0.07, 0.09, 0.15, 252, y + 12, `$${f.brutoUsd.toFixed(2)}`));
      ops.push(
        textoAbs(
          "/F1",
          9.5,
          f.vueltoUsd > 0 ? 0.72 : 0.35,
          f.vueltoUsd > 0 ? 0.11 : 0.38,
          f.vueltoUsd > 0 ? 0.11 : 0.44,
          325,
          y + 12,
          f.vueltoUsd > 0 ? `-$${f.vueltoUsd.toFixed(2)}` : "$0.00"
        )
      );
      ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 398, y + 12, `$${f.netoUsd.toFixed(2)}`));
      ops.push(textoAbs("/F2", 9.5, 0.07, 0.09, 0.15, 478, y + 12, `Bs. ${f.netoBs.toFixed(2)}`));
      y -= rowH;
    });

    y -= 18;
    ops.push(
      textoAbs(
        "/F1",
        10,
        0.22,
        0.25,
        0.31,
        40,
        y,
        `Bruto acumulado: $${granTotalBrutoUsd.toFixed(2)}   |   Vuelto descontado: $${totalVueltoUsd.toFixed(2)} (Bs. ${totalVueltoBs.toFixed(2)})`
      )
    );

    y -= 30;
    ops.push(`0.15 0.39 0.92 rg 40 ${y - 8} 532 34 re f`);
    ops.push(
      textoAbs(
        "/F2",
        11.5,
        1,
        1,
        1,
        52,
        y + 4,
        `TOTAL NETO EN CAJA: $${granTotalNetoUsd.toFixed(2)}  |  Bs. ${granTotalNetoBs.toFixed(2)}`
      )
    );

    const streamContent = ops.join("\n");

    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj",
      "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
      "6 0 obj << /Length " + streamContent.length + " >>\nstream\n" + streamContent + "\nendstream\nendobj"
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((obj) => {
      offsets.push(pdf.length);
      pdf += obj + "\n";
    });

    const xrefPos = pdf.length;
    pdf += "xref\n0 " + (objects.length + 1) + "\n";
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }

    pdf += "trailer << /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF";

    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cierre_caja_${fecha}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    alert("No se pudo generar el PDF: " + (err && err.message ? err.message : err));
  }
}

btnDescargarPdf.addEventListener("click", generarPdfCierre);

btnNuevoDia.addEventListener("click", () => {
  if (!cierreDesbloqueado) {
    alert("Debes ingresar la clave de cierre.");
    return;
  }
  if (!confirm("¿Seguro que deseas borrar todas las ventas del día y empezar de cero?")) return;
  estado.ventas = [];
  estado.correlativo = 1;
  ultimaOrdenRegistrada = null;
  elBtnImprimirUltimo.disabled = true;
  elComandaPreview.textContent = "";
  localStorage.removeItem("pos_ventas");
  guardarEstado();
  pintarResumenCierre();
  pintarPedidosDelDia();
  renderTodo();
});

renderTodo();
if (estado.tasaModo === "manual") {
  elEstadoConexion.textContent = `Tasa manual (fija): Bs. ${estado.tasa.toFixed(2)}`;
} else {
  obtenerTasaAutomatica();
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// =========================================================
// INICIO MODULO IMPRESORA TERMICA BT (FRM-5809 / 58mm BLE)
// =========================================================
const BT_PRINTER_STATE = {
  device: null,
  server: null,
  characteristic: null
};

const ANCHO_TICKET_SEGURO = 28;
const ANCHO_TICKET_GRANDE = 16;

function encodeAsciiEscPos(str = "") {
  const clean = String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, " ");
  return new TextEncoder().encode(clean);
}

function envolverLineas(texto, ancho = ANCHO_TICKET_SEGURO) {
  const palabras = String(texto || "").split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [""];
  const lineas = [];
  let actual = "";
  for (const palabra of palabras) {
    if (palabra.length > ancho) {
      if (actual) {
        lineas.push(actual);
        actual = "";
      }
      for (let i = 0; i < palabra.length; i += ancho) {
        lineas.push(palabra.slice(i, i + ancho));
      }
      continue;
    }
    const candidata = actual ? `${actual} ${palabra}` : palabra;
    if (candidata.length <= ancho) {
      actual = candidata;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

function buildOrderEscPosPackets(orden = {}) {
  const ESC = 0x1b;
  const GS = 0x1d;
  const LF = 0x0a;
  const packets = [];

  const pushPacket = (bytes) => packets.push(new Uint8Array(bytes));
  const pushLinePacket = (texto = "", opts = {}) => {
    const {
      bold = false,
      sizeMode = 0x00, // 0x00 normal, 0x01 doble alto, 0x11 doble ancho+alto
      align = 0
    } = opts;

    const seq = [
      ESC, 0x40,
      ESC, 0x61, align,
      GS, 0x4c, 0x00, 0x00,
      ESC, 0x45, bold ? 1 : 0,
      GS, 0x21, sizeMode
    ];

    const txtBytes = encodeAsciiEscPos(texto);
    const full = new Uint8Array(seq.length + txtBytes.length + 1);
    full.set(seq, 0);
    full.set(txtBytes, seq.length);
    full[full.length - 1] = LF;
    packets.push(full);
  };

  const tipoSrv = orden.tipoServicio || resolverTipoServicioItems(orden.items);

  pushPacket([ESC, 0x40, LF]);
  pushLinePacket("====================", { align: 1, bold: true });
  pushLinePacket(`COMANDA #${orden.numero ?? ""}`, { align: 1, bold: true, sizeMode: 0x11 });
  pushLinePacket(etiquetaServicio(tipoSrv), { align: 1, bold: true });
  pushLinePacket("====================", { align: 1, bold: true });
  pushLinePacket("");

  envolverLineas(`HORA: ${orden.hora || ""}`, ANCHO_TICKET_SEGURO).forEach((l) =>
    pushLinePacket(l, { bold: true })
  );
  envolverLineas(`CLIENTE: ${orden.cliente || "Sin especificar"}`, ANCHO_TICKET_SEGURO).forEach((l) =>
    pushLinePacket(l, { bold: true })
  );
  pushLinePacket("----------------------------");

  const items = Array.isArray(orden.items) ? orden.items : [];
  const itemsAqui = items.filter((i) => (i.servicio || "aqui") === "aqui");
  const itemsLlevar = items.filter((i) => i.servicio === "llevar");

  const imprimirGrupo = (titulo, lista) => {
    if (lista.length === 0) return;
    if (tipoSrv === "mixto") {
      pushLinePacket(`*** ${titulo} ***`, { align: 1, bold: true });
    }
    lista.forEach((item, idx) => {
      const qty = item.cantidad ?? item.qty ?? 1;
      const nombre = item.nombre ?? item.name ?? "Producto";
      const tag = tipoSrv !== "mixto" ? "" : item.servicio === "llevar" ? " [LLEVAR]" : " [AQUI]";
      pushLinePacket(`ITEM ${idx + 1}:${tag}`, { bold: false });
      envolverLineas(`${qty}x ${nombre}`, ANCHO_TICKET_GRANDE).forEach((l) =>
        pushLinePacket(l, { bold: true, sizeMode: 0x11 })
      );
      if (item.variante) {
        envolverLineas(`TIPO: ${item.variante}`, ANCHO_TICKET_SEGURO).forEach((l) =>
          pushLinePacket(l, { bold: true })
        );
      }
      if (Array.isArray(item.extras) && item.extras.length > 0) {
        envolverLineas(`EXTRAS: ${item.extras.join(", ")}`, ANCHO_TICKET_SEGURO).forEach((l) =>
          pushLinePacket(l, { bold: true })
        );
      }
      if (item.notaOtros) {
        envolverLineas(`NOTA: ${item.notaOtros}`, ANCHO_TICKET_SEGURO).forEach((l) =>
          pushLinePacket(l, { bold: true, sizeMode: 0x01 })
        );
      }
      if (item.descripcion) {
        envolverLineas(`DESC: ${item.descripcion}`, ANCHO_TICKET_SEGURO).forEach((l) =>
          pushLinePacket(l, { bold: true })
        );
      }
      if (item.notes) {
        envolverLineas(`NOTA: ${item.notes}`, ANCHO_TICKET_SEGURO).forEach((l) =>
          pushLinePacket(l, { bold: false })
        );
      }
      pushLinePacket(" - - - - - - - - - - - - - -");
    });
  };

  if (tipoSrv === "mixto") {
    imprimirGrupo("COMER AQUI", itemsAqui);
    imprimirGrupo("PARA LLEVAR", itemsLlevar);
  } else {
    imprimirGrupo("", items);
  }

  const totalUsd = Number(orden.totalUsd || 0).toFixed(2);
  const totalBs = Number(orden.totalBs || 0).toFixed(2);
  const tasa = Number(orden.tasa || estado.tasa).toFixed(2);

  pushLinePacket("====================", { align: 1, bold: true });
  envolverLineas(`TOTAL USD: $${totalUsd}`, ANCHO_TICKET_SEGURO).forEach((l) =>
    pushLinePacket(l, { bold: true })
  );
  envolverLineas(`TOTAL BS: ${totalBs}`, ANCHO_TICKET_SEGURO).forEach((l) =>
    pushLinePacket(l, { bold: true })
  );
  envolverLineas(`TASA: ${tasa}`, ANCHO_TICKET_SEGURO).forEach((l) =>
    pushLinePacket(l, { bold: false })
  );
  pushLinePacket("====================", { align: 1, bold: true });

  pushLinePacket("");
  pushLinePacket("");
  pushLinePacket("");
  pushLinePacket("");
  pushPacket([ESC, 0x40]);

  return packets;
}

async function writeSinglePacket(characteristic, packet) {
  const canWriteNoResp = Boolean(characteristic.properties.writeWithoutResponse);
  const maxSlice = 60;

  for (let i = 0; i < packet.length; i += maxSlice) {
    const slice = packet.slice(i, i + maxSlice);
    if (canWriteNoResp) {
      await characteristic.writeValueWithoutResponse(slice);
    } else {
      await characteristic.writeValue(slice);
    }
    await new Promise((resolve) => setTimeout(resolve, 35));
  }
  await new Promise((resolve) => setTimeout(resolve, 65));
}

async function connectAndFindWriteChar() {
  if (
    BT_PRINTER_STATE.device &&
    BT_PRINTER_STATE.device.gatt &&
    BT_PRINTER_STATE.device.gatt.connected &&
    BT_PRINTER_STATE.characteristic
  ) {
    return BT_PRINTER_STATE.characteristic;
  }

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      "000018f0-0000-1000-8000-00805f9b34fb",
      "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
      "49535343-fe7d-4ae5-8fa9-9fafd205e455"
    ]
  });

  device.addEventListener("gattserverdisconnected", () => {
    BT_PRINTER_STATE.characteristic = null;
  });

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let writeChar = null;
  for (const service of services) {
    const characteristics = await service.getCharacteristics();
    for (const ch of characteristics) {
      if (ch.properties.write || ch.properties.writeWithoutResponse) {
        writeChar = ch;
        break;
      }
    }
    if (writeChar) break;
  }

  if (!writeChar) {
    throw new Error("No se encontro caracteristica BLE de escritura en la impresora.");
  }

  BT_PRINTER_STATE.device = device;
  BT_PRINTER_STATE.server = server;
  BT_PRINTER_STATE.characteristic = writeChar;
  return writeChar;
}

async function printKitchenOrderBT(orden) {
  if (!orden) return;
  if (!navigator.bluetooth) {
    alert("Web Bluetooth no disponible en este navegador. Usa Chrome en Android.");
    return;
  }
  if (imprimiendoBT) return;

  imprimiendoBT = true;
  try {
    const ch = await connectAndFindWriteChar();
    const packets = buildOrderEscPosPackets(orden);
    for (const pkt of packets) {
      await writeSinglePacket(ch, pkt);
    }
    alert(`Comanda #${orden.numero} enviada a la impresora.`);
  } catch (err) {
    alert(`Error BT: ${err && err.message ? err.message : err}`);
  } finally {
    imprimiendoBT = false;
  }
}

elBtnImprimirUltimo.addEventListener("click", () => {
  if (ultimaOrdenRegistrada) {
    printKitchenOrderBT(ultimaOrdenRegistrada);
  }
});
// =========================================================
// FIN MODULO IMPRESORA TERMICA BT (FRM-5809 / 58mm BLE)
// =========================================================