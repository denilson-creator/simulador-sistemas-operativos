
/*
    SIMULADOR DE SISTEMAS OPERATIVOS
    Archivo: lectores_escritores.js

    Problema: Lectores - Escritores

    Python calcula los eventos de sincronización.
    JavaScript muestra los resultados en HTML.
*/


// =====================================================
// 1. VARIABLES PRINCIPALES
// =====================================================

// Obtiene un elemento HTML mediante su identificador.
const $ = (id) => document.getElementById(id);

// Datos calculados por Python.
let simulacion = null;

// Evento que se muestra actualmente.
let indice = 0;

// Temporizador de reproducción automática.
let temporizador = null;

// Indica si la simulación está reproduciéndose.
let reproduciendo = false;


// =====================================================
// 2. FUNCIONES GENERALES
// =====================================================

// Muestra los errores de configuración.
function mostrarError(mensaje) {

    $("error-lectores").textContent = mensaje;
    $("error-lectores").hidden = !mensaje;
}


// Detiene la reproducción.
function detener() {

    if (temporizador !== null) {
        clearTimeout(temporizador);
        temporizador = null;
    }

    reproduciendo = false;
}


// =====================================================
// 3. CONEXIÓN CON PYTHON MEDIANTE FLASK
// =====================================================

async function prepararSimulacion() {

    detener();
    mostrarError("");

    // Lee la configuración del formulario.
    const lectores = Number($("cantidad-lectores").value);

    const escritores = Number(
        $("cantidad-escritores").value
    );

    const prioridad = $("prioridad-acceso").value;


    // Validación de lectores.
    if (
        !Number.isInteger(lectores) ||
        lectores < 1 ||
        lectores > 10
    ) {
        mostrarError(
            "La cantidad de lectores debe estar entre 1 y 10."
        );
        return;
    }


    // Validación de escritores.
    if (
        !Number.isInteger(escritores) ||
        escritores < 1 ||
        escritores > 10
    ) {
        mostrarError(
            "La cantidad de escritores debe estar entre 1 y 10."
        );
        return;
    }


    try {

        // Solicita la simulación al servidor Python.
        const respuesta = await fetch(
            "/api/lectores-escritores",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    lectores: lectores,
                    escritores: escritores,
                    prioridad: prioridad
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

        if (
            !Array.isArray(datos.eventos) ||
            datos.eventos.length === 0
        ) {
            throw new Error(
                "Python no devolvió eventos válidos."
            );
        }


        // Guarda los resultados recibidos.
        simulacion = datos;

        // Regresa al evento inicial.
        indice = 0;

        // Construye las tarjetas de cada proceso.
        construirProcesos();

        // Muestra el panel de simulación.
        $("simulacion-lectores").hidden = false;

        // Dibuja el estado inicial.
        mostrarEvento();

        // Desplaza la página hacia la simulación.
        $("simulacion-lectores").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (excepcion) {

        mostrarError(excepcion.message);
    }
}


// =====================================================
// 4. CREAR LAS TARJETAS DE LOS PROCESOS
// =====================================================

function construirProcesos() {

    const contenedorLectores = $("lectores-visual");
    const contenedorEscritores = $("escritores-visual");

    // Elimina las tarjetas de la simulación anterior.
    contenedorLectores.replaceChildren();
    contenedorEscritores.replaceChildren();


    simulacion.solicitudes.forEach((proceso) => {

        const tarjeta = document.createElement("div");

        tarjeta.id = `proceso-${proceso.pid}`;
        tarjeta.className = "proceso-acceso";

        // Estado inicial.
        tarjeta.dataset.estado = "pendiente";


        // Identificador del proceso.
        const nombre = document.createElement("strong");
        nombre.textContent = proceso.pid;


        // Estado que cambiará durante la simulación.
        const estado = document.createElement("span");
        estado.textContent = "Pendiente";


        tarjeta.append(nombre, estado);


        // Coloca cada proceso en su grupo.
        if (proceso.tipo === "lector") {

            contenedorLectores.append(tarjeta);

        } else {

            contenedorEscritores.append(tarjeta);
        }
    });
}


// =====================================================
// 5. ACTUALIZAR LOS ESTADOS DE LOS PROCESOS
// =====================================================

function actualizarProcesos(evento) {

    simulacion.solicitudes.forEach((proceso) => {

        const tarjeta = $(`proceso-${proceso.pid}`);

        const pid = proceso.pid;

        let estado = "pendiente";
        let descripcion = "Pendiente";


        // Comprueba si el proceso ya terminó.
        if (evento.finalizados.includes(pid)) {

            estado = "finalizado";
            descripcion = "Finalizado";

        // Comprueba si el lector está leyendo.
        } else if (evento.lectores_activos.includes(pid)) {

            estado = "leyendo";
            descripcion = "Leyendo";

        // Comprueba si el escritor está escribiendo.
        } else if (evento.escritor_activo === pid) {

            estado = "escribiendo";
            descripcion = "Escribiendo";

        // Comprueba si está en alguna cola de espera.
        } else if (
            evento.lectores_espera.includes(pid) ||
            evento.escritores_espera.includes(pid)
        ) {

            estado = "esperando";
            descripcion = "Esperando";
        }


        // Cambia el color mediante CSS.
        tarjeta.dataset.estado = estado;

        // Actualiza la descripción.
        tarjeta.querySelector("span").textContent =
            descripcion;


        // Destaca al proceso del evento actual.
        const esActual = evento.actor === pid;

        tarjeta.classList.toggle(
            "actual",
            esActual
        );


        // Información adicional al colocar el cursor.
        tarjeta.title =
            `Proceso: ${pid}\n` +
            `Llegada: ${proceso.llegada}\n` +
            `Duración: ${proceso.duracion}\n` +
            `Estado: ${descripcion}`;
    });
}


// =====================================================
// 6. ACTUALIZAR LA BASE DE DATOS
// =====================================================

function actualizarBaseDatos(evento) {

    const base = document.querySelector(
        ".base-compartida"
    );

    const estadoBase = $("estado-base");

    const cantidadLectores =
        evento.lectores_activos.length;


    // Caso 1: un escritor utiliza la base de datos.
    if (evento.escritor_activo !== null) {

        base.dataset.estado = "escritura";

        estadoBase.textContent =
            `Escritura exclusiva: ${evento.escritor_activo}`;

    // Caso 2: uno o más lectores utilizan el recurso.
    } else if (cantidadLectores > 0) {

        base.dataset.estado = "lectura";

        estadoBase.textContent =
            `${cantidadLectores} lector(es) activo(s)`;

    // Caso 3: ningún proceso utiliza el recurso.
    } else {

        base.dataset.estado = "libre";

        estadoBase.textContent = "Disponible";
    }


    // Muestra la versión actual de los datos.
    $("version-visual").textContent = evento.version;
}


// =====================================================
// 7. ACTUALIZAR LAS COLAS DE ESPERA
// =====================================================

function dibujarCola(idContenedor, procesos) {

    const contenedor = $(idContenedor);

    contenedor.replaceChildren();


    // Si nadie espera, muestra un mensaje.
    if (procesos.length === 0) {

        contenedor.textContent = "Sin procesos en espera";
        return;
    }


    // Crea un elemento para cada proceso en espera.
    procesos.forEach((pid) => {

        const elemento = document.createElement("span");

        elemento.className = "cola-elemento";
        elemento.textContent = pid;

        contenedor.append(elemento);
    });
}


function actualizarColas(evento) {

    dibujarCola(
        "cola-lectores",
        evento.lectores_espera
    );

    dibujarCola(
        "cola-escritores",
        evento.escritores_espera
    );
}


// =====================================================
// 8. REGISTRO DE EVENTOS
// =====================================================

function mostrarRegistro() {

    const cuerpo = $("registro-lectores");

    cuerpo.replaceChildren();

    const fragmento = document.createDocumentFragment();


    // Muestra los eventos hasta el paso actual.
    const eventosVisibles = simulacion.eventos.slice(
        0,
        indice + 1
    );


    eventosVisibles.forEach((evento) => {

        const fila = document.createElement("tr");

        const valores = [
            evento.paso,
            evento.tiempo,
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


    // Mantiene visible el último evento del registro.
    const registro = document.querySelector(
        "#simulacion-lectores .registro-concurrencia"
    );

    if (registro) {
        registro.scrollTop = registro.scrollHeight;
    }
}


// =====================================================
// 9. MOSTRAR EL EVENTO ACTUAL
// =====================================================

function mostrarEvento() {

    if (!simulacion) {
        return;
    }

    const evento = simulacion.eventos[indice];
    const total = simulacion.eventos.length;


    // Actualiza los indicadores generales.
    $("tiempo-lectores").textContent = evento.tiempo;

    $("lecturas-completadas").textContent =
        evento.lecturas;

    $("escrituras-completadas").textContent =
        evento.escrituras;

    $("version-datos").textContent = evento.version;

    $("evento-lectores").textContent =
        `${indice + 1}/${total}`;


    // Calcula el porcentaje de eventos reproducidos.
    const porcentaje = Math.round(
        ((indice + 1) / total) * 100
    );

    $("barra-lectores").style.width =
        `${porcentaje}%`;


    // Actualiza los elementos gráficos.
    actualizarProcesos(evento);
    actualizarBaseDatos(evento);
    actualizarColas(evento);
    mostrarRegistro();


    // Explica qué está ocurriendo.
    $("mensaje-lectores").textContent = evento.mensaje;


    // Controla el indicador de reproducción.
    const finalizado = indice === total - 1;

    if (finalizado) {

        detener();
        $("estado-lectores").textContent = "Finalizada";

    } else if (reproduciendo) {

        $("estado-lectores").textContent = "Reproduciendo";

    } else if (indice === 0) {

        $("estado-lectores").textContent = "Preparada";

    } else {

        $("estado-lectores").textContent = "En pausa";
    }
}


// =====================================================
// 10. CONTROLES DE REPRODUCCIÓN
// =====================================================

// Avanza al siguiente evento.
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


// Inicia la reproducción automática.
function reproducir() {

    if (!simulacion || reproduciendo) {
        return;
    }

    const ultimo = simulacion.eventos.length - 1;

    if (indice >= ultimo) {
        return;
    }

    reproduciendo = true;

    $("estado-lectores").textContent = "Reproduciendo";


    function ciclo() {

        if (!reproduciendo) {
            return;
        }

        avanzar();

        if (indice < ultimo) {

            const velocidad = Number(
                $("velocidad-lectores").value
            );

            temporizador = setTimeout(ciclo, velocidad);

        } else {

            detener();
        }
    }


    const velocidad = Number(
        $("velocidad-lectores").value
    );

    temporizador = setTimeout(ciclo, velocidad);
}


// Detiene temporalmente la simulación.
function pausar() {

    detener();

    mostrarEvento();
}


// Ejecuta un solo evento.
function siguientePaso() {

    detener();

    avanzar();
}


// Vuelve al estado inicial.
function reiniciar() {

    if (!simulacion) {
        return;
    }

    detener();

    indice = 0;

    mostrarEvento();
}


// =====================================================
// 11. EVENTOS DE LOS BOTONES HTML
// =====================================================

$("preparar-lectores").addEventListener(
    "click",
    prepararSimulacion
);

$("reproducir-lectores").addEventListener(
    "click",
    reproducir
);

$("pausar-lectores").addEventListener(
    "click",
    pausar
);

$("paso-lectores").addEventListener(
    "click",
    siguientePaso
);

$("reiniciar-lectores").addEventListener(
    "click",
    reiniciar
);
