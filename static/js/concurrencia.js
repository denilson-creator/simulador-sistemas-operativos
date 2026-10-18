
/*
    SIMULADOR DE SISTEMAS OPERATIVOS
    Archivo: concurrencia.js
    Problema: Productor - Consumidor

    Función:
    Mostrar gráficamente los eventos generados
    por Python y controlar su reproducción.
*/


// ==============================================
// 1. VARIABLES PRINCIPALES
// ==============================================

// Permite buscar elementos HTML por su ID.
const $ = (id) => document.getElementById(id);

// Almacena los resultados enviados por Python.
let simulacion = null;

// Índice del evento que se está mostrando.
let indice = 0;

// Temporizador para la reproducción automática.
let temporizador = null;
// Elemento visual que está desplazándose.
let cajaVoladora = null;

// Animación que controla su movimiento.
let movimientoActual = null;

// ==============================================
// 2. FUNCIONES GENERALES
// ==============================================

// Muestra u oculta un mensaje de error.
function mostrarError(mensaje) {

    $("error-concurrencia").textContent = mensaje;

    $("error-concurrencia").hidden = !mensaje;
}


// Detiene la reproducción automática.
function detener() {

    if (temporizador !== null) {

        clearTimeout(temporizador);

        temporizador = null;
    }
}


// ==============================================
// 3. CONEXIÓN CON PYTHON MEDIANTE FLASK
// ==============================================

async function prepararSimulacion() {

    detener();
    mostrarError("");

    // Lee los datos ingresados en el formulario.
    const capacidad = Number($("capacidad").value);

    const cantidad = Number(
        $("cantidad-elementos").value
    );

    const orden = $("orden").value;


    // Comprueba los valores permitidos.
    if (
        !Number.isInteger(capacidad) ||
        capacidad < 1 ||
        capacidad > 20
    ) {

        mostrarError(
            "La capacidad debe estar entre 1 y 20."
        );

        return;
    }

    if (
        !Number.isInteger(cantidad) ||
        cantidad < 1 ||
        cantidad > 100
    ) {

        mostrarError(
            "La cantidad debe estar entre 1 y 100."
        );

        return;
    }


    try {

        // Envía los parámetros al servidor Flask.
        const respuesta = await fetch(
            "/api/productor-consumidor",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    capacidad: capacidad,
                    cantidad: cantidad,
                    orden: orden
                })
            }
        );


        // Recibe los eventos calculados por Python.
        const datos = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                datos.error ||
                "No fue posible preparar la simulación."
            );
        }

        // Guarda los resultados recibidos.
        simulacion = datos;

        // Regresa al primer evento.
        indice = 0;

        // Muestra el panel de simulación.
        $("simulacion-concurrencia").hidden = false;

        // Dibuja el estado inicial.
        mostrarEvento();

        // Lleva la pantalla hasta la simulación.
        $("simulacion-concurrencia").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (excepcion) {

        mostrarError(excepcion.message);
    }
}


// ==============================================
// 4. REPRESENTACIÓN VISUAL DEL BÚFER
// ==============================================

// Elimina una animación anterior si todavía existe.
function cancelarMovimiento() {

    if (movimientoActual !== null) {

        movimientoActual.cancel();
        movimientoActual = null;
    }

    if (cajaVoladora !== null) {

        cajaVoladora.remove();
        cajaVoladora = null;
    }
}


// Desplaza un elemento desde un punto hacia otro.
function animarMovimiento(evento, origenAnterior = null) {

    // Solo se animan las operaciones de transferencia.
    if (
        evento.accion !== "producir" &&
        evento.accion !== "consumir"
    ) {
        return;
    }

    let origen;
    let destino;


    if (evento.accion === "producir") {

        // La caja sale del productor.
        origen = document.querySelector(
            ".actor-productor .actor-icono"
        )?.getBoundingClientRect();

        // Llega a la última celda ocupada.
        const posicion = evento.buffer.length - 1;

        destino = $("buffer-visual")
            .children[posicion]
            ?.getBoundingClientRect();

    } else {

        // En consumo, el origen se capturó
        // antes de actualizar las celdas.
        origen = origenAnterior;

        // La caja llega al consumidor.
        destino = document.querySelector(
            ".actor-consumidor .actor-icono"
        )?.getBoundingClientRect();
    }


    if (!origen || !destino) {
        return;
    }


    // Crea la caja temporal.
    const caja = document.createElement("div");

    caja.className = "elemento-volador";
    caja.textContent = evento.elemento;

    // Ubicación inicial de la caja.
    const inicioX = origen.left + origen.width / 2;
    const inicioY = origen.top + origen.height / 2;

    caja.style.left = `${inicioX - 22}px`;
    caja.style.top = `${inicioY - 22}px`;

    document.body.append(caja);

    cajaVoladora = caja;


    // Calcula la distancia que debe recorrer.
    const finX = destino.left + destino.width / 2;
    const finY = destino.top + destino.height / 2;

    const distanciaX = finX - inicioX;
    const distanciaY = finY - inicioY;


    // Ajusta el movimiento a la velocidad seleccionada.
    const velocidad = Number(
        $("velocidad-concurrencia").value
    );

    const duracion = Math.max(
        160,
        Math.min(550, velocidad * 0.65)
    );


    // Ejecuta la animación visual.
    const animacion = caja.animate(
        [
            {
                transform: "translate(0px, 0px) scale(0.85)",
                opacity: 1
            },
            {
                transform:
                    `translate(${distanciaX}px, ${distanciaY}px) scale(1)`,
                opacity: 1
            }
        ],
        {
            duration: duracion,
            easing: "ease-in-out",
            fill: "forwards"
        }
    );

    movimientoActual = animacion;


    // Elimina la caja cuando llega a su destino.
    const finalizar = () => {

        caja.remove();

        if (cajaVoladora === caja) {
            cajaVoladora = null;
        }

        if (movimientoActual === animacion) {
            movimientoActual = null;
        }
    };

    animacion.finished.then(finalizar, finalizar);
}

