
/*
    SIMULADOR DE SISTEMAS OPERATIVOS
    Archivo: interfaz.js

    Función:
    Controlar la interfaz HTML, los botones,
    la carga de procesos y las animaciones.

    Los algoritmos de planificación se ejecutan
    en Python mediante engine.py.
*/


// =====================================================
// 1. VARIABLES Y CONFIGURACIÓN INICIAL
// =====================================================

// Permite obtener un elemento HTML mediante su ID.
const $ = (id) => document.getElementById(id);

// Procesos que aparecen al iniciar la aplicación.
const ejemplo = [
  { pid: "P0", llegada: 0, duracion: 6 },
  { pid: "P1", llegada: 1, duracion: 3 },
  { pid: "P2", llegada: 3, duracion: 2 },
  { pid: "P3", llegada: 5, duracion: 4 }
];

// Colores utilizados para diferenciar procesos.
const colores = [
  "#5b9bd5",
  "#ed7d31",
  "#70ad47",
  "#8064a2",
  "#18a6a0",
  "#c35c88",
  "#b48a27",
  "#456caa"
];

// Resultado calculado por Python.
let resultado = null;

// Paso actual de la simulación.
let indice = 0;

// Temporizador de reproducción automática.
let reproduciendo = null;


// =====================================================
// 2. FUNCIONES GENERALES
// =====================================================

// Muestra u oculta los mensajes de error.
function error(mensaje) {
  $("error").textContent = mensaje;
  $("error").hidden = !mensaje;
}


// Devuelve el color asignado a un proceso.
function color(pid) {
  const lista = resultado.procesos.map((p) => p.pid);

  const posicion = lista.indexOf(pid);

  return colores[posicion % colores.length];
}


// Muestra el quantum únicamente en Round Robin.
function actualizarQuantum() {
  const politica = $("politica").value;

  const esRoundRobin = politica === "RR";

  $("box-quantum").hidden = !esRoundRobin;
}


// =====================================================
// 3. CREACIÓN DE FILAS DE PROCESOS
// =====================================================

// Crea una fila con PID, llegada y duración.
function fila(proceso) {

  const tr = document.createElement("tr");

  const campos = [
    ["pid", "text", null],
    ["llegada", "number", 0],
    ["duracion", "number", 1]
  ];

  for (const [clave, tipo, minimo] of campos) {

    const td = document.createElement("td");

    const entrada = document.createElement("input");

    entrada.type = tipo;
    entrada.value = proceso[clave];
    entrada.dataset.campo = clave;

    if (minimo !== null) {
      entrada.min = minimo;
      entrada.max = 100000;
      entrada.step = 1;
    }

    td.append(entrada);
    tr.append(td);
  }

  // Botón para eliminar un proceso.
  const tdEliminar = document.createElement("td");

  const boton = document.createElement("button");

  boton.className = "borrar";
  boton.textContent = "Eliminar";

  boton.onclick = () => {

    tr.remove();

    $("cantidad").value = $("filas").children.length;
  };

  tdEliminar.append(boton);
  tr.append(tdEliminar);

  $("filas").append(tr);
}


// Reemplaza las filas actuales por otros procesos.
function ponerProcesos(procesos) {

  $("filas").replaceChildren();

  procesos.forEach((proceso) => {
    fila(proceso);
  });

  $("cantidad").value = procesos.length;
}


// Genera automáticamente la cantidad solicitada.
function generarProcesos() {

  const cantidad = Number($("cantidad").value);

  if (
    !Number.isInteger(cantidad) ||
    cantidad < 1 ||
    cantidad > 100
  ) {
    error("La cantidad debe ser de 1 a 100.");
    return;
  }

  const procesos = Array.from(
    { length: cantidad },

    (_, i) => ({
      pid: `P${i}`,
      llegada: i,
      duracion: 4
    })
  );

  ponerProcesos(procesos);

  error("");
}


// =====================================================
// 4. LECTURA Y VALIDACIÓN DE PROCESOS
// =====================================================

