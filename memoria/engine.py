
"""
Motor de simulación de gestión de memoria.

Incluye:
- Particiones fijas y dinámicas.
- First Fit, Best Fit, Worst Fit y Next Fit.
- Planificación FCFS.
- Fragmentación interna y externa.
- Estados de memoria por unidad de tiempo.
- Liberación automática de procesos.
"""

MAX_PROCESOS = 100
MAX_TIEMPO = 100000

ALGORITMOS = ("FIRST_FIT", "BEST_FIT", "WORST_FIT", "NEXT_FIT")


def simular_memoria(
    procesos,
    modalidad="fija",
    memoria_total=40,
    memoria_so=10,
    particiones=None,
    algoritmo="FIRST_FIT"
):
    """
    Ejecuta una simulación de gestión de memoria.

    Cada proceso contiene:
        pid       : Identificador.
        llegada   : Tiempo de llegada.
        permanencia: Tiempo que el proceso permanece en memoria.
        duracion   : Clave antigua aceptada por compatibilidad.
        tamano    : Memoria solicitada en KB.
    """

    # ==========================================
    # 1. VALIDACIÓN DE LOS DATOS
    # ==========================================

    if not isinstance(procesos, list):
        raise ValueError("Los procesos deben enviarse en una lista.")

    if not 1 <= len(procesos) <= MAX_PROCESOS:
        raise ValueError("Introduce entre 1 y 100 procesos.")

    if modalidad not in ("fija", "dinamica"):
        raise ValueError("Modalidad no válida.")

    if algoritmo not in ALGORITMOS:
        raise ValueError("Algoritmo de asignación no válido.")

    if any(
        isinstance(v, bool) or not isinstance(v, int)
        for v in (memoria_total, memoria_so)
    ):
        raise ValueError("Los tamaños de memoria deben ser enteros.")

    if not (1 <= memoria_so < memoria_total <= 100000):
        raise ValueError("Configuración de memoria incorrecta.")

    memoria_disponible = memoria_total - memoria_so

    if modalidad == "fija":

        if not isinstance(particiones, list) or not particiones:
            raise ValueError("Debes definir las particiones.")

        if any(
            isinstance(p, bool) or not isinstance(p, int) or p <= 0
            for p in particiones
        ):
            raise ValueError("Las particiones deben ser enteros positivos.")

        if sum(particiones) != memoria_disponible:
            raise ValueError(
                "La suma de las particiones debe ser igual "
                "a la memoria disponible."
            )

    else:
        particiones = []

    # ==========================================
    # 2. VALIDACIÓN DE LOS PROCESOS
    # ==========================================

    datos = []
    identificadores = set()

    for i, proceso in enumerate(procesos):

        if not isinstance(proceso, dict):
            raise ValueError(f"El proceso {i + 1} es inválido.")

        pid = str(proceso.get("pid", "")).strip()
        llegada = proceso.get("llegada")
        permanencia = proceso.get("permanencia", proceso.get("duracion"))
        tamano = proceso.get("tamano")

        if not pid or len(pid) > 25:
            raise ValueError("Identificador de proceso inválido.")

        if pid in identificadores:
            raise ValueError(f"El proceso {pid} está duplicado.")

        if any(
            isinstance(v, bool) or not isinstance(v, int)
            for v in (llegada, permanencia, tamano)
        ):
            raise ValueError(
                f"Los datos del proceso {pid} deben ser enteros."
            )

        if not 0 <= llegada <= MAX_TIEMPO:
            raise ValueError(f"Llegada incorrecta en {pid}.")

        if not 1 <= permanencia <= 1000:
            raise ValueError(f"Tiempo de permanencia incorrecto en {pid}.")

        if not 1 <= tamano <= memoria_disponible:
            raise ValueError(f"Tamaño de memoria incorrecto en {pid}.")

        if modalidad == "fija" and tamano > max(particiones):
            raise ValueError(
                f"El proceso {pid} no cabe en ninguna partición fija."
            )

        identificadores.add(pid)

        datos.append({
            "pid": pid,
            "llegada": llegada,
            "permanencia": permanencia,
            "tamano": tamano,
            "orden": i,
            "inicio": None,
            "fin": None,
            "espera": None,
            "retorno": None
        })

    # Orden de llegada y orden original.
    datos.sort(key=lambda p: (p["llegada"], p["orden"]))

    # ==========================================
    # 3. INICIALIZAR LA MEMORIA
    # ==========================================

    bloques_fijos = []

    if modalidad == "fija":

        posicion = memoria_so

        for i, tamano in enumerate(particiones):

            bloques_fijos.append({
                "indice": i,
                "inicio": posicion,
                "tamano": tamano,
                "pid": None
            })

            posicion += tamano

    # Procesos actualmente asignados.
    asignados = {}

    # Cola FCFS.
    cola = []

    # Procesos que ya terminaron.
    terminados = set()

    # Punteros de búsqueda para Next Fit. En particiones fijas se guarda
    # el índice de la siguiente partición; en dinámicas, la siguiente
    # dirección de memoria desde la que comenzará la búsqueda.
    siguiente_particion = 0
    siguiente_direccion = memoria_so

    # Historial de simulación.
    snapshots = []
    eventos = []

    tiempo = 0
    siguiente = 0

    # ==========================================
    # 4. CONSTRUIR EL MAPA DE MEMORIA
    # ==========================================

    def construir_bloques():

        bloques = []

        # Sistema operativo.
        bloques.append({
            "tipo": "so",
            "pid": "SO",
            "inicio": 0,
            "fin": memoria_so,
            "tamano": memoria_so
        })

        if modalidad == "fija":

            for bloque in bloques_fijos:

                pid = bloque["pid"]
                proceso = asignados.get(pid) if pid else None

                fragmentacion = (
                    bloque["tamano"] - proceso["solicitado"]
                    if proceso else 0
                )

                bloques.append({
                    "tipo": "proceso" if proceso else "libre",
                    "pid": pid,
                    "inicio": bloque["inicio"],
                    "fin": bloque["inicio"] + bloque["tamano"],
                    "tamano": bloque["tamano"],
                    "solicitado": (
                        proceso["solicitado"] if proceso else 0
                    ),
                    "fragmentacion_interna": fragmentacion,
                    # Índice interno (base cero) para la lógica del motor.
                    "particion": bloque["indice"],
                    # Número visible para el usuario (base uno).
                    "numero_particion": bloque["indice"] + 1
                })

        else:

            ocupados = sorted(
                asignados.values(),
                key=lambda p: p["inicio"]
            )

            posicion = memoria_so

            for proceso in ocupados:

                if proceso["inicio"] > posicion:

                    hueco = proceso["inicio"] - posicion

                    bloques.append({
                        "tipo": "libre",
                        "pid": None,
                        "inicio": posicion,
                        "fin": proceso["inicio"],
                        "tamano": hueco
                    })

                bloques.append({
                    "tipo": "proceso",
                    "pid": proceso["pid"],
                    "inicio": proceso["inicio"],
                    "fin": proceso["inicio"] + proceso["tamano"],
                    "tamano": proceso["tamano"],
                    "solicitado": proceso["solicitado"],
                    "fragmentacion_interna": 0
                })

                posicion = proceso["inicio"] + proceso["tamano"]

            if posicion < memoria_total:

                bloques.append({
                    "tipo": "libre",
                    "pid": None,
                    "inicio": posicion,
                    "fin": memoria_total,
                    "tamano": memoria_total - posicion
                })

        return bloques

    # ==========================================
    # 5. SELECCIONAR UN ESPACIO DE MEMORIA
    # ==========================================

    def seleccionar_hueco(tamano):

        bloques = construir_bloques()

        candidatos = [
            bloque for bloque in bloques
            if bloque["tipo"] == "libre"
            and bloque["tamano"] >= tamano
        ]

        if not candidatos:
            return None

        if algoritmo == "FIRST_FIT":

            # Primer espacio disponible.
            return min(
                candidatos,
                key=lambda b: b["inicio"]
            )

        elif algoritmo == "BEST_FIT":

            # Espacio que mejor se ajusta.
            return min(
                candidatos,
                key=lambda b: (b["tamano"], b["inicio"])
            )

        elif algoritmo == "WORST_FIT":

            # Espacio libre más grande.
            return max(
                candidatos,
                key=lambda b: (b["tamano"], -b["inicio"])
            )

        elif algoritmo == "NEXT_FIT":

            # Next Fit continúa la búsqueda desde la posición posterior
            # a la última asignación y, si no encuentra espacio, vuelve
            # circularmente al inicio de la memoria disponible.
            if modalidad == "fija":
                cantidad_particiones = len(bloques_fijos)
                return min(
                    candidatos,
                    key=lambda b: (
                        b["particion"] - siguiente_particion
                    ) % cantidad_particiones
                )

            posteriores = []
            anteriores = []

            for bloque in candidatos:
                inicio = bloque["inicio"]
                fin = inicio + bloque["tamano"]

                if inicio >= siguiente_direccion:
                    posteriores.append(bloque)
                elif inicio < siguiente_direccion < fin:
                    # Si el puntero quedó dentro de un hueco que se amplió
                    # tras liberar un proceso, primero se aprovecha el tramo
                    # que queda desde el puntero hasta el final de ese hueco.
                    tramo_posterior = fin - siguiente_direccion
                    if tramo_posterior >= tamano:
                        return {
                            **bloque,
                            "inicio": siguiente_direccion,
                            "tamano": tramo_posterior,
                        }
                    # Si ese tramo no alcanza, el hueco completo se revisará
                    # después de completar el recorrido y volver al inicio.
                    anteriores.append(bloque)
                else:
                    anteriores.append(bloque)

            ordenados = sorted(posteriores, key=lambda b: b["inicio"])
            ordenados.extend(sorted(anteriores, key=lambda b: b["inicio"]))
            return ordenados[0] if ordenados else None

    # ==========================================
    # 6. REGISTRO DE EVENTOS
    # ==========================================

    def registrar_evento(tipo, pid, mensaje):

        eventos.append({
            "tiempo": tiempo,
            "tipo": tipo,
            "pid": pid,
            "mensaje": mensaje
        })

    # ==========================================
    # 7. GUARDAR EL ESTADO DE LA MEMORIA
    # ==========================================

    def tomar_snapshot():

        bloques = construir_bloques()

        ocupado = sum(
            b["tamano"]
            for b in bloques
            if b["tipo"] == "proceso"
        )

        libre = sum(
            b["tamano"]
            for b in bloques
            if b["tipo"] == "libre"
        )

        interna = sum(
            b.get("fragmentacion_interna", 0)
            for b in bloques
        )

        huecos = [
            b["tamano"]
            for b in bloques
            if b["tipo"] == "libre"
        ]

        # Fragmentación externa:
        # memoria libre total menos el mayor hueco contiguo.
        externa = 0

        if modalidad == "dinamica" and huecos:

            externa = libre - max(huecos)

        porcentaje_ocupado = round(
            ocupado * 100 / memoria_disponible, 2
        )

        porcentaje_libre = round(
            libre * 100 / memoria_disponible, 2
        )

        porcentaje_interna = round(
            interna * 100 / memoria_disponible, 2
        )

        porcentaje_externa = round(
            externa * 100 / memoria_disponible, 2
        )

        snapshots.append({

            "tiempo": tiempo,

            "bloques": bloques,

            "ocupado": ocupado,
            "libre": libre,

            "fragmentacion_interna": interna,
            "fragmentacion_externa": externa,

            "porcentaje_ocupado": porcentaje_ocupado,
            "porcentaje_libre": porcentaje_libre,

            "porcentaje_interna": porcentaje_interna,
            "porcentaje_externa": porcentaje_externa,

            "procesos_terminados": sorted(terminados),

            "procesos_esperando": [
                p["pid"] for p in cola
            ],

            "procesos_en_memoria": [
                p["pid"] for p in asignados.values()
            ],

            # Estado de todos los procesos en este instante.
            "estados_procesos": [
                {
                    "pid": proceso["pid"],
                    "estado": (
                        "En memoria" if proceso["pid"] in asignados
                        else "Esperando asignación" if any(
                            en_cola["pid"] == proceso["pid"] for en_cola in cola
                        )
                        else "Liberado" if proceso["pid"] in terminados
                        else "Pendiente de llegada"
                    )
                }
                for proceso in datos
            ]

        })

    # ==========================================
    # 8. MOTOR PRINCIPAL DE SIMULACIÓN
    # ==========================================

    while len(terminados) < len(datos):

        # --------------------------------------
        # A. LIBERAR PROCESOS TERMINADOS
        # --------------------------------------

        for pid, proceso in list(asignados.items()):

            if proceso["fin"] <= tiempo:

                if modalidad == "fija":

                    bloques_fijos[
                        proceso["particion"]
                    ]["pid"] = None

                del asignados[pid]

                terminados.add(pid)

                registrar_evento(
                    "liberacion",
                    pid,
                    f"El proceso {pid} liberó "
                    f"{proceso['solicitado']} KB."
                )

        # --------------------------------------
        # B. INCORPORAR NUEVAS LLEGADAS
        # --------------------------------------

        while (
            siguiente < len(datos)
            and datos[siguiente]["llegada"] <= tiempo
        ):

            proceso = datos[siguiente]

            cola.append(proceso)

            registrar_evento(
                "llegada",
                proceso["pid"],
                f"El proceso {proceso['pid']} llegó al sistema."
            )

            siguiente += 1

        # --------------------------------------
        # C. ASIGNACIÓN FCFS
        # --------------------------------------

        while cola:

            proceso = cola[0]

            hueco = seleccionar_hueco(
                proceso["tamano"]
            )

            # Si el primero no cabe, espera el siguiente instante.
            if hueco is None:
                break

            cola.pop(0)

            particion = None

            if modalidad == "fija":

                bloque = bloques_fijos[
                    hueco["particion"]
                ]

                bloque["pid"] = proceso["pid"]

                inicio = bloque["inicio"]
                reservado = bloque["tamano"]
                particion = bloque["indice"]

                if algoritmo == "NEXT_FIT":
                    siguiente_particion = (
                        particion + 1
                    ) % len(bloques_fijos)

            else:

                inicio = hueco["inicio"]
                reservado = proceso["tamano"]

                if algoritmo == "NEXT_FIT":
                    siguiente_direccion = inicio + reservado
                    if siguiente_direccion >= memoria_total:
                        siguiente_direccion = memoria_so

            # Registrar la asignación.
            asignados[proceso["pid"]] = {

                "pid": proceso["pid"],

                "inicio": inicio,

                "tamano": reservado,

                "solicitado": proceso["tamano"],

                "fin": tiempo + proceso["permanencia"],

                "particion": particion

            }

            proceso["inicio"] = tiempo
            proceso["fin"] = tiempo + proceso["permanencia"]

            proceso["espera"] = (
                proceso["inicio"] - proceso["llegada"]
            )

            proceso["retorno"] = (
                proceso["fin"] - proceso["llegada"]
            )

            detalle_asignacion = (
                f"El proceso {proceso['pid']} ingresó a memoria. "
                f"Tamaño solicitado: {proceso['tamano']} KB; "
                f"espacio reservado: {reservado} KB."
            )
            if particion is not None:
                detalle_asignacion += f" Partición: {particion + 1}."

            if algoritmo == "NEXT_FIT":
                if modalidad == "fija":
                    detalle_asignacion += (
                        " Next Fit continuará buscando desde la "
                        f"partición {siguiente_particion + 1}."
                    )
                else:
                    detalle_asignacion += (
                        " Next Fit continuará buscando desde la "
                        f"dirección {siguiente_direccion} KB."
                    )

            registrar_evento(
                "asignacion",
                proceso["pid"],
                detalle_asignacion
            )

        # --------------------------------------
        # D. GUARDAR ESTADO ACTUAL
        # --------------------------------------

        tomar_snapshot()

        # --------------------------------------
        # E. AVANZAR EL TIEMPO
        # --------------------------------------

        tiempo += 1

        if tiempo > MAX_TIEMPO:

            raise ValueError(
                "Se excedió el tiempo máximo de simulación."
            )

    # ==========================================
    # 9. RESULTADOS DE LOS PROCESOS
    # ==========================================

    resultados_procesos = []

    for proceso in sorted(datos, key=lambda p: p["orden"]):

        resultados_procesos.append({

            "pid": proceso["pid"],

            "llegada": proceso["llegada"],

            "tamano": proceso["tamano"],

            "permanencia": proceso["permanencia"],

            "inicio": proceso["inicio"],

            "fin": proceso["fin"],

            "espera": proceso["espera"],

            "retorno": proceso["retorno"]

        })

    # ==========================================
    # 10. PROMEDIOS
    # ==========================================

    cantidad = len(resultados_procesos)

    promedio_espera = round(
        sum(p["espera"] for p in resultados_procesos) / cantidad,
        2
    )

    promedio_retorno = round(
        sum(p["retorno"] for p in resultados_procesos) / cantidad,
        2
    )

    # ==========================================
    # 11. RESULTADO FINAL
    # ==========================================

    utilizacion_maxima = max(
        (snapshot["porcentaje_ocupado"] for snapshot in snapshots),
        default=0
    )

    memoria_ocupada_maxima = max(
        (snapshot["ocupado"] for snapshot in snapshots),
        default=0
    )

    # El último snapshot corresponde al instante real de finalización.
    # No se devuelve el valor del reloj después del incremento del bucle.
    tiempo_total = snapshots[-1]["tiempo"] if snapshots else 0

    return {

        "modalidad": modalidad,

        "algoritmo": algoritmo,

        "planificacion": "FCFS",

        "memoria_total": memoria_total,

        "memoria_so": memoria_so,

        "memoria_disponible": memoria_disponible,

        "particiones": particiones,

        "tiempo_total": tiempo_total,

        "utilizacion_maxima": utilizacion_maxima,

        "memoria_ocupada_maxima": memoria_ocupada_maxima,

        "procesos": resultados_procesos,

        "snapshots": snapshots,

        "eventos": eventos,

        "promedio_espera": promedio_espera,

        "promedio_retorno": promedio_retorno

    }