function dibujarBuffer(evento) {

    const contenedor = $("buffer-visual");

    // Borra las celdas de la visualización anterior.
    contenedor.replaceChildren();


    // Crea una celda por cada espacio del búfer.
    for (let i = 0; i < simulacion.capacidad; i++) {

        const celda = document.createElement("div");

        celda.className = "buffer-celda";


        if (i < evento.buffer.length) {

            // Posición ocupada.
            celda.textContent = evento.buffer[i];

            celda.classList.add("ocupada");

        } else {

            // Posición disponible.
            celda.textContent = "Vacío";
        }


        // Destaca el elemento recién producido.
        if (
            evento.accion === "producir" &&
            evento.buffer[i] === evento.elemento
        ) {

            celda.classList.add("reciente");
        }

        contenedor.append(celda);
    }


    // Muestra cuántas posiciones están ocupadas.
    $("buffer-texto").textContent =
        `${evento.buffer.length} de ` +
        `${simulacion.capacidad} posiciones ocupadas`;
}


// ==============================================
// 5. ESTADOS DEL PRODUCTOR Y CONSUMIDOR
// ==============================================


function actualizarActores(evento) {

    const productor = $("estado-productor");
    const consumidor = $("estado-consumidor");

    const cajaProductor = document.querySelector(
        ".actor-productor"
    );

    const cajaConsumidor = document.querySelector(
        ".actor-consumidor"
    );


    // Reinicia los indicadores visuales.
    productor.textContent = "Esperando";
    consumidor.textContent = "Esperando";

    productor.classList.remove("activo", "bloqueado");
    consumidor.classList.remove("activo", "bloqueado");

    cajaProductor.classList.remove(
        "produciendo",
        "bloqueado"
    );

    cajaConsumidor.classList.remove(
        "consumiendo",
        "bloqueado"
    );


    // Estado del productor.
    if (evento.actor === "Productor") {

        if (evento.accion === "bloqueado") {

            productor.textContent = "Bloqueado";
            productor.classList.add("bloqueado");
            cajaProductor.classList.add("bloqueado");

        } else {

            productor.textContent = "Activo";
            productor.classList.add("activo");
            cajaProductor.classList.add("produciendo");
        }
    }


    // Estado del consumidor.
    if (evento.actor === "Consumidor") {

        if (evento.accion === "bloqueado") {

            consumidor.textContent = "Bloqueado";
            consumidor.classList.add("bloqueado");
            cajaConsumidor.classList.add("bloqueado");

        } else {

            consumidor.textContent = "Activo";
            consumidor.classList.add("activo");
            cajaConsumidor.classList.add("consumiendo");
        }
    }


    // Al finalizar, ambos quedan inactivos.
    if (evento.accion === "fin") {

        productor.textContent = "Finalizado";
        consumidor.textContent = "Finalizado";
    }
}



// ==============================================
// 6. REGISTRO DE EVENTOS
// ==============================================

function mostrarRegistro() {

    const cuerpo = $("registro-eventos");

    cuerpo.replaceChildren();


    // Solo muestra los eventos ya reproducidos.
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

        cuerpo.append(fila);
    });


    // Desplaza el registro hacia el último evento.
    const registro = document.querySelector(
        ".registro-concurrencia"
    );

    registro.scrollTop = registro.scrollHeight;
}


// ==============================================
// 7. ACTUALIZACIÓN COMPLETA DE LA INTERFAZ
// ==============================================

