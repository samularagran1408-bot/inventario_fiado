// ============================================================
// Utilidades generales de formato (moneda y fecha)
// Estas funciones se usan en toda la app para mostrar
// montos y fechas de forma consistente al usuario.
// ============================================================
function formatearMoneda(valor) {
  if (isNaN(valor)) return "$0.00";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(valor);
}

function formatearFechaCorta(fecha) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}

// ============================================================
// Estado en memoria de la aplicación
// gananciaDia: total de dinero ganado en el día actual
// movimientos: lista de ingresos individuales del día
// clientesFiados: lista de clientes con deuda pendiente
// ultimoCierre: fecha/hora del último "Cerrar día"
// ============================================================
let gananciaDia = 0;
let movimientos = []; // {id, monto, descripcion, fecha}
let clientesFiados = []; // {id, nombre, detalle, monto, fecha}
let ultimoCierre = null;

// Claves de almacenamiento en localStorage
// (sirven para no mezclar datos si en el futuro hay otra app)
const LS_KEYS = {
  GANANCIA: "fyct_ganancia_dia",
  MOVIMIENTOS: "fyct_movimientos_dia",
  CLIENTES: "fyct_clientes_fiados",
  ULTIMO_CIERRE: "fyct_ultimo_cierre",
};

// Carga el estado guardado desde localStorage al abrir la página
function cargarEstado() {
  const gananciaGuardada = localStorage.getItem(LS_KEYS.GANANCIA);
  const movimientosGuardados = localStorage.getItem(LS_KEYS.MOVIMIENTOS);
  const clientesGuardados = localStorage.getItem(LS_KEYS.CLIENTES);
  const ultimoCierreGuardado = localStorage.getItem(LS_KEYS.ULTIMO_CIERRE);

  gananciaDia = gananciaGuardada ? Number(gananciaGuardada) || 0 : 0;
  movimientos = movimientosGuardados ? JSON.parse(movimientosGuardados) : [];
  clientesFiados = clientesGuardados ? JSON.parse(clientesGuardados) : [];
  ultimoCierre = ultimoCierreGuardado ? new Date(ultimoCierreGuardado) : null;
}

// Guarda el estado actual en localStorage
// (se llama cada vez que se modifica algo importante)
function guardarEstado() {
  localStorage.setItem(LS_KEYS.GANANCIA, String(gananciaDia));
  localStorage.setItem(LS_KEYS.MOVIMIENTOS, JSON.stringify(movimientos));
  localStorage.setItem(LS_KEYS.CLIENTES, JSON.stringify(clientesFiados));
  if (ultimoCierre) {
    localStorage.setItem(LS_KEYS.ULTIMO_CIERRE, ultimoCierre.toISOString());
  }
}

// ============================================================
// Referencias a elementos del DOM
// Aquí se guardan los elementos HTML que vamos a reutilizar
// muchas veces para evitar buscarlos una y otra vez.
// ============================================================
const gananciaValorEl = document.getElementById("ganancia-valor");
const ultimoCierreTextoEl = document.getElementById("ultimo-cierre-texto");
const tbodyMovimientos = document.getElementById("tbody-movimientos");
const tbodyClientes = document.getElementById("tbody-clientes");

const formIngreso = document.getElementById("form-ingreso");
const inputMontoIngreso = document.getElementById("monto-ingreso");
const inputDescripcionIngreso = document.getElementById("descripcion-ingreso");
const errorIngresoEl = document.getElementById("error-ingreso");
const btnCerrarDia = document.getElementById("btn-cerrar-dia");

const formFiado = document.getElementById("form-fiado");
const inputNombreCliente = document.getElementById("nombre-cliente");
const inputDetalleFiado = document.getElementById("detalle-fiado");
const inputMontoFiado = document.getElementById("monto-fiado");
const errorFiadoEl = document.getElementById("error-fiado");

// ============================================================
// Funciones de renderizado (pintan datos en pantalla)
// No modifican el estado, solo reflejan lo que ya está en memoria.
// ============================================================
function renderGanancia() {
  gananciaValorEl.textContent = formatearMoneda(gananciaDia);

  if (ultimoCierre) {
    ultimoCierreTextoEl.textContent =
      "Último cierre: " + formatearFechaCorta(ultimoCierre);
  } else {
    ultimoCierreTextoEl.textContent = "Aún no se ha cerrado el día.";
  }
}

