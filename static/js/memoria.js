
/* =====================================================
   SO-SIMULADOR - GESTIÓN DE MEMORIA
   Interfaz, configuración y animación
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    // =================================================
    // 1. ELEMENTOS DEL DOM
    // =================================================

    const $ = id => document.getElementById(id);

    const memoriaTotal = $("memoria-total");
    const memoriaSO = $("memoria-so");
    const modalidad = $("modalidad");
    const algoritmo = $("algoritmo");

    const cantidadParticiones = $("cantidad-particiones");
    const listaParticiones = $("lista-particiones");

    const cantidadProcesos = $("cantidad-procesos");
    const filasProcesos = $("filas-procesos");

    const panelSimulacion = $("panel-simulacion");

    const memoriaGrafica = $("memoria-grafica");
    const detalleBloques = $("detalle-bloques");
    const escalaMemoria = $("escala-memoria");

    const tablaEventos = $("tabla-eventos");
    const resultadosMemoria = $("resultados-memoria");

    // =================================================
    // 2. ESTADO
    // =================================================

    let resultado = null;
    let instante = 0;
    let intervalo = null;
    let reproduciendo = false;

    const colores = [
        "#3989D8",
        "#22A06B",
        "#E5A13B",
        "#8964B5",
        "#D45D79",
        "#159A9C",
        "#64748B",
        "#C06C84",
        "#4776A8",
        "#A07855",
        "#628B45",
        "#9874A8"
    ];

    function colorProceso(pid) {
        let numero = 0;

        for (let i = 0; i < pid.length; i++) {
            numero += pid.charCodeAt(i);
        }

        return colores[numero % colores.length];
    }

    function mostrarError(id, mensaje) {
        const elemento = $(id);
        elemento.textContent = mensaje;
        elemento.hidden = false;
    }

    function ocultarError(id) {
        const elemento = $(id);
        elemento.textContent = "";
        elemento.hidden = true;
    }

    // =================================================
    // 3. GENERAR PARTICIONES
    // =================================================

    function generarParticiones(valores = null) {

        const cantidad = Number(cantidadParticiones.value);

        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 50) {
            mostrarError(
                "error-configuracion",
                "La cantidad de particiones debe estar entre 1 y 50."
            );
            return;
        }

        ocultarError("error-configuracion");
        listaParticiones.innerHTML = "";

        for (let i = 0; i < cantidad; i++) {

            const valor = valores
                ? valores[i]
                : Math.floor(
                    (Number(memoriaTotal.value) - Number(memoriaSO.value))
                    / cantidad
                );

            const div = document.createElement("div");
            div.className = "particion-campo";

            const label = document.createElement("label");
            label.textContent = `Partición ${i + 1} (KB)`;

            const input = document.createElement("input");
            input.type = "number";
            input.min = "1";
            input.className = "particion-input";
            input.dataset.particion = i;
            input.value = valor;

            div.append(label, input);
            listaParticiones.appendChild(div);
        }
    }

    function obtenerParticiones() {
        return [...listaParticiones.querySelectorAll("input")]
            .map(input => Number(input.value));
    }

    function actualizarModalidad() {
        $("config-particiones").hidden =
            modalidad.value !== "fija";
    }

    // =================================================
    // 4. GENERAR FILAS DE PROCESOS
    // =================================================

    function agregarFila(proceso = {}) {

        const fila = document.createElement("tr");

        const pid = proceso.pid || `P${filasProcesos.children.length + 1}`;

        const campos = [
            {
                valor: pid,
                tipo: "text",
                clase: "pid",
                ancho: 65
            },
            {
                valor: proceso.llegada ?? 0,
                tipo: "number",
                clase: "llegada",
                ancho: 75
            },
            {
                valor: proceso.tamano ?? 64,
                tipo: "number",
                clase: "tamano",
                ancho: 90
            },
            {
                valor: proceso.duracion ?? 5,
                tipo: "number",
                clase: "duracion",
                ancho: 75
            }
        ];

        campos.forEach(campo => {

            const td = document.createElement("td");
            const input = document.createElement("input");

            input.type = campo.tipo;
            input.value = campo.valor;
            input.className = campo.clase;

            if (campo.tipo === "number") {
                input.min = campo.clase === "llegada" ? "0" : "1";
            }

            input.style.width = `${campo.ancho}px`;

            td.appendChild(input);
            fila.appendChild(td);
        });

        const tdEliminar = document.createElement("td");
        const boton = document.createElement("button");

        boton.type = "button";
        boton.textContent = "Eliminar";
        boton.addEventListener("click", () => {
            fila.remove();
            cantidadProcesos.value = filasProcesos.children.length;
        });

        tdEliminar.appendChild(boton);
        fila.appendChild(tdEliminar);

        filasProcesos.appendChild(fila);

        cantidadProcesos.value = filasProcesos.children.length;
    }

    function generarFilas(cantidad) {

        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
            mostrarError(
                "error-procesos",
                "Debes ingresar entre 1 y 100 procesos."
            );
            return;
        }

        ocultarError("error-procesos");
        filasProcesos.innerHTML = "";

        for (let i = 0; i < cantidad; i++) {
            agregarFila({
                pid: `P${i + 1}`,
                llegada: i,
                tamano: 64,
                duracion: 5
            });
        }
    }

    function obtenerProcesos() {

        const procesos = [];

        [...filasProcesos.children].forEach(fila => {

            procesos.push({
                pid: fila.querySelector(".pid").value.trim(),
                llegada: Number(fila.querySelector(".llegada").value),
                tamano: Number(fila.querySelector(".tamano").value),
                duracion: Number(fila.querySelector(".duracion").value)
            });

        });

        return procesos;
    }

    // =================================================
    // 5. EJEMPLOS PRECARGADOS
    // =================================================

    function cargarEjemplo(configuracion) {

        detener();

        memoriaTotal.value = configuracion.memoriaTotal;
        memoriaSO.value = configuracion.memoriaSO;

        modalidad.value = configuracion.modalidad;
        algoritmo.value = configuracion.algoritmo || "FIRST_FIT";

        actualizarModalidad();

        if (configuracion.modalidad === "fija") {

            cantidadParticiones.value = configuracion.particiones.length;

            generarParticiones(configuracion.particiones);

        }

        filasProcesos.innerHTML = "";

        configuracion.procesos.forEach(proceso => {
            agregarFila(proceso);
        });

        cantidadProcesos.value = configuracion.procesos.length;

        ocultarError("error-configuracion");
        ocultarError("error-procesos");

        panelSimulacion.hidden = true;
    }

    const ejemplos = {

        basico: {
            memoriaTotal: 512,
            memoriaSO: 64,
            modalidad: "fija",
            particiones: [128, 128, 192],
            procesos: [
                { pid: "P1", llegada: 0, tamano: 80, duracion: 5 },
                { pid: "P2", llegada: 1, tamano: 100, duracion: 4 },
                { pid: "P3", llegada: 2, tamano: 150, duracion: 6 },
                { pid: "P4", llegada: 3, tamano: 60, duracion: 3 }
            ]
        },

        fragmentacion: {
            memoriaTotal: 512,
            memoriaSO: 64,
            modalidad: "dinamica",
            procesos: [
                { pid: "P1", llegada: 0, tamano: 100, duracion: 2 },
                { pid: "P2", llegada: 0, tamano: 100, duracion: 8 },
                { pid: "P3", llegada: 0, tamano: 100, duracion: 2 },
                { pid: "P4", llegada: 0, tamano: 100, duracion: 8 },
                { pid: "P5", llegada: 3, tamano: 150, duracion: 3 },
                { pid: "P6", llegada: 4, tamano: 100, duracion: 4 }
            ]
        },

        taller: {
            memoriaTotal: 40,
            memoriaSO: 10,
            modalidad: "fija",
            particiones: [4, 10, 16],
            procesos: [
                { pid: "P1", llegada: 0, tamano: 4, duracion: 3 },
                { pid: "P2", llegada: 1, tamano: 7, duracion: 4 },
                { pid: "P3", llegada: 2, tamano: 12, duracion: 5 },
                { pid: "P4", llegada: 3, tamano: 3, duracion: 2 },
                { pid: "P5", llegada: 4, tamano: 9, duracion: 4 },
                { pid: "P6", llegada: 5, tamano: 15, duracion: 3 }
            ]
        }

    };

    // =================================================
    // 6. VALIDAR Y PREPARAR SIMULACIÓN
    // =================================================

    async function prepararSimulacion() {

        detener();

        ocultarError("error-configuracion");
        ocultarError("error-procesos");

        const total = Number(memoriaTotal.value);
        const so = Number(memoriaSO.value);

        if (
            !Number.isInteger(total) ||
            !Number.isInteger(so) ||
            total <= so ||
            so < 1
        ) {
            mostrarError(
                "error-configuracion",
                "La memoria total debe ser mayor que la memoria del SO."
            );
            return;
        }

        const procesos = obtenerProcesos();

        if (procesos.length === 0) {
            mostrarError(
                "error-procesos",
                "Agrega al menos un proceso."
            );
            return;
        }

        const datos = {
            memoria_total: total,
            memoria_so: so,
            modalidad: modalidad.value,
            algoritmo: algoritmo.value,
            planificacion: "FCFS",
            particiones: modalidad.value === "fija"
                ? obtenerParticiones()
                : null,
            procesos: procesos
        };

        try {

            const respuesta = await fetch("/api/memoria", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(datos)
            });

            const json = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(json.error || "No se pudo ejecutar la simulación.");
            }

            resultado = json;
            instante = 0;

            panelSimulacion.hidden = false;

            mostrarResultadosFinales();
            dibujarEventos();
            mostrarInstante();

            $("estado-simulacion").textContent = "Preparada";

            panelSimulacion.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            mostrarError(
                "error-procesos",
                error.message
            );

        }
    }

    // =================================================
    // 7. DIBUJAR LA MEMORIA
    // =================================================

    function dibujarMemoria(snapshot) {

        memoriaGrafica.innerHTML = "";
        detalleBloques.innerHTML = "";
        escalaMemoria.innerHTML = "";

        const total = resultado.memoria_total;

        const fragment = document.createDocumentFragment();

        snapshot.bloques.forEach(bloque => {

            const elemento = document.createElement("div");

            elemento.className = "bloque-memoria";

            const porcentaje = bloque.tamano / total * 100;

            elemento.style.flex = `${bloque.tamano} 1 0px`;
            elemento.style.minHeight = "0";
            elemento.style.boxSizing = "border-box";

            if (bloque.tipo === "so") {

                elemento.classList.add("bloque-so");
                elemento.textContent = "SISTEMA OPERATIVO";

            } else if (bloque.tipo === "libre") {

                elemento.classList.add("bloque-libre");
                elemento.textContent = "ESPACIO LIBRE";

            } else {

                elemento.style.backgroundColor = colorProceso(bloque.pid);
                elemento.textContent = `PROCESO ${bloque.pid}`;

            }

            const subtitulo = document.createElement("small");

            subtitulo.textContent =
                `${bloque.tamano} KB | ${bloque.inicio} - ${bloque.fin}`;

            elemento.appendChild(subtitulo);

            if (
                bloque.tipo === "proceso" &&
                bloque.fragmentacion_interna > 0
            ) {

                const frag = document.createElement("div");

                frag.className = "bloque-fragmentacion";

                frag.style.width = "100%";
                frag.style.boxSizing = "border-box";

                frag.textContent =
                    `Fragmentación interna: ${bloque.fragmentacion_interna} KB`;

                elemento.appendChild(frag);

            }

            fragment.appendChild(elemento);

            // Detalle textual de cada bloque.
            const detalle = document.createElement("div");
            detalle.className = "detalle-bloque";

            if (bloque.tipo === "proceso") {

                detalle.style.borderLeftColor = colorProceso(bloque.pid);

                detalle.textContent =
                    `${bloque.pid}: solicitado ${bloque.solicitado} KB, ` +
                    `asignado ${bloque.tamano} KB. ` +
                    `Direcciones ${bloque.inicio} - ${bloque.fin - 1}.`;

                if (bloque.fragmentacion_interna > 0) {
                    detalle.textContent +=
                        ` Fragmentación interna: ${bloque.fragmentacion_interna} KB.`;
                }

            } else {

                detalle.textContent =
                    `${bloque.tipo === "so" ? "Sistema operativo" : "Espacio libre"}: ` +
                    `${bloque.tamano} KB. ` +
                    `Direcciones ${bloque.inicio} - ${bloque.fin - 1}.`;

            }

            detalleBloques.appendChild(detalle);

        });

        memoriaGrafica.appendChild(fragment);

        // Escala de direcciones.
        const marcas = [
            0,
            Math.round(total * 0.25),
            Math.round(total * 0.50),
            Math.round(total * 0.75),
            total
        ];

        marcas.forEach(marca => {

            const span = document.createElement("span");
            span.textContent = `${marca} KB`;

            escalaMemoria.appendChild(span);

        });

    }

    // =================================================
    // 8. ACTUALIZAR INDICADORES
    // =================================================

    function actualizarIndicadores(snapshot) {

        $("tiempo-actual").textContent = snapshot.tiempo;

        $("memoria-ocupada").textContent =
            `${snapshot.ocupado} KB`;

        $("memoria-libre").textContent =
            `${snapshot.libre} KB`;

        $("fragmentacion-interna").textContent =
            `${snapshot.fragmentacion_interna} KB`;

        $("fragmentacion-externa").textContent =
            `${snapshot.fragmentacion_externa} KB`;

        $("porcentaje-interna").textContent =
            `${snapshot.porcentaje_interna}%`;

        $("porcentaje-externa").textContent =
            `${snapshot.porcentaje_externa}%`;

        $("porcentaje-ocupado").textContent =
            `${snapshot.porcentaje_ocupado}%`;

        $("porcentaje-libre").textContent =
            `${snapshot.porcentaje_libre}%`;

        const disponible = resultado.memoria_disponible;

        const porcentajeOcupado =
            snapshot.ocupado / disponible * 100;

        const porcentajeLibre =
            snapshot.libre / disponible * 100;

        $("barra-ocupada").style.width =
            `${porcentajeOcupado}%`;

        $("barra-libre").style.width =
            `${porcentajeLibre}%`;

        $("procesos-activos").textContent =
            snapshot.procesos_en_memoria.length;

        // Procesos en memoria.
        $("cola-memoria").innerHTML = "";

        snapshot.procesos_en_memoria.forEach(pid => {

            const chip = document.createElement("span");

            chip.className = "proceso-chip";
            chip.style.backgroundColor = colorProceso(pid);
            chip.style.color = "white";
            chip.textContent = pid;

            $("cola-memoria").appendChild(chip);

        });

        // Procesos esperando.
        $("cola-espera").innerHTML = "";

        snapshot.procesos_esperando.forEach(pid => {

            const chip = document.createElement("span");

            chip.className = "proceso-chip";
            chip.textContent = pid;

            $("cola-espera").appendChild(chip);

        });

        if (snapshot.procesos_en_memoria.length === 0) {
            $("cola-memoria").textContent = "Ninguno";
        }

        if (snapshot.procesos_esperando.length === 0) {
            $("cola-espera").textContent = "Ninguno";
        }

    }

    // =================================================
    // 9. MOSTRAR INSTANTE
    // =================================================

    function mostrarInstante() {

        if (!resultado) return;

        const snapshots = resultado.snapshots;

        instante = Math.max(
            0,
            Math.min(instante, snapshots.length - 1)
        );

        const snapshot = snapshots[instante];

        dibujarMemoria(snapshot);
        actualizarIndicadores(snapshot);

        $("estado-simulacion").textContent =
            instante === snapshots.length - 1
                ? "Finalizada"
                : "En ejecución";

        // Actualizar eventos hasta el instante actual.
        const eventosActuales = resultado.eventos.filter(
            evento => evento.tiempo <= snapshot.tiempo
        );

        tablaEventos.innerHTML = "";

        eventosActuales.forEach(evento => {

            const fila = document.createElement("tr");

            const valores = [
                evento.tiempo,
                evento.pid || "-",
                evento.tipo,
                evento.mensaje
            ];

            valores.forEach(valor => {

                const td = document.createElement("td");
                td.textContent = valor;

                fila.appendChild(td);

            });

            tablaEventos.appendChild(fila);

        });

        if (instante === snapshots.length - 1) {
            detener();
            $("estado-simulacion").textContent = "Finalizada";
        }

    }

    // =================================================
    // 10. TABLA DE EVENTOS
    // =================================================

    function dibujarEventos() {
        tablaEventos.innerHTML = "";
    }

    // =================================================
    // 11. RESULTADOS FINALES
    // =================================================

    function mostrarResultadosFinales() {

        const procesos = resultado.procesos;

        let html = `
            <table>
                <thead>
                    <tr>
                        <th>Proceso</th>
                        <th>Llegada</th>
                        <th>Tamaño</th>
                        <th>Estancia</th>
                        <th>Inicio</th>
                        <th>Finalización</th>
                        <th>Espera</th>
                        <th>Retorno</th>
                    </tr>
                </thead>
                <tbody>
        `;

        procesos.forEach(p => {

            html += `
                <tr>
                    <td>${escaparHTML(p.pid)}</td>
                    <td>${p.llegada}</td>
                    <td>${p.tamano} KB</td>
                    <td>${p.duracion}</td>
                    <td>${p.inicio ?? "No asignado"}</td>
                    <td>${p.fin ?? "No asignado"}</td>
                    <td>${p.espera ?? "-"}</td>
                    <td>${p.retorno ?? "-"}</td>
                </tr>
            `;

        });

        html += `
                </tbody>
            </table>

            <div class="metricas metricas-memoria">
                <div>
                    <small>Espera promedio</small>
                    <strong>${resultado.promedio_espera}</strong>
                </div>
                <div>
                    <small>Retorno promedio</small>
                    <strong>${resultado.promedio_retorno}</strong>
                </div>
                <div>
                    <small>Duración de simulación</small>
                    <strong>${resultado.tiempo_total}</strong>
                </div>
            </div>
        `;

        resultadosMemoria.innerHTML = html;

    }

    function escaparHTML(texto) {
        return String(texto).replace(/[&<>"']/g, caracter => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[caracter]);
    }

    // =================================================
    // 12. REPRODUCCIÓN
    // =================================================

    function detener() {

        if (intervalo !== null) {
            clearInterval(intervalo);
            intervalo = null;
        }

        reproduciendo = false;

    }

    function avanzar() {

        if (!resultado) return;

        if (instante < resultado.snapshots.length - 1) {

            instante++;
            mostrarInstante();

        } else {

            detener();

        }

    }

    function reproducir() {

        if (!resultado || reproduciendo) return;

        if (instante >= resultado.snapshots.length - 1) {
            instante = 0;
            mostrarInstante();
        }

        reproduciendo = true;

        $("estado-simulacion").textContent = "En ejecución";

        const velocidad = Number($("velocidad-memoria").value);

        intervalo = setInterval(() => {
            avanzar();
        }, velocidad);

    }

    // =================================================
    // 13. REINICIAR
    // =================================================

    function reiniciar() {

        detener();

        if (!resultado) return;

        instante = 0;

        mostrarInstante();

        $("estado-simulacion").textContent = "Reiniciada";

    }

    // =================================================
    // 14. EVENTOS DE LOS BOTONES
    // =================================================

    $("generar-particiones").addEventListener("click", () => {
        generarParticiones();
    });

    $("generar-procesos").addEventListener("click", () => {
        generarFilas(Number(cantidadProcesos.value));
    });

    $("agregar-proceso").addEventListener("click", () => {
        agregarFila();
    });

    modalidad.addEventListener("change", actualizarModalidad);

    memoriaTotal.addEventListener("change", () => {
        if (modalidad.value === "fija") {
            generarParticiones();
        }
    });

    memoriaSO.addEventListener("change", () => {
        if (modalidad.value === "fija") {
            generarParticiones();
        }
    });

    $("ejemplo-basico").addEventListener("click", () => {
        cargarEjemplo(ejemplos.basico);
    });

    $("ejemplo-fragmentacion").addEventListener("click", () => {
        cargarEjemplo(ejemplos.fragmentacion);
    });

    $("ejemplo-taller").addEventListener("click", () => {
        cargarEjemplo(ejemplos.taller);
    });

    $("preparar-simulacion").addEventListener(
        "click",
        prepararSimulacion
    );

    $("iniciar-memoria").addEventListener(
        "click",
        reproducir
    );

    $("pausar-memoria").addEventListener(
        "click",
        detener
    );

    $("siguiente-memoria").addEventListener(
        "click",
        () => {
            detener();
            avanzar();
        }
    );

    $("reiniciar-memoria").addEventListener(
        "click",
        reiniciar
    );

    $("velocidad-memoria").addEventListener(
        "change",
        () => {

            if (reproduciendo) {
                detener();
                reproducir();
            }

        }
    );

    // =================================================
    // 15. INICIALIZACIÓN
    // =================================================

    generarParticiones([256, 256, 384]);

    generarFilas(6);

    actualizarModalidad();

    console.log("Gestión de memoria inicializada correctamente.");

});
