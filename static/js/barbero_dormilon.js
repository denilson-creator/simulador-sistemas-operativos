
// =====================================================
// 1. VARIABLES PRINCIPALES
// =====================================================

const $ = (id) => document.getElementById(id);

let simulacion = null;
let indice = 0;
let temporizador = null;
let reproduciendo = false;


// =====================================================
// 2. FUNCIONES GENERALES
// =====================================================

function mostrarError(mensaje) {
    const error = $("error-barbero");

    error.textContent = mensaje;
    error.hidden = !mensaje;
}


// Detiene la reproducción automática.
function detener() {
    if (temporizador !== null) {
        clearTimeout(temporizador);
        temporizador = null;
    }

    reproduciendo = false;
}


// =====================================================
// 3. PREPARAR LA SIMULACIÓN DESDE FLASK
// =====================================================

async function prepararSimulacion() {
    detener();
    mostrarError("");

    const sillas = Number($("cantidad-sillas").value);
    const clientes = Number($("cantidad-clientes").value);
    const duracion = Number($("duracion-corte").value);
    const llegada = $("tipo-llegada").value;

    // Validar la configuración.
    if (!Number.isInteger(sillas) || sillas < 0 || sillas > 10) {
        mostrarError("Las sillas deben estar entre 0 y 10.");
        return;
    }

    if (!Number.isInteger(clientes) || clientes < 1 || clientes > 30) {
        mostrarError("Los clientes deben estar entre 1 y 30.");
        return;
    }

    if (!Number.isInteger(duracion) || duracion < 1 || duracion > 10) {
        mostrarError("La duración debe estar entre 1 y 10.");
        return;
    }

    try {
        // Enviar los parámetros al algoritmo Python.
        const respuesta = await fetch("/api/barbero-dormilon", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sillas,
                clientes,
                duracion,
                llegada
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.error || "No se pudo preparar la simulación."
            );
        }

        if (!Array.isArray(datos.eventos) || datos.eventos.length === 0) {
            throw new Error("Python no devolvió eventos válidos.");
        }

        simulacion = datos;
        indice = 0;

        // Crear las sillas y tarjetas de clientes.
        construirBarberia();

        // Mostrar los elementos de la simulación.
        $("simulacion-barbero").hidden = false;

        mostrarEvento();

        $("simulacion-barbero").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        mostrarError(error.message);
    }
}


// =====================================================
// 4. CREAR LAS SILLAS Y TARJETAS
// =====================================================

function construirBarberia() {
    const sala = $("sillas-barbero");
    const lista = $("clientes-barbero");

    // Limpiar la simulación anterior.
    sala.replaceChildren();
    lista.replaceChildren();

    // Crear las sillas de espera.
    for (let i = 0; i < simulacion.sillas; i++) {
        const silla = document.createElement("div");

        silla.className = "silla-espera";
        silla.id = `silla-${i}`;
        silla.dataset.ocupada = "false";

        const icono = document.createElement("div");
        icono.className = "icono-silla";
        icono.textContent = "🪑";

        const nombre = document.createElement("strong");
        nombre.textContent = `Silla ${i + 1}`;

        const ocupante = document.createElement("span");
        ocupante.textContent = "Libre";

        silla.append(icono, nombre, ocupante);
        sala.append(silla);
    }

    // Caso especial: barbería sin sillas.
    if (simulacion.sillas === 0) {
        sala.textContent = "Esta barbería no tiene sillas de espera.";
    }

    // Crear las tarjetas de los clientes.
    simulacion.solicitudes.forEach((cliente) => {
        const tarjeta = document.createElement("div");

        tarjeta.className = "cliente-barbero";
        tarjeta.id = `cliente-${cliente.pid}`;
        tarjeta.dataset.estado = "Pendiente";

        const nombre = document.createElement("strong");
        nombre.textContent = cliente.pid;

        const estado = document.createElement("span");
        estado.textContent = "Pendiente";

        tarjeta.append(nombre, estado);
        lista.append(tarjeta);
    });
}


// =====================================================
// 5. ACTUALIZAR EL BARBERO Y EL SILLÓN
// =====================================================

function actualizarBarbero(evento) {
    const barbero = $("barbero-visual");
    const sillon = $("sillon-barbero");

    // Cambiar el color del barbero según su estado.
    barbero.dataset.estado = evento.barbero;
    $("estado-barbero").textContent = evento.barbero;

    // Comprobar si el sillón de corte está ocupado.
    const ocupado = evento.cliente_actual !== null;

    sillon.dataset.ocupado = String(ocupado);

    $("cliente-en-corte").textContent = ocupado
        ? `Cliente ${evento.cliente_actual}`
        : "Libre";
}


// =====================================================
// 6. ACTUALIZAR LAS SILLAS DE ESPERA
// =====================================================

function actualizarSillas(evento) {
    for (let i = 0; i < simulacion.sillas; i++) {
        const silla = $(`silla-${i}`);

        // La cola FIFO indica quién ocupa cada silla.
        const cliente = evento.cola[i] || null;

        silla.dataset.ocupada = String(cliente !== null);

        silla.querySelector("span").textContent =
            cliente || "Libre";
    }
}