// Lee todos los procesos ingresados en la tabla.
function leer() {

  const filas = [...$("filas").children];

  if (filas.length < 1 || filas.length > 100) {
    throw new Error(
      "Se admiten entre 1 y 100 procesos."
    );
  }

  return filas.map((tr, i) => {

    const entradas = [
      ...tr.querySelectorAll("input")
    ];

    const pid = entradas[0].value.trim();

    const llegada = entradas[1].value;
    const duracion = entradas[2].value;

    // Verifica que los campos contengan datos válidos.
    const datosValidos =
      pid !== "" &&
      /^\d+$/.test(llegada) &&
      /^\d+$/.test(duracion) &&
      Number(duracion) > 0 &&
      Number(llegada) <= 100000 &&
      Number(duracion) <= 100000;

    if (!datosValidos) {
      throw new Error(
        `Datos inválidos en la fila ${i + 1}.`
      );
    }

    return {
      pid: pid,
      llegada: Number(llegada),
      duracion: Number(duracion)
    };
  });
}


// =====================================================
// 5. IMPORTACIÓN DE ARCHIVOS TXT O CSV
// =====================================================

async function importarArchivo(evento) {

  const archivo = evento.target.files[0];

  if (!archivo) {
    return;
  }

  try {

    // Limita el tamaño del archivo a 100 KB.
    if (archivo.size > 100000) {
      throw new Error(
        "El TXT es demasiado grande."
      );
    }

    const texto = await archivo.text();

    // Divide el texto por líneas.
    const filas = texto
      .split(/\r?\n/)
      .map((linea) => linea.trim())
      .filter((linea) =>
        linea !== "" && !linea.startsWith("#")
      );

    // Elimina el encabezado si existe.
    if (
      filas.length > 0 &&
      /^pid\s*[,;\t]/i.test(filas[0])
    ) {
      filas.shift();
    }

    if (filas.length < 1 || filas.length > 100) {
      throw new Error(
        "El archivo debe contener entre 1 y 100 procesos."
      );
    }

    const procesos = filas.map((linea, i) => {

      const partes = linea
        .split(/[,;\t]/)
        .map((valor) => valor.trim());

      const datosValidos =
        partes.length === 3 &&
        partes[0] !== "" &&
        /^\d+$/.test(partes[1]) &&
        /^\d+$/.test(partes[2]) &&
        Number(partes[2]) > 0 &&
        Number(partes[1]) <= 100000 &&
        Number(partes[2]) <= 100000;

      if (!datosValidos) {
        throw new Error(
          `Formato no válido en línea ${i + 1}.`
        );
      }

      return {
        pid: partes[0],
        llegada: Number(partes[1]),
        duracion: Number(partes[2])
      };
    });

    ponerProcesos(procesos);

    error("");

  } catch (excepcion) {

    error(excepcion.message);

  } finally {

    // Permite seleccionar nuevamente el mismo archivo.
    evento.target.value = "";
  }
}


// =====================================================
// 6. CONSTRUCCIÓN DEL DIAGRAMA DE GANTT
// =====================================================
// Número de columnas de tiempo visibles.
const VENTANA_GANTT = 30;

// Construye inicialmente el diagrama.
function gantt() {
  actualizarGantt();
}

