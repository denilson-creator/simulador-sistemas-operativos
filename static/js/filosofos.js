

// =====================================================
// 1. VARIABLES PRINCIPALES
// =====================================================

// Busca un elemento HTML utilizando su ID.
const $ = (id) => document.getElementById(id);

// Resultado recibido desde Python.
let simulacion = null;

// Posición del evento actual.
let indice = 0;

// Temporizador de reproducción automática.
let temporizador = null;

// Controla el estado de reproducción.
let estaReproduciendo = false;

// Número de filósofos del problema.
const TOTAL_FILOSOFOS = 5;


// =====================================================
// 2. FUNCIONES GENERALES
// =====================================================

// Muestra u oculta errores del formulario.
function mostrarError(mensaje) {

    const elemento = $("error-filosofos");

    elemento.textContent = mensaje;

    elemento.hidden = !mensaje;
}


// Detiene la reproducción automática.
function detener() {

    if (temporizador !== null) {

        clearTimeout(temporizador);

        temporizador = null;
    }

    estaReproduciendo = false;
}


// Devuelve la descripción del propietario.
function nombrePropietario(propietario) {

    if (propietario === null) {
        return "Disponible";
    }

    return `Filósofo ${propietario}`;
}


// =====================================================
// 3. CREACIÓN VISUAL DE LA MESA
// =====================================================

function construirMesa() {

    const mesa = $("mesa-filosofos");

    // Elimina los componentes anteriores.
    mesa.replaceChildren();


    // -----------------------------------------------
    // Crear los cinco filósofos.
    // -----------------------------------------------

    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const filosofo = document.createElement("div");

        filosofo.id = `filosofo-${i}`;

        filosofo.className =
            `filosofo filosofo-${i}`;

        filosofo.dataset.estado = "Pensando";


        // Nombre del filósofo.
        const nombre = document.createElement("div");

        nombre.className = "filosofo-nombre";

        nombre.textContent = `F${i}`;


        // Estado que se actualizará en cada evento.
        const estado = document.createElement("div");

        estado.className = "filosofo-estado";

        estado.textContent = "Pensando";


        filosofo.append(nombre, estado);

        mesa.append(filosofo);
    }


    // -----------------------------------------------
    // Crear los cinco tenedores compartidos.
    // -----------------------------------------------

    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const tenedor = document.createElement("div");

        tenedor.id = `tenedor-${i}`;

        tenedor.className =
            `tenedor tenedor-${i}`;

        tenedor.dataset.ocupado = "false";

        tenedor.textContent = `T${i}`;

        tenedor.title =
            `Tenedor ${i}: disponible`;

        mesa.append(tenedor);
    }
}


// =====================================================
// 4. CONEXIÓN CON PYTHON MEDIANTE FLASK
// =====================================================

async function prepararSimulacion() {

    detener();

    mostrarError("");

    const modo = $("modo-filosofos").value;

    const comidas = Number(
        $("cantidad-comidas").value
    );


    // Verifica que el número de comidas sea válido.
    if (
        !Number.isInteger(comidas) ||
        comidas < 1 ||
        comidas > 10
    ) {

        mostrarError(
            "La cantidad de comidas debe estar entre 1 y 10."
        );

        return;
    }


    try {

        // Envía los parámetros a Flask.
        const respuesta = await fetch("/api/filosofos", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                modo: modo,
                comidas: comidas
            })
        });


        // Recibe los eventos calculados en Python.
        const datos = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                datos.error ||
                "No se pudo preparar la simulación."
            );
        }

        if (
            !Array.isArray(datos.eventos) ||
            datos.eventos.length === 0
        ) {

            throw new Error(
                "Python no devolvió eventos válidos."
            );
        }


        // Guarda la simulación recibida.
        simulacion = datos;

        // Comienza desde el evento inicial.
        indice = 0;

        // Construye los elementos visuales.
        construirMesa();

        // Muestra la sección de simulación.
        $("simulacion-filosofos").hidden = false;

        // Oculta cualquier alerta anterior.
        $("alerta-deadlock").hidden = true;

        // Dibuja el primer evento.
        mostrarEvento();

        // Desplaza la página hacia la simulación.
        $("simulacion-filosofos").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });


    } catch (excepcion) {

        mostrarError(excepcion.message);
    }
}



