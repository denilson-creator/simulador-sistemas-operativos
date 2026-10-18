
(() => {
    "use strict";

    // ==========================================
    // 1. VARIABLES Y FUNCIONES GENERALES
    // ==========================================

    const $ = (id) => document.getElementById(id);

    const fumadores = ["F1", "F2", "F3"];

    let simulacion = null;
    let indice = 0;
    let temporizador = null;
    let reproduciendo = false;


    function mostrarError(mensaje) {
        $("error-fumadores").textContent = mensaje;
        $("error-fumadores").hidden = !mensaje;
    }


    function detener() {
        if (temporizador !== null) {
            clearTimeout(temporizador);
            temporizador = null;
        }

        reproduciendo = false;
    }


    // ==========================================
    // 2. SOLICITAR LA SIMULACIÓN A FLASK
    // ==========================================

    async function prepararSimulacion() {
        detener();
        mostrarError("");

        const rondas = Number($("cantidad-rondas").value);
        const duracion = Number(
            $("duracion-fumadores").value
        );
        const modo = $("modo-fumadores").value;

        if (!Number.isInteger(rondas) ||
            rondas < 1 || rondas > 30) {

            mostrarError(
                "Las rondas deben estar entre 1 y 30."
            );
            return;
        }

        if (!Number.isInteger(duracion) ||
            duracion < 1 || duracion > 10) {

            mostrarError(
                "La duración debe estar entre 1 y 10."
            );
            return;
        }

        const boton = $("preparar-fumadores");
        boton.disabled = true;

        try {
            const respuesta = await fetch("/api/fumadores", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    rondas,
                    duracion,
                    modo
                })
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error ||
                    "No se pudo preparar la simulación."
                );
            }

            if (!Array.isArray(datos.eventos) ||
                datos.eventos.length === 0) {

                throw new Error(
                    "Python no devolvió eventos válidos."
                );
            }

            simulacion = datos;
            indice = 0;

            $("simulacion-fumadores").hidden = false;

            mostrarEvento();

            $("simulacion-fumadores").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {
            mostrarError(error.message);

        } finally {
            boton.disabled = false;
        }
    }


    // ==========================================
    // 3. ACTUALIZAR LOS TRES FUMADORES
    // ==========================================

    function actualizarFumadores(evento) {
        fumadores.forEach((pid) => {
            const tarjeta = $(`fumador-${pid}`);
            const estado = evento.estados[pid];

            // Estado calculado desde Python.
            tarjeta.dataset.estado = estado;

            // Resalta al fumador del evento actual.
            tarjeta.classList.toggle(
                "actual",
                evento.actor === pid
            );

            // Estado y cantidad de operaciones.
            $(`estado-${pid}`).textContent = estado;

            $(`cantidad-${pid}`).textContent =
                evento.cantidades[pid];
        });
    }


    // ==========================================
    // 4. ACTUALIZAR LA MESA COMPARTIDA
    // ==========================================

    function actualizarMesa(evento) {
        const mesa = $("mesa-fumadores");
        const contenedor = $("ingredientes-mesa");

        contenedor.replaceChildren();

        const ocupada = evento.mesa.length > 0;

        mesa.dataset.ocupada = String(ocupada);

        if (!ocupada) {
            const mensaje = document.createElement("span");

            mensaje.className = "mesa-vacia";
            mensaje.textContent = "Mesa vacía";

            contenedor.append(mensaje);

            $("estado-mesa-fumadores").textContent =
                "Sin ingredientes disponibles";

            return;
        }

        // Muestra cada ingrediente con su color.
        evento.mesa.forEach((ingrediente) => {
            const elemento = document.createElement("span");

            elemento.className = "ingrediente-mesa";
            elemento.dataset.recurso = ingrediente;
            elemento.textContent = ingrediente;

            contenedor.append(elemento);
        });

        $("estado-mesa-fumadores").textContent =
            `Ingredientes disponibles: ${evento.mesa.join(" + ")}`;
    }


    // ==========================================
    // 5. ACTUALIZAR EL AGENTE
    // ==========================================

    function actualizarAgente(evento) {
        const agente = $("agente-fumadores");

        agente.dataset.estado = evento.agente;

        $("estado-agente").textContent = evento.agente;
    }


    // ==========================================
    // 6. REGISTRO DE EVENTOS
    // ==========================================

    function actualizarRegistro() {
        const cuerpo = $("registro-fumadores");

        cuerpo.replaceChildren();

        const fragmento = document.createDocumentFragment();

        // Registra solo los eventos ya reproducidos.
        const visibles = simulacion.eventos.slice(
            0,
            indice + 1
        );

        visibles.forEach((evento) => {
            const fila = document.createElement("tr");

            const valores = [
                evento.paso,
                evento.tiempo,
                evento.ronda,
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

        const registro = document.querySelector(
            "#simulacion-fumadores .registro-concurrencia"
        );

        if (registro) {
            registro.scrollTop = registro.scrollHeight;
        }
    }


    // ==========================================
    // 7. MOSTRAR EL EVENTO ACTUAL
    // ==========================================

    function mostrarEvento() {
        if (!simulacion) {
            return;
        }

        const evento = simulacion.eventos[indice];
        const total = simulacion.eventos.length;

        // Indicadores principales.
        $("tiempo-fumadores").textContent = evento.tiempo;

        $("ronda-actual").textContent =
            `${evento.ronda}/${simulacion.rondas}`;

        $("total-operaciones").textContent =
            evento.total_completadas;

        $("evento-fumadores").textContent =
            `${indice + 1}/${total}`;

        // Barra de avance.
        const porcentaje = ((indice + 1) / total) * 100;

        $("barra-fumadores").style.width =
            `${porcentaje}%`;

        // Actualiza el escenario completo.
        actualizarFumadores(evento);
        actualizarMesa(evento);
        actualizarAgente(evento);
        actualizarRegistro();

        // Explica la operación actual.
        $("mensaje-fumadores").textContent = evento.mensaje;

        // Estado de la reproducción.
        if (indice === total - 1) {
            detener();

            $("estado-simulacion-fumadores").textContent =
                "Finalizada";

        } else if (reproduciendo) {

            $("estado-simulacion-fumadores").textContent =
                "Reproduciendo";

        } else if (indice === 0) {

            $("estado-simulacion-fumadores").textContent =
                "Preparada";

        } else {

            $("estado-simulacion-fumadores").textContent =
                "En pausa";
        }
    }


    // ==========================================
    // 8. CONTROLES DE REPRODUCCIÓN
    // ==========================================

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

        $("estado-simulacion-fumadores").textContent =
            "Reproduciendo";

        function ciclo() {
            if (!reproduciendo) {
                return;
            }

            avanzar();

            if (indice < simulacion.eventos.length - 1) {
                const velocidad = Number(
                    $("velocidad-fumadores").value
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
            $("velocidad-fumadores").value
        );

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


    // ==========================================
    // 9. CONEXIÓN CON LOS BOTONES DEL HTML
    // ==========================================

    $("preparar-fumadores").addEventListener(
        "click",
        prepararSimulacion
    );

    $("reproducir-fumadores").addEventListener(
        "click",
        reproducir
    );

    $("pausar-fumadores").addEventListener(
        "click",
        pausar
    );

    $("paso-fumadores").addEventListener(
        "click",
        siguientePaso
    );

    $("reiniciar-fumadores").addEventListener(
        "click",
        reiniciar
    );

})();