// Actualiza las celdas según el avance.
function actualizarGantt() {

  if (!resultado) {
    return;
  }

  const total = resultado.tiempo_total;

  // Mantiene visible el intervalo actual.
  const tiempoActual = Math.min(
    indice,
    Math.max(0, total - 1)
  );

  const inicioVentana = Math.floor(
    tiempoActual / VENTANA_GANTT
  ) * VENTANA_GANTT;

  const finVentana = Math.min(
    inicioVentana + VENTANA_GANTT,
    total
  );

  const columnas = finVentana - inicioVentana;

  // Contenedor de la cuadrícula.
  const contenedor = document.createElement("div");
  contenedor.className = "gantt-cuadricula";

  // Encabezado con los tiempos.
  const encabezado = document.createElement("div");
  encabezado.className = "gantt-fila gantt-encabezado";

  encabezado.style.gridTemplateColumns =
    `90px repeat(${columnas}, 30px)`;

  const titulo = document.createElement("div");
  titulo.className = "gantt-etiqueta";
  titulo.textContent = "Proceso";

  encabezado.append(titulo);

  for (
    let tiempo = inicioVentana;
    tiempo < finVentana;
    tiempo++
  ) {

    const celda = document.createElement("div");
    celda.className = "gantt-tiempo";
    celda.textContent = tiempo;

    if (tiempo === indice && indice < total) {
      celda.classList.add("gantt-actual");
    }

    encabezado.append(celda);
  }

  contenedor.append(encabezado);

  // Calcula qué proceso ocupa cada intervalo visible.
  const ocupacion = new Map();

  resultado.segmentos.forEach((segmento) => {

    const desde = Math.max(
      inicioVentana,
      segmento.inicio
    );

    const hasta = Math.min(
      finVentana,
      segmento.fin
    );

    for (let tiempo = desde; tiempo < hasta; tiempo++) {
      ocupacion.set(tiempo, segmento.pid);
    }
  });

  // Una fila para cada proceso.
  resultado.procesos.forEach((proceso) => {

    const fila = document.createElement("div");
    fila.className = "gantt-fila";

    fila.style.gridTemplateColumns =
      `90px repeat(${columnas}, 30px)`;

    const etiqueta = document.createElement("div");
    etiqueta.className = "gantt-etiqueta";
    etiqueta.textContent = proceso.pid;

    fila.append(etiqueta);

    for (
      let tiempo = inicioVentana;
      tiempo < finVentana;
      tiempo++
    ) {

      const celda = document.createElement("div");
      celda.className = "gantt-celda";

      const ejecuta = ocupacion.get(tiempo) === proceso.pid;

      const yaEjecutado = tiempo < indice;

      const esLlegada = tiempo === proceso.llegada;

      // Colorea únicamente las unidades ejecutadas.
      if (ejecuta && yaEjecutado) {

        celda.classList.add("gantt-ejecutado");

        celda.style.backgroundColor =
          color(proceso.pid);
      }

      // Marca la llegada del proceso.
      if (esLlegada && tiempo <= indice) {

        celda.textContent = "×";
        celda.classList.add("gantt-llegada");
      }

      // Resalta la columna actual.
      if (tiempo === indice && indice < total) {
        celda.classList.add("gantt-columna-actual");
      }

      celda.title =
        `Proceso: ${proceso.pid}\n` +
        `Tiempo: ${tiempo} - ${tiempo + 1}\n` +
        `Estado: ${ejecuta && yaEjecutado
          ? "Ejecutado"
          : esLlegada && tiempo <= indice
            ? "Llegada"
            : "Sin ejecución"
        }`;

      fila.append(celda);
    }

    contenedor.append(fila);
  });

  // Muestra el rango de tiempos visible.
  const informacion = document.createElement("p");

  informacion.className = "gantt-informacion";

  informacion.textContent =
    `Tiempo mostrado: ${inicioVentana} a ${finVentana} ` +
    `| Tiempo total: ${total}`;

  $("gantt").replaceChildren(
    contenedor,
    informacion
  );
}

// =====================================================
// 7. TABLA DE ESTADOS DE LOS PROCESOS
// =====================================================

function tablaEstado(paso) {

  const tabla = document.createElement("table");

  tabla.innerHTML = `
        <thead>
            <tr>
                <th>Proceso</th>
                <th>Estado</th>
                <th>Restante</th>
                <th>Progreso individual</th>
            </tr>
        </thead>
    `;

  const cuerpo = document.createElement("tbody");

  resultado.procesos.forEach((proceso) => {

    let estado = "Pendiente";
    let clase = "pendiente";

    if (paso.terminados.includes(proceso.pid)) {

      estado = "Terminado";
      clase = "completo";

    } else if (paso.pid === proceso.pid) {

      estado = "Ejecutándose";
      clase = "ejecucion";

    } else if (proceso.llegada <= paso.tiempo) {

      estado = "Listo / esperando";
      clase = "espera";
    }

    const restante = paso.restantes[proceso.pid];

    const progreso = Math.round(
      100 * (proceso.duracion - restante) /
      proceso.duracion
    );

    const fila = document.createElement("tr");

    const valores = [
      proceso.pid,
      estado,
      `${restante} / ${proceso.duracion}`,
      `${progreso}%`
    ];

    valores.forEach((valor, posicion) => {

      const celda = document.createElement("td");

      celda.textContent = valor;

      if (posicion === 1) {
        celda.className = `estado ${clase}`;
      }

      fila.append(celda);
    });

    cuerpo.append(fila);
  });

  tabla.append(cuerpo);

  $("estados").replaceChildren(tabla);
}