// Dibuja la tabla de movimientos de la ganancia diaria
function renderMovimientos() {
  tbodyMovimientos.innerHTML = "";

  if (!movimientos.length) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 3;
    celda.textContent = "No hay movimientos registrados hoy.";
    celda.style.textAlign = "center";
    celda.style.color = "#6b7280";
    fila.appendChild(celda);
    tbodyMovimientos.appendChild(fila);
    return;
  }

  movimientos
    .slice()
    .sort((a, b) => a.fecha - b.fecha)
    .forEach((mov) => {
      const fila = document.createElement("tr");

      const tdHora = document.createElement("td");
      tdHora.textContent = new Date(mov.fecha).toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const tdDesc = document.createElement("td");
      tdDesc.textContent = mov.descripcion || "Ingreso";

      const tdMonto = document.createElement("td");
      tdMonto.textContent = formatearMoneda(mov.monto);
      tdMonto.classList.add("col-monto");

      fila.appendChild(tdHora);
      fila.appendChild(tdDesc);
      fila.appendChild(tdMonto);
      tbodyMovimientos.appendChild(fila);
    });
}

// Dibuja la tabla de clientes que tienen fiado pendiente
function renderClientes() {
  tbodyClientes.innerHTML = "";

  if (!clientesFiados.length) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 5;
    celda.textContent = "No hay clientes con fiado pendiente.";
    celda.style.textAlign = "center";
    celda.style.color = "#6b7280";
    fila.appendChild(celda);
    tbodyClientes.appendChild(fila);
    return;
  }

  clientesFiados
    .slice()
    .sort((a, b) => a.fecha - b.fecha)
    .forEach((cliente) => {
      const fila = document.createElement("tr");

      const tdNombre = document.createElement("td");
      tdNombre.textContent = cliente.nombre;

      const tdDetalle = document.createElement("td");
      tdDetalle.textContent = cliente.detalle || "-";

      const tdMonto = document.createElement("td");
      tdMonto.textContent = formatearMoneda(cliente.monto);
      tdMonto.classList.add("col-monto");

      const tdFecha = document.createElement("td");
      tdFecha.textContent = new Date(cliente.fecha).toLocaleDateString(
        "es-MX",
        {
          day: "2-digit",
          month: "2-digit",
          year: "2-digit",
        }
      );

      const tdAcciones = document.createElement("td");
      const contAcciones = document.createElement("div");
      contAcciones.classList.add("acciones");

      const btnPagado = document.createElement("button");
      btnPagado.textContent = "Marcar pagado";
      btnPagado.className = "btn btn-sm btn-primary";
      btnPagado.dataset.id = cliente.id;

      const btnEliminar = document.createElement("button");
      btnEliminar.textContent = "Eliminar";
      btnEliminar.className = "btn btn-sm btn-outline";
      btnEliminar.dataset.id = cliente.id;
      btnEliminar.dataset.tipo = "solo-eliminar";

      contAcciones.appendChild(btnPagado);
      contAcciones.appendChild(btnEliminar);
      tdAcciones.appendChild(contAcciones);

      fila.appendChild(tdNombre);
      fila.appendChild(tdDetalle);
      fila.appendChild(tdMonto);
      fila.appendChild(tdFecha);
      fila.appendChild(tdAcciones);

      tbodyClientes.appendChild(fila);
    });
}

// Refresca toda la interfaz cuando hay un cambio de datos
function refrescarTodo() {
  renderGanancia();
  renderMovimientos();
  renderClientes();
}

// ============================================================
// Lógica de negocio
// Aquí se define cómo cambian los datos cuando el usuario
// realiza acciones (agregar ingresos, fiados, cerrar día, etc.).
// ============================================================
function agregarIngreso(monto, descripcion) {
  const ahora = new Date();
  const movimiento = {
    id: Date.now() + "-" + Math.random().toString(16).slice(2),
    monto,
    descripcion: descripcion || "Ingreso",
    fecha: ahora.getTime(),
  };

  movimientos.push(movimiento);
  gananciaDia += monto;
  guardarEstado();
  refrescarTodo();
}

// Agrega un nuevo registro de fiado para un cliente
function agregarClienteFiado(nombre, detalle, monto) {
  const ahora = new Date();
  const cliente = {
    id: Date.now() + "-" + Math.random().toString(16).slice(2),
    nombre,
    detalle,
    monto,
    fecha: ahora.getTime(),
  };

  clientesFiados.push(cliente);
  guardarEstado();
  refrescarTodo();
}