// =====================================================
// 7. ACTUALIZAR LOS CLIENTES
// =====================================================

function actualizarClientes(evento) {
    simulacion.solicitudes.forEach((cliente) => {
        const tarjeta = $(`cliente-${cliente.pid}`);

        const estado = evento.estados_clientes[cliente.pid];

        // El CSS asigna un color distinto a cada estado.
        tarjeta.dataset.estado = estado;

        tarjeta.querySelector("span").textContent = estado;

        // Resaltar al cliente involucrado en el evento.
        tarjeta.classList.toggle(
            "actual",
            evento.actor === cliente.pid
        );

        tarjeta.title =
            `Cliente: ${cliente.pid}\n` +
            `Llegada: ${cliente.llegada}\n` +
            `Estado: ${estado}`;
    });
}


// =====================================================
// 8. MOSTRAR LOS CLIENTES RETIRADOS
// =====================================================

function actualizarRetirados(evento) {
    const contenedor = $("clientes-retirados");

    contenedor.replaceChildren();

    if (evento.retirados.length === 0) {
        contenedor.textContent = "Sin clientes retirados.";
        return;
    }

    evento.retirados.forEach((pid) => {
        const tarjeta = document.createElement("span");

        tarjeta.className = "cliente-retirado";
        tarjeta.textContent = pid;

        contenedor.append(tarjeta);
    });
}


// =====================================================
// 9. REGISTRO DE EVENTOS
// =====================================================

function mostrarRegistro() {
    const cuerpo = $("registro-barbero");

    cuerpo.replaceChildren();

    const fragmento = document.createDocumentFragment();

    // Mostrar solo los eventos que ya se reprodujeron.
    const eventos = simulacion.eventos.slice(0, indice + 1);

    eventos.forEach((evento) => {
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

    // Mantener visible el evento más reciente.
    const registro = document.querySelector(
        "#simulacion-barbero .registro-concurrencia"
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

    // Indicadores generales.
    $("tiempo-barbero").textContent = evento.tiempo;
    $("total-atendidos").textContent = evento.atendidos.length;
    $("total-retirados").textContent = evento.retirados.length;
    $("sillas-ocupadas").textContent =
        `${evento.sillas_ocupadas}/${simulacion.sillas}`;

    $("evento-barbero").textContent =
        `${indice + 1}/${total}`;

    // Barra de progreso.
    const porcentaje = ((indice + 1) / total) * 100;

    $("barra-barbero").style.width = `${porcentaje}%`;

    // Actualizar todas las zonas de la barbería.
    actualizarBarbero(evento);
    actualizarSillas(evento);
    actualizarClientes(evento);
    actualizarRetirados(evento);
    mostrarRegistro();

    // Explicación de lo que está ocurriendo.
    $("mensaje-barbero").textContent = evento.mensaje;

    // Mostrar el estado de reproducción.
    if (indice === total - 1) {
        detener();
        $("estado-simulacion-barbero").textContent = "Finalizada";

    } else if (reproduciendo) {
        $("estado-simulacion-barbero").textContent = "Reproduciendo";

    } else if (indice === 0) {
        $("estado-simulacion-barbero").textContent = "Preparada";

    } else {
        $("estado-simulacion-barbero").textContent = "En pausa";
    }
}


// =====================================================
// 11. CONTROLES DE REPRODUCCIÓN
// =====================================================

function avanzar() {
    if (!simulacion) {
        return;
    }

    if (indice < simulacion.eventos.length - 1) {
        indice++;
        mostrarEvento();
    }
}


function reproducir() {
    if (!simulacion || reproduciendo) {
        return;
    }

    if (indice >= simulacion.eventos.length - 1) {
        return;
    }

    reproduciendo = true;

    $("estado-simulacion-barbero").textContent = "Reproduciendo";

    function ciclo() {
        if (!reproduciendo) {
            return;
        }

        avanzar();

        if (indice < simulacion.eventos.length - 1) {
            const velocidad = Number(
                $("velocidad-barbero").value
            );

            temporizador = setTimeout(ciclo, velocidad);

        } else {
            detener();
        }
    }

    const velocidad = Number($("velocidad-barbero").value);

    temporizador = setTimeout(ciclo, velocidad);
}


function pausar() {
    detener();
    mostrarEvento();
}


function siguientePaso() {
    detener();
    avanzar();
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
// 12. CONECTAR LOS BOTONES HTML
// =====================================================

$("preparar-barbero").addEventListener(
    "click",
    prepararSimulacion
);

$("reproducir-barbero").addEventListener(
    "click",
    reproducir
);

$("pausar-barbero").addEventListener(
    "click",
    pausar
);

$("paso-barbero").addEventListener(
    "click",
    siguientePaso
);

$("reiniciar-barbero").addEventListener(
    "click",
    reiniciar
);