function mostrarEvento(animar = false) {

    if (!simulacion) {
        return;
    }


    // Obtiene el evento que corresponde al paso actual.
    const evento = simulacion.eventos[indice];

    const total = simulacion.eventos.length;


    // ------------------------------------------
    // Estadísticas generales
    // ------------------------------------------

    $("producidos").textContent = evento.producidos;

    $("consumidos").textContent = evento.consumidos;

    $("ocupacion").textContent =
        `${evento.buffer.length}/${simulacion.capacidad}`;

    $("evento-actual").textContent =
        `${indice + 1}/${total}`;


    // ------------------------------------------
    // Porcentaje de avance
    // ------------------------------------------

    const porcentaje = Math.round(
        ((indice + 1) / total) * 100
    );

    $("barra-concurrencia").style.width =
        `${porcentaje}%`;


    // ------------------------------------------
    // Valores de los semáforos
    // ------------------------------------------

    $("valor-mutex").textContent = evento.mutex;

    $("valor-vacios").textContent = evento.vacios;

    $("valor-llenos").textContent = evento.llenos;


    // ------------------------------------------
    // Descripción de la operación
    // ------------------------------------------

    $("mensaje-actual").textContent = evento.mensaje;


    // ------------------------------------------
    // Actualización de los componentes visuales
    // ------------------------------------------


    // ==========================================
    // ACTUALIZACIÓN VISUAL Y ANIMACIÓN
    // ==========================================

    // Elimina cualquier caja temporal anterior.
    cancelarMovimiento();

    // Antes de modificar el búfer, guardamos
    // la posición de la primera caja ocupada.
    let origenConsumo = null;

    if (animar && evento.accion === "consumir") {

        const primeraCelda = $("buffer-visual")
            .querySelector(".buffer-celda.ocupada");

        if (primeraCelda) {
            origenConsumo = primeraCelda.getBoundingClientRect();
        }
    }

    // Actualiza las posiciones del búfer.
    dibujarBuffer(evento);

    // Actualiza productor y consumidor.
    actualizarActores(evento);

    // Anima únicamente cuando avanzamos un evento.
    if (animar) {
        animarMovimiento(evento, origenConsumo);
    }

    // Actualiza el registro.
    mostrarRegistro();


    // ------------------------------------------
    // Estado de reproducción
    // ------------------------------------------

    if (indice === total - 1) {

        detener();

        $("estado-simulacion").textContent =
            "Finalizada";

    } else if (temporizador !== null) {

        $("estado-simulacion").textContent =
            "Reproduciendo";

    } else if (indice === 0) {

        $("estado-simulacion").textContent =
            "Preparada";

    } else {

        $("estado-simulacion").textContent =
            "En pausa";
    }
}


// ==============================================
// 8. AVANZAR UN EVENTO
// ==============================================

function avanzar() {

    if (!simulacion) {
        return;
    }

    const ultimo = simulacion.eventos.length - 1;

    if (indice < ultimo) {

        indice++;

        mostrarEvento(true);
    }
}


// ==============================================
// 9. REPRODUCCIÓN AUTOMÁTICA
// ==============================================

function reproducir() {

    if (!simulacion || temporizador !== null) {
        return;
    }

    const ultimo = simulacion.eventos.length - 1;

    if (indice >= ultimo) {
        return;
    }


    // Avanza automáticamente hasta el último evento.
    function ciclo() {

        avanzar();

        if (indice < ultimo) {

            const velocidad = Number(
                $("velocidad-concurrencia").value
            );

            temporizador = setTimeout(
                ciclo,
                velocidad
            );

        } else {

            temporizador = null;
        }
    }


    const velocidad = Number(
        $("velocidad-concurrencia").value
    );

    temporizador = setTimeout(ciclo, velocidad);

    $("estado-simulacion").textContent =
        "Reproduciendo";
}


// ==============================================
// 10. PAUSAR, AVANZAR Y REINICIAR
// ==============================================

function pausar() {

    detener();

    mostrarEvento();
}


function siguientePaso() {

    detener();

    avanzar();

}


function reiniciar() {

    if (!simulacion) {
        return;
    }

    detener();

    indice = 0;

    mostrarEvento();
}


// ==============================================
// 11. EVENTOS DE LOS BOTONES HTML
// ==============================================

// Preparar una nueva simulación.
$("preparar").addEventListener(
    "click",
    prepararSimulacion
);

// Iniciar la animación.
$("reproducir-concurrencia").addEventListener(
    "click",
    reproducir
);

// Pausar la animación.
$("pausar-concurrencia").addEventListener(
    "click",
    pausar
);

// Avanzar manualmente.
$("paso-concurrencia").addEventListener(
    "click",
    siguientePaso
);

// Volver al comienzo.
$("reiniciar-concurrencia").addEventListener(
    "click",
    reiniciar
);