// =====================================================
// 8. TABLA DE RESULTADOS FINALES
// =====================================================

function tablaResultados() {

  const tabla = document.createElement("table");

  tabla.innerHTML = `
        <thead>
            <tr>
                <th>Proceso</th>
                <th>Llegada</th>
                <th>Duración</th>
                <th>Inicio</th>
                <th>Fin</th>
                <th>Espera</th>
                <th>Retorno</th>
                <th>Respuesta</th>
            </tr>
        </thead>
    `;

  const cuerpo = document.createElement("tbody");

  const campos = [
    "pid",
    "llegada",
    "duracion",
    "inicio",
    "fin",
    "espera",
    "retorno",
    "respuesta"
  ];

  resultado.procesos.forEach((proceso) => {

    const fila = document.createElement("tr");

    campos.forEach((campo) => {

      const celda = document.createElement("td");

      celda.textContent = proceso[campo];

      fila.append(celda);
    });

    cuerpo.append(fila);
  });

  tabla.append(cuerpo);

  const datos = document.createElement("p");

  datos.textContent =
    `Espera promedio: ${resultado.promedio_espera} · ` +
    `Retorno promedio: ${resultado.promedio_retorno} · ` +
    `Utilización total CPU: ${resultado.cpu_utilizacion}%`;

  $("resultados").replaceChildren(datos, tabla);
}


// =====================================================
// 9. ACTUALIZACIÓN VISUAL DE LA SIMULACIÓN
// =====================================================

function mostrar() {

  if (!resultado) {
    return;
  }

  // Obtiene el paso actual de la simulación.
  const paso = indice > 0
    ? resultado.pasos[indice - 1]
    : crearEstadoInicial();

  // Tiempo y procesos completados.
  $("tiempo").textContent = paso.tiempo;

  $("completados").textContent =
    `${paso.completados}/${resultado.procesos.length}`;

  // Porcentaje general de avance.
  const porcentaje = Math.round(
    (indice / Math.max(1, resultado.pasos.length)) * 100
  );

  $("porcentaje").textContent = `${porcentaje}%`;

  $("avance").style.width = `${porcentaje}%`;

  // Porcentaje total de utilización de CPU.
  $("uso").textContent =
    `${resultado.cpu_utilizacion}% (total)`;

  // Muestra el proceso que está en CPU.
  $("cpu").textContent = paso.pid
    ? `⚙ ${paso.pid}`
    : "CPU inactiva";

  $("cpu").style.background = paso.pid
    ? color(paso.pid)
    : "#eaf4fd";

  $("cpu").style.color = paso.pid
    ? "white"
    : "#225c8e";

  // Detalle del intervalo ejecutado.
  $("detalle-cpu").textContent = paso.pid
    ? `Ejecutándose en t=${paso.tiempo - 1} a ${paso.tiempo}`
    : "Sin proceso ejecutándose en este intervalo";

  // Actualiza la cola de procesos.
  mostrarCola(paso.cola);

  // Mueve el cursor sobre el Gantt.
  actualizarGantt();

  // Actualiza la tabla de estados.
  tablaEstado(paso);

  const finalizado =
    indice >= resultado.pasos.length;

  if (finalizado) {

    pausar();

    $("estado").textContent = "Finalizada";

  } else if (reproduciendo !== null) {

    $("estado").textContent = "Reproduciendo";

  } else if (indice > 0) {

    $("estado").textContent = "En pausa";

  } else {

    $("estado").textContent = "Preparada";
  }

  // Los resultados finales aparecen al terminar.
  $("resultados").hidden = !finalizado;
}


// Crea el estado inicial antes de ejecutar la CPU.
function crearEstadoInicial() {

  const restantes = Object.fromEntries(
    resultado.procesos.map((proceso) => [
      proceso.pid,
      proceso.duracion
    ])
  );

  return {
    tiempo: 0,
    pid: null,
    cola: [],
    terminados: [],
    completados: 0,
    restantes: restantes
  };
}


// Actualiza visualmente la cola de procesos.
function mostrarCola(cola) {

  const elementos = cola.map((pid) => {

    const elemento = document.createElement("span");

    elemento.textContent = pid;

    return elemento;
  });

  $("cola").replaceChildren(...elementos);

  if (cola.length === 0) {
    $("cola").textContent = "Sin procesos en espera";
  }
}


