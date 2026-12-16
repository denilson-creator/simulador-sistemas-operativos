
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
        const total = Number(memoriaTotal.value);
        const so = Number(memoriaSO.value);
        const disponible = total - so;

        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 50) {
            mostrarError(
                "error-configuracion",
                "La cantidad de particiones debe estar entre 1 y 50."
            );
            return;
        }

        if (!Number.isInteger(disponible) || disponible < cantidad) {
            mostrarError(
                "error-configuracion",
                "La memoria disponible debe permitir al menos 1 KB por partición."
            );
            return;
        }

        ocultarError("error-configuracion");
        listaParticiones.innerHTML = "";

        const base = Math.floor(disponible / cantidad);
        const sobrante = disponible % cantidad;

        for (let i = 0; i < cantidad; i++) {

            // El sobrante se suma a la última partición para que
            // la distribución coincida exactamente con la memoria disponible.
            const valor = valores
                ? (valores[i] ?? base + (i === cantidad - 1 ? sobrante : 0))
                : base + (i === cantidad - 1 ? sobrante : 0);

            const div = document.createElement("div");
            div.className = "particion-campo";

            const label = document.createElement("label");
            label.textContent = `Partición ${i + 1} · Tamaño (KB)`;

            const input = document.createElement("input");
            input.type = "number";
            input.min = "1";
            input.step = "1";
            input.className = "particion-input";
            input.dataset.particion = i;
            input.value = valor;
            input.setAttribute("aria-label", `Tamaño de la partición ${i + 1} en KB`);
            input.addEventListener("input", actualizarResumenParticiones);

            div.append(label, input);
            listaParticiones.appendChild(div);
        }

        actualizarResumenParticiones();
    }

    function obtenerParticiones() {
        return [...listaParticiones.querySelectorAll("input")]
            .map(input => Number(input.value));
    }

    function actualizarResumenParticiones() {
        const total = Number(memoriaTotal.value);
        const so = Number(memoriaSO.value);
        const disponible = total - so;
        const particiones = obtenerParticiones();
        const distribuido = particiones.reduce((suma, valor) => suma + (Number.isFinite(valor) ? valor : 0), 0);
        const restante = disponible - distribuido;
        const valido = particiones.length > 0 &&
            particiones.every(valor => Number.isInteger(valor) && valor > 0) &&
            distribuido === disponible;

        $("particiones-disponible").textContent = `${disponible >= 0 ? disponible : 0} KB`;
        $("particiones-distribuido").textContent = `${distribuido} KB`;
        $("particiones-restante").textContent = `${restante} KB`;

        const resumen = $("resumen-particiones");
        const estado = $("estado-particiones");
        resumen.classList.toggle("distribucion-valida", valido);
        resumen.classList.toggle("distribucion-invalida", !valido);
        estado.classList.toggle("correcto", valido);
        estado.classList.toggle("incorrecto", !valido);
        estado.textContent = valido
            ? "La distribución coincide con la memoria disponible."
            : restante > 0
                ? `Faltan distribuir ${restante} KB para completar la memoria disponible.`
                : restante < 0
                    ? `La distribución supera la memoria disponible en ${Math.abs(restante)} KB.`
                    : "Verifica que todos los tamaños sean números enteros positivos.";
    }

    function actualizarModalidad() {
        $("config-particiones").hidden =
            modalidad.value !== "fija";
    }

    function actualizarDescripcionAlgoritmo() {
        const descripciones = {
            FIRST_FIT: "Asigna el primer espacio libre que tenga capacidad suficiente.",
            BEST_FIT: "Asigna el espacio libre más pequeño que pueda contener el proceso.",
            WORST_FIT: "Asigna el espacio libre de mayor tamaño disponible.",
            NEXT_FIT: "Continúa la búsqueda desde la posición posterior a la última asignación; al llegar al final, vuelve al inicio."
        };

        const descripcion = $("descripcion-algoritmo");
        if (descripcion) {
            descripcion.textContent = descripciones[algoritmo.value] || "";
        }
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
                valor: proceso.permanencia ?? proceso.duracion ?? 5,
                tipo: "number",
                clase: "permanencia",
                ancho: 150
            }
        ];

        campos.forEach(campo => {

            const td = document.createElement("td");
            const input = document.createElement("input");

            input.type = campo.tipo;
            input.value = campo.valor;
            input.className = campo.clase;
            if (campo.clase === "permanencia") {
                input.title = "Unidades de tiempo que el proceso permanecerá en memoria antes de liberar su espacio.";
                input.setAttribute("aria-label", `Tiempo de permanencia en memoria del proceso ${pid}`);
            }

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
                permanencia: 5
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
                permanencia: Number(fila.querySelector(".permanencia").value)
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
        actualizarDescripcionAlgoritmo();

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
                { pid: "P1", llegada: 0, tamano: 80, permanencia: 5 },
                { pid: "P2", llegada: 1, tamano: 100, permanencia: 4 },
                { pid: "P3", llegada: 2, tamano: 150, permanencia: 6 },
                { pid: "P4", llegada: 3, tamano: 60, permanencia: 3 }
            ]
        },

        fragmentacion: {
            memoriaTotal: 512,
            memoriaSO: 64,
            modalidad: "dinamica",
            procesos: [
                { pid: "P1", llegada: 0, tamano: 100, permanencia: 2 },
                { pid: "P2", llegada: 0, tamano: 100, permanencia: 8 },
                { pid: "P3", llegada: 0, tamano: 100, permanencia: 2 },
                { pid: "P4", llegada: 0, tamano: 100, permanencia: 8 },
                { pid: "P5", llegada: 3, tamano: 150, permanencia: 3 },
                { pid: "P6", llegada: 4, tamano: 100, permanencia: 4 }
            ]
        },

        taller: {
            memoriaTotal: 40,
            memoriaSO: 10,
            modalidad: "fija",
            particiones: [4, 10, 16],
            procesos: [
                { pid: "P1", llegada: 0, tamano: 4, permanencia: 3 },
                { pid: "P2", llegada: 1, tamano: 7, permanencia: 4 },
                { pid: "P3", llegada: 2, tamano: 12, permanencia: 5 },
                { pid: "P4", llegada: 3, tamano: 3, permanencia: 2 },
                { pid: "P5", llegada: 4, tamano: 9, permanencia: 4 },
                { pid: "P6", llegada: 5, tamano: 15, permanencia: 3 }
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

        if (modalidad.value === "fija") {
            const particiones = obtenerParticiones();
            const sumaParticiones = particiones.reduce((suma, valor) => suma + valor, 0);
            const disponible = total - so;

            if (
                particiones.length === 0 ||
                particiones.some(valor => !Number.isInteger(valor) || valor <= 0) ||
                sumaParticiones !== disponible
            ) {
                actualizarResumenParticiones();
                mostrarError(
                    "error-configuracion",
                    `La suma de las particiones debe ser exactamente ${disponible} KB y todos los tamaños deben ser enteros positivos.`
                );
                return;
            }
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

        const total = Number(resultado.memoria_total);

        // La altura real del gráfico permite decidir qué etiquetas caben
        // dentro de cada bloque sin deformar la proporción de la memoria.
        const alturaReferencia = memoriaGrafica.clientHeight || 560;

        const fragment = document.createDocumentFragment();

        snapshot.bloques.forEach(bloque => {

            const elemento = document.createElement("div");
            const tamanoBloque = Number(bloque.tamano) || 0;
            const alturaEstimada = total > 0
                ? (tamanoBloque / total) * alturaReferencia
                : 0;

            elemento.className = "bloque-memoria";
            elemento.style.flex = `${tamanoBloque} 1 0px`;
            elemento.style.minHeight = "0";
            elemento.style.boxSizing = "border-box";

            // En bloques pequeños se compactan u ocultan las etiquetas.
            // El tamaño relativo de cada bloque siempre se conserva.
            if (alturaEstimada < 54) {
                elemento.classList.add("bloque-compacto");
            }

            if (alturaEstimada < 28) {
                elemento.classList.add("bloque-muy-compacto");
            }

            const direccionFinal = Number(bloque.fin) - 1;
            const rangoDirecciones = `${bloque.inicio}–${direccionFinal}`;

            if (bloque.tipo === "so" || bloque.tipo === "libre") {

                const esSistema = bloque.tipo === "so";
                elemento.classList.add(esSistema ? "bloque-so" : "bloque-libre");

                const etiqueta = document.createElement("div");
                etiqueta.className = "bloque-etiqueta";
                etiqueta.textContent = esSistema
                    ? "SISTEMA OPERATIVO"
                    : "ESPACIO LIBRE";

                const subtitulo = document.createElement("small");
                subtitulo.className = "bloque-subtitulo";
                subtitulo.textContent = `${tamanoBloque} KB · Dir. ${rangoDirecciones}`;

                elemento.append(etiqueta, subtitulo);
                elemento.title = `${esSistema ? "Sistema operativo" : "Espacio libre"}: ${tamanoBloque} KB. Direcciones ${rangoDirecciones}.`;

                const detalle = document.createElement("div");
                detalle.className = "detalle-bloque";
                detalle.textContent = `${esSistema ? "Sistema operativo" : "Espacio libre"}: ${tamanoBloque} KB. Direcciones ${rangoDirecciones}.`;
                detalleBloques.appendChild(detalle);

            } else {

                const color = colorProceso(bloque.pid);
                const solicitado = Number(bloque.solicitado ?? tamanoBloque);
                const reservado = tamanoBloque;
                const noUtilizado = Math.max(0, reservado - solicitado);

                const numeroParticion = bloque.numero_particion ?? (
                    Number.isInteger(bloque.particion)
                        ? bloque.particion + 1
                        : null
                );

                elemento.classList.add("bloque-proceso");
                elemento.style.borderColor = color;

                // Encabezado del proceso y número de partición en modalidad fija.
                const encabezado = document.createElement("div");
                encabezado.className = "bloque-titulo";
                encabezado.textContent = numeroParticion
                    ? `${bloque.pid} · Partición ${numeroParticion}`
                    : `PROCESO ${bloque.pid}`;
                encabezado.style.backgroundColor = color;
                elemento.appendChild(encabezado);

                // Las franjas representan la memoria solicitada y la reservada
                // que queda sin utilizar (fragmentación interna).
                const segmentos = document.createElement("div");
                segmentos.className = "bloque-segmentos";

                // Altura disponible para las franjas después del encabezado.
                const altoEncabezado = alturaEstimada < 28
                    ? 0
                    : alturaEstimada < 54
                        ? 18
                        : 22;

                const alturaSegmentos = Math.max(
                    0,
                    alturaEstimada - altoEncabezado
                );

                const alturaSolicitada = reservado > 0
                    ? alturaSegmentos * (solicitado / reservado)
                    : 0;

                const alturaNoUtilizado = reservado > 0
                    ? alturaSegmentos * (noUtilizado / reservado)
                    : 0;

                // FRANJA CELESTE: memoria solicitada por el proceso.
                const segmentoSolicitado = document.createElement("div");
                segmentoSolicitado.className = "segmento-solicitado";
                segmentoSolicitado.style.flex = `${solicitado} 1 0px`;
                segmentoSolicitado.title = `${bloque.pid}: ${solicitado} KB de memoria solicitada.`;

                if (alturaSolicitada >= 19) {
                    segmentoSolicitado.textContent = `${solicitado} KB solicitados`;
                }

                segmentos.appendChild(segmentoSolicitado);

                // FRANJA NARANJA: espacio reservado pero no utilizado.
                if (noUtilizado > 0) {
                    const segmentoNoUtilizado = document.createElement("div");
                    segmentoNoUtilizado.className = "segmento-no-utilizado";
                    segmentoNoUtilizado.style.flex = `${noUtilizado} 1 0px`;
                    segmentoNoUtilizado.title = `${noUtilizado} KB reservados pero no utilizados (fragmentación interna).`;

                    if (alturaNoUtilizado >= 19) {
                        segmentoNoUtilizado.textContent = `${noUtilizado} KB no utilizados`;
                    }

                    segmentos.appendChild(segmentoNoUtilizado);
                }

                elemento.appendChild(segmentos);

                // La información completa se conserva en el panel de detalles
                // y en el tooltip, evitando una franja blanca que comprima el gráfico.
                let textoDetalle = `${bloque.pid}`;

                if (numeroParticion) {
                    textoDetalle += ` · Partición ${numeroParticion}`;
                }

                textoDetalle += `: solicitado ${solicitado} KB; reservado ${reservado} KB. Direcciones ${rangoDirecciones}.`;

                if (noUtilizado > 0) {
                    textoDetalle += ` Fragmentación interna: ${noUtilizado} KB.`;
                }

                const detalle = document.createElement("div");
                detalle.className = "detalle-bloque";
                detalle.style.borderLeftColor = color;
                detalle.textContent = textoDetalle;
                detalleBloques.appendChild(detalle);

                elemento.title = textoDetalle;
            }

            fragment.appendChild(elemento);

        });

        memoriaGrafica.appendChild(fragment);

        // Las marcas representan límites de memoria; los bloques muestran
        // direcciones inclusivas para mantener el mismo formato en toda la vista.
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

        $("utilizacion-maxima").textContent =
            `${resultado.utilizacion_maxima}%`;

        $("memoria-ocupada-maxima").textContent =
            `${resultado.memoria_ocupada_maxima} KB en el punto máximo · sobre memoria disponible para procesos`;

        actualizarTablaEstados(snapshot);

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

    function actualizarTablaEstados(snapshot) {
        const cuerpo = $("estados-procesos");
        cuerpo.innerHTML = "";

        (snapshot.estados_procesos || []).forEach(proceso => {
            const fila = document.createElement("tr");
            const celdaProceso = document.createElement("td");
            const celdaEstado = document.createElement("td");
            const etiqueta = document.createElement("span");

            celdaProceso.textContent = proceso.pid;
            etiqueta.className = `estado-proceso estado-${proceso.estado.toLowerCase().replaceAll(" ", "-")}`;
            etiqueta.textContent = proceso.estado;
            celdaEstado.appendChild(etiqueta);
            fila.append(celdaProceso, celdaEstado);
            cuerpo.appendChild(fila);
        });
    }

    // =================================================
    // 9. MOSTRAR INSTANTE
    // =================================================

    function mostrarInstante(estadoForzado = null) {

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
                : (estadoForzado || (reproduciendo ? "En ejecución" : "Preparada"));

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
                        <th>Permanencia en memoria (unidades)</th>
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
                    <td>${p.permanencia}</td>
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
                    <small>Tiempo total de simulación</small>
                    <strong>${resultado.tiempo_total} unidades</strong>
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

    function avanzar(pasoManual = false) {

        if (!resultado) return;

        if (instante < resultado.snapshots.length - 1) {
            instante++;
            mostrarInstante(pasoManual ? "Pausada · paso a paso" : null);
        } else {
            detener();
        }

    }

    function pausar() {
        detener();
        if (resultado && instante < resultado.snapshots.length - 1) {
            $("estado-simulacion").textContent = "Pausada";
        }
    }

    function reproducir() {

        if (!resultado || reproduciendo) return;

        if (instante >= resultado.snapshots.length - 1) {
            instante = 0;
            mostrarInstante("Preparada");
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
    algoritmo.addEventListener("change", actualizarDescripcionAlgoritmo);
    actualizarDescripcionAlgoritmo();

    cantidadParticiones.addEventListener("change", () => {
        generarParticiones();
    });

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
        pausar
    );

    $("siguiente-memoria").addEventListener(
        "click",
        () => {
            detener();
            avanzar(true);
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

    generarParticiones();

    generarFilas(6);

    actualizarModalidad();

    console.log("Gestión de memoria inicializada correctamente.");

});