// Marca a un cliente como pagado y, opcionalmente,
// suma el monto de su deuda a la ganancia del día.
function marcarClientePagado(idCliente, sumarAGanancia) {
  const cliente = clientesFiados.find((c) => c.id === idCliente);
  if (!cliente) return;

  if (sumarAGanancia) {
    agregarIngreso(
      Number(cliente.monto),
      `Pago de fiado: ${cliente.nombre}`
    );
  }

  clientesFiados = clientesFiados.filter((c) => c.id !== idCliente);
  guardarEstado();
  refrescarTodo();
}

// Elimina un cliente de la lista de fiados
// sin sumar el monto a la ganancia (para correcciones).
function eliminarClienteSinSumar(idCliente) {
  clientesFiados = clientesFiados.filter((c) => c.id !== idCliente);
  guardarEstado();
  refrescarTodo();
}

// Reinicia la ganancia del día y los movimientos,
// pero mantiene la lista de clientes fiados.
function cerrarDia() {
  if (
    !confirm(
      "Esto reiniciará la ganancia del día y limpiará los movimientos.\nLos clientes fiados se mantienen.\n\n¿Deseas continuar?"
    )
  ) {
    return;
  }

  gananciaDia = 0;
  movimientos = [];
  ultimoCierre = new Date();
  guardarEstado();
  refrescarTodo();
}

// ============================================================
// Eventos de formularios y botones
// Se encargan de leer los datos que el usuario escribe y
// llamar a la lógica de negocio correspondiente.
// ============================================================
formIngreso.addEventListener("submit", (e) => {
  e.preventDefault();
  errorIngresoEl.textContent = "";

  const monto = Number(inputMontoIngreso.value);
  if (isNaN(monto) || monto <= 0) {
    errorIngresoEl.textContent = "Ingresa un monto válido mayor a 0.";
    return;
  }

  const descripcion = inputDescripcionIngreso.value.trim();
  agregarIngreso(monto, descripcion);

  inputMontoIngreso.value = "";
  inputDescripcionIngreso.value = "";
  inputMontoIngreso.focus();
});

btnCerrarDia.addEventListener("click", () => {
  cerrarDia();
});

formFiado.addEventListener("submit", (e) => {
  e.preventDefault();
  errorFiadoEl.textContent = "";

  const nombre = inputNombreCliente.value.trim();
  const detalle = inputDetalleFiado.value.trim();
  const monto = Number(inputMontoFiado.value);

  if (!nombre) {
    errorFiadoEl.textContent = "El nombre del cliente es obligatorio.";
    return;
  }

  if (isNaN(monto) || monto <= 0) {
    errorFiadoEl.textContent = "Ingresa un monto fiado válido mayor a 0.";
    return;
  }

  agregarClienteFiado(nombre, detalle, monto);

  inputNombreCliente.value = "";
  inputDetalleFiado.value = "";
  inputMontoFiado.value = "";
  inputNombreCliente.focus();
});

// Delegación de eventos para acciones en la tabla de clientes:
// escuchamos el clic en el <tbody> y detectamos qué botón
// se presionó usando los atributos data-* y el texto del botón.
tbodyClientes.addEventListener("click", (e) => {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  const idCliente = target.dataset.id;
  if (!idCliente) return;

  const cliente = clientesFiados.find((c) => c.id === idCliente);
  if (!cliente) return;

  if (target.textContent && target.textContent.includes("Marcar pagado")) {
    const confirmaSumar = confirm(
      `¿Marcar como pagado a "${cliente.nombre}" por ${formatearMoneda(
        cliente.monto
      )}?\n\nSi aceptas, se sumará este monto a la ganancia de hoy y el cliente se eliminará de la lista.`
    );
    if (confirmaSumar) {
      marcarClientePagado(idCliente, true);
    }
  } else if (target.dataset.tipo === "solo-eliminar") {
    const confirmaEliminar = confirm(
      `¿Eliminar el registro de "${cliente.nombre}" sin sumar a la ganancia?`
    );
    if (confirmaEliminar) {
      eliminarClienteSinSumar(idCliente);
    }
  }
});

// ============================================================
// Inicialización de la app
// Al cargar la página se reconstruye el estado desde localStorage
// y luego se dibuja la interfaz por primera vez.
// ============================================================
cargarEstado();
refrescarTodo();