// =====================================================
// 5. ACTUALIZAR LOS ESTADOS DE LOS FILÓSOFOS
// =====================================================

function actualizarFilosofos(evento) {

    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const filosofo = $(`filosofo-${i}`);

        // Estado calculado por Python.
        const estado = evento.estados[i];

        // Cambia el color según su estado.
        filosofo.dataset.estado = estado;

        // Actualiza el texto del filósofo.
        const indicador = filosofo.querySelector(
            ".filosofo-estado"
        );

        indicador.textContent = estado;

        // Identifica quién realiza la operación actual.
        const esActual = evento.actor === `Filósofo ${i}`;

        // Resalta solamente al filósofo activo en el evento.
        filosofo.style.outline = esActual
            ? "4px solid #0f172a"
            : "none";

        filosofo.style.outlineOffset = esActual
            ? "4px"
            : "0px";

        // Información adicional al colocar el cursor.
        filosofo.title =
            `Filósofo ${i}\n` +
            `Estado: ${estado}\n` +
            `Comidas: ${evento.comidas[i]}`;
    }
}


// =====================================================
// 6. ACTUALIZAR LOS TENEDORES
// =====================================================

function actualizarTenedores(evento) {

    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const tenedor = $(`tenedor-${i}`);

        // Propietario calculado en Python.
        const propietario = evento.tenedores[i];

        const ocupado = propietario !== null;

        // Cambia el color mediante CSS.
        tenedor.dataset.ocupado = String(ocupado);


        // Información al colocar el cursor.
        tenedor.title =
            `Tenedor ${i}\n` +
            `Estado: ${ocupado ? "Ocupado" : "Libre"}\n` +
            `Propietario: ${nombrePropietario(propietario)}`;
    }
}


// =====================================================
// 7. TABLA DE ESTADOS DE LOS FILÓSOFOS
// =====================================================

function tablaFilosofos(evento) {

    const cuerpo = $("tabla-filosofos");

    cuerpo.replaceChildren();

    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const fila = document.createElement("tr");

        const valores = [
            `Filósofo ${i}`,
            evento.estados[i],
            evento.comidas[i]
        ];

        valores.forEach((valor) => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.append(celda);
        });

        cuerpo.append(fila);
    }
}


// =====================================================
// 8. TABLA DE ESTADOS DE LOS TENEDORES
// =====================================================

function tablaTenedores(evento) {

    const cuerpo = $("tabla-tenedores");

    cuerpo.replaceChildren();


    for (let i = 0; i < TOTAL_FILOSOFOS; i++) {

        const fila = document.createElement("tr");

        const propietario = evento.tenedores[i];

        const disponible = propietario === null;

        const valores = [
            `Tenedor ${i}`,
            disponible ? "Libre" : "Ocupado",
            nombrePropietario(propietario)
        ];


        valores.forEach((valor) => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.append(celda);
        });

        cuerpo.append(fila);
    }
}


// =====================================================
// 9. REGISTRO DE EVENTOS
// =====================================================

function mostrarRegistro() {

    const cuerpo = $("registro-filosofos");

    cuerpo.replaceChildren();

    const fragmento = document.createDocumentFragment();


    // Muestra únicamente los eventos ya ejecutados.
    const eventosVisibles = simulacion.eventos.slice(
        0,
        indice + 1
    );


    eventosVisibles.forEach((evento) => {

        const fila = document.createElement("tr");

        const valores = [
            evento.paso,
            evento.actor,
            evento.accion,
            evento.mensaje
        ];


        valores.forEach((valor) => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.append(celda);
        });

        fragmento.append(fila);
    });


    cuerpo.append(fragmento);


    // Desplaza el registro hacia el último evento.
    const registro = document.querySelector(
        "#simulacion-filosofos .registro-concurrencia"
    );

    if (registro) {
        registro.scrollTop = registro.scrollHeight;
    }
}


// =====================================================
// 10. MOSTRAR EL EVENTO ACTUAL
// =====================================================