// =====================================================
// 10. CONTROLES DE REPRODUCCIÓN
// =====================================================

// Detiene temporalmente la reproducción.
function pausar() {

  if (reproduciendo !== null) {

    clearTimeout(reproduciendo);

    reproduciendo = null;
  }
}


// Avanza una unidad de tiempo.
function avanzar() {

  if (!resultado) {
    return;
  }

  if (indice < resultado.pasos.length) {

    indice++;

    mostrar();
  }
}


// Inicia la simulación automática.
function reproducir() {

  if (
    !resultado ||
    reproduciendo !== null ||
    indice >= resultado.pasos.length
  ) {
    return;
  }

  // Ejecuta automáticamente los siguientes pasos.
  function ciclo() {

    avanzar();

    if (indice < resultado.pasos.length) {

      const velocidad = Number($("velocidad").value);

      reproduciendo = setTimeout(ciclo, velocidad);

    } else {

      reproduciendo = null;
    }
  }

  const velocidad = Number($("velocidad").value);

  reproduciendo = setTimeout(ciclo, velocidad);

  $("estado").textContent = "Reproduciendo";
}


// Reinicia la simulación al tiempo cero.
function reiniciar() {

  if (!resultado) {
    return;
  }

  pausar();

  indice = 0;

  mostrar();
}


// Ejecuta un solo paso y pausa la reproducción.
function siguientePaso() {

  pausar();

  avanzar();
}


// =====================================================
// 11. COMUNICACIÓN CON PYTHON MEDIANTE FLASK
// =====================================================

async function prepararSimulacion() {

  pausar();

  error("");

  try {

    // Lee los procesos de la tabla.
    const procesos = leer();

    // Obtiene el algoritmo seleccionado.
    const politica = $("politica").value;

    // Quantum solamente para Round Robin.
    let quantum = 1;

    if (politica === "RR") {

      quantum = Number($("quantum").value);

      if (
        !Number.isInteger(quantum) ||
        quantum < 1
      ) {
        throw new Error(
          "El quantum debe ser un entero positivo."
        );
      }
    }

    // Envía los procesos al servidor Python.
    const respuesta = await fetch("/api/planificar", {

      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        procesos: procesos,
        politica: politica,
        quantum: quantum
      })
    });

    // Recibe los resultados calculados por Python.
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        datos.error ||
        "No fue posible calcular la simulación."
      );
    }

    // Guarda los resultados.
    resultado = datos;

    indice = 0;

    // Muestra la sección de simulación.
    $("simulacion").hidden = false;

    // Construye los gráficos y tablas.
    gantt();

    tablaResultados();

    mostrar();

    // Desplaza la página hasta la simulación.
    $("simulacion").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (excepcion) {

    error(excepcion.message);
  }
}


// =====================================================
// 12. EVENTOS DE LOS BOTONES
// =====================================================

// Cambio del algoritmo de planificación.
$("politica").addEventListener(
  "change",
  actualizarQuantum
);

// Generación automática de procesos.
$("generar").addEventListener(
  "click",
  generarProcesos
);

// Recupera los procesos de ejemplo.
$("ejemplo").addEventListener("click", () => {

  ponerProcesos(ejemplo);

  error("");
});

// Importa procesos desde TXT o CSV.
$("archivo").addEventListener(
  "change",
  importarArchivo
);

// Prepara la simulación mediante Python.
$("ejecutar").addEventListener(
  "click",
  prepararSimulacion
);

// Inicia la reproducción.
$("iniciar").addEventListener(
  "click",
  reproducir
);

// Pausa la reproducción.
$("pausar").addEventListener("click", () => {

  pausar();

  mostrar();
});

// Ejecuta una unidad de tiempo.
$("paso").addEventListener(
  "click",
  siguientePaso
);

// Reinicia la simulación.
$("reiniciar").addEventListener(
  "click",
  reiniciar
);


// =====================================================
// 13. INICIALIZACIÓN DE LA INTERFAZ
// =====================================================

// Muestra los procesos predeterminados.
ponerProcesos(ejemplo);

// Oculta el quantum si no es Round Robin.
actualizarQuantum();