function mostrarEvento() {

    if (!simulacion) {
        return;
    }

    const evento = simulacion.eventos[indice];

    const total = simulacion.eventos.length;


    // -----------------------------------------------
    // Estadísticas generales.
    // -----------------------------------------------

    const comidasCompletadas = evento.comidas.reduce(
        (suma, cantidad) => suma + cantidad,
        0
    );

    const tenedoresLibres = evento.tenedores.filter(
        (propietario) => propietario === null
    ).length;


    $("total-comidas").textContent =
        comidasCompletadas;

    $("tenedores-libres").textContent =
        tenedoresLibres;

    $("evento-filosofos").textContent =
        `${indice + 1}/${total}`;


    // -----------------------------------------------
    // Barra de progreso.
    // -----------------------------------------------

    const porcentaje = Math.round(
        ((indice + 1) / total) * 100
    );

    $("barra-filosofos").style.width =
        `${porcentaje}%`;


    // -----------------------------------------------
    // Actualización visual.
    // -----------------------------------------------

    actualizarFilosofos(evento);

    actualizarTenedores(evento);

    tablaFilosofos(evento);

    tablaTenedores(evento);

    mostrarRegistro();


    // -----------------------------------------------
    // Descripción de la operación actual.
    // -----------------------------------------------

    $("mensaje-filosofos").textContent =
        evento.mensaje;


    // -----------------------------------------------
    // Alerta de interbloqueo.
    // -----------------------------------------------

    const hayDeadlock = evento.accion === "deadlock";

    $("alerta-deadlock").hidden = !hayDeadlock;


    // -----------------------------------------------
    // Estado de reproducción.
    // -----------------------------------------------

    const finalizado = indice === total - 1;

    if (finalizado) {

        detener();

        $("estado-filosofos").textContent =
            hayDeadlock ? "Interbloqueo" : "Finalizada";

    } else if (estaReproduciendo) {

        $("estado-filosofos").textContent =
            "Reproduciendo";

    } else if (indice === 0) {

        $("estado-filosofos").textContent =
            "Preparada";

    } else {

        $("estado-filosofos").textContent =
            "En pausa";
    }
}


// =====================================================
// 11. AVANZAR AL SIGUIENTE EVENTO
// =====================================================

function avanzar() {

    if (!simulacion) {
        return;
    }

    const ultimo = simulacion.eventos.length - 1;

    if (indice < ultimo) {

        indice++;

        mostrarEvento();
    }
}


// =====================================================
// 12. REPRODUCCIÓN AUTOMÁTICA
// =====================================================

function reproducir() {

    if (!simulacion || estaReproduciendo) {
        return;
    }

    const ultimo = simulacion.eventos.length - 1;

    if (indice >= ultimo) {
        return;
    }


    estaReproduciendo = true;

    $("estado-filosofos").textContent = "Reproduciendo";


    function ciclo() {

        if (!estaReproduciendo) {
            return;
        }

        avanzar();

        if (indice < ultimo) {

            const velocidad = Number(
                $("velocidad-filosofos").value
            );

            temporizador = setTimeout(
                ciclo,
                velocidad
            );

        } else {

            detener();
        }
    }


    const velocidad = Number(
        $("velocidad-filosofos").value
    );

    temporizador = setTimeout(ciclo, velocidad);
}


// =====================================================
// 13. PAUSAR, AVANZAR Y REINICIAR
// =====================================================

function pausar() {

    detener();

    mostrarEvento();
}


function siguientePaso() {

    detener();

    avanzar();

    // Actualiza el indicador de reproducción.
    mostrarEvento();
}


function reiniciar() {

    if (!simulacion) {
        return;
    }

    detener();

    indice = 0;

    mostrarEvento();
}


// =====================================================
// 14. EVENTOS DE LOS BOTONES HTML
// =====================================================

// Preparar simulación.
$("preparar-filosofos").addEventListener(
    "click",
    prepararSimulacion
);

// Reproducción automática.
$("reproducir-filosofos").addEventListener(
    "click",
    reproducir
);

// Pausar simulación.
$("pausar-filosofos").addEventListener(
    "click",
    pausar
);

// Avanzar un evento.
$("paso-filosofos").addEventListener(
    "click",
    siguientePaso
);

// Volver al evento inicial.
$("reiniciar-filosofos").addEventListener(
    "click",
    reiniciar
);
