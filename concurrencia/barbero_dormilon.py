
# ==================================================
# 1. FUNCIÓN PRINCIPAL
# ==================================================

def simular_barbero(
    sillas=3,
    clientes=10,
    duracion=3,
    llegada="intensa"
):

    # Validación de parámetros.
    if type(sillas) is not int or not 0 <= sillas <= 10:
        raise ValueError(
            "Las sillas deben estar entre 0 y 10."
        )

    if type(clientes) is not int or not 1 <= clientes <= 30:
        raise ValueError(
            "Los clientes deben estar entre 1 y 30."
        )

    if type(duracion) is not int or not 1 <= duracion <= 10:
        raise ValueError(
            "La duración debe estar entre 1 y 10."
        )

    if llegada not in ("normal", "intensa"):
        raise ValueError(
            "La llegada debe ser normal o intensa."
        )


    # ==================================================
    # 2. GENERAR LA LLEGADA DE CLIENTES
    # ==================================================

    solicitudes = []

    for i in range(clientes):

        # Normal: llega un cliente cada 2 unidades.
        # Intensa: llegan 2 clientes por unidad.
        if llegada == "normal":
            tiempo_llegada = i * 2
        else:
            tiempo_llegada = i // 2

        solicitudes.append({
            "pid": f"C{i + 1}",
            "llegada": tiempo_llegada
        })


    # ==================================================
    # 3. VARIABLES DE LA BARBERÍA
    # ==================================================

    tiempo = 0
    proximo_cliente = 0

    barbero = "Dormido"

    cliente_actual = None
    fin_corte = None

    cola = []

    atendidos = []
    retirados = []

    estados = {
        cliente["pid"]: "Pendiente"
        for cliente in solicitudes
    }

    eventos = []


    # ==================================================
    # 4. REGISTRAR EVENTOS
    # ==================================================

    def registrar(actor, accion, mensaje):

        eventos.append({
            "paso": len(eventos),
            "tiempo": tiempo,
            "actor": actor,
            "accion": accion,
            "mensaje": mensaje,

            "barbero": barbero,
            "cliente_actual": cliente_actual,

            "cola": cola.copy(),
            "sillas_ocupadas": len(cola),
            "sillas_libres": sillas - len(cola),

            "estados_clientes": estados.copy(),

            "atendidos": atendidos.copy(),
            "retirados": retirados.copy()
        })


    # ==================================================
    # 5. INICIAR LA ATENCIÓN DE UN CLIENTE
    # ==================================================

    def iniciar_corte(pid):

        nonlocal barbero
        nonlocal cliente_actual
        nonlocal fin_corte

        # El barbero comienza a atender.
        barbero = "Atendiendo"

        cliente_actual = pid

        # Calcula cuándo terminará el corte.
        fin_corte = tiempo + duracion

        estados[pid] = "Atendiendo"

        registrar(
            pid,
            "atender",
            f"El barbero comienza a atender a {pid}. "
            f"Terminará en el tiempo {fin_corte}."
        )


    # ==================================================
    # 6. ESTADO INICIAL
    # ==================================================

    registrar(
        "Barbero",
        "inicio",
        "La barbería está abierta. "
        "El barbero duerme porque no hay clientes."
    )


    # ==================================================
    # 7. SIMULACIÓN POR UNIDADES DE TIEMPO
    # ==================================================

    while len(atendidos) + len(retirados) < clientes:


        # ----------------------------------------------
        # A. TERMINAR UN CORTE
        # ----------------------------------------------

        if (
            cliente_actual is not None
            and fin_corte <= tiempo
        ):

            pid = cliente_actual

            atendidos.append(pid)

            estados[pid] = "Atendido"

            cliente_actual = None
            fin_corte = None

            barbero = "Disponible"

            registrar(
                pid,
                "terminar",
                f"El barbero terminó de atender a {pid}."
            )


        # ----------------------------------------------
        # B. ATENDER AL SIGUIENTE DE LA COLA
        # ----------------------------------------------

        if cliente_actual is None and cola:

            siguiente = cola.pop(0)

            iniciar_corte(siguiente)


        # ----------------------------------------------
        # C. PROCESAR LA LLEGADA DE CLIENTES
        # ----------------------------------------------

        while (
            proximo_cliente < clientes
            and solicitudes[proximo_cliente]["llegada"] <= tiempo
        ):

            solicitud = solicitudes[proximo_cliente]

            proximo_cliente += 1

            pid = solicitud["pid"]

            estados[pid] = "Llegando"

            registrar(
                pid,
                "llegada",
                f"El cliente {pid} llega a la barbería."
            )


            # ------------------------------------------
            # CASO 1: EL BARBERO ESTÁ LIBRE
            # ------------------------------------------

            if cliente_actual is None:

                if barbero == "Dormido":

                    barbero = "Disponible"

                    registrar(
                        "Barbero",
                        "despertar",
                        f"{pid} despierta al barbero."
                    )

                iniciar_corte(pid)


            # ------------------------------------------
            # CASO 2: EXISTEN SILLAS DISPONIBLES
            # ------------------------------------------

            elif len(cola) < sillas:

                cola.append(pid)

                estados[pid] = "Esperando"

                registrar(
                    pid,
                    "esperar",
                    f"{pid} ocupa una silla de espera. "
                    f"Sillas ocupadas: {len(cola)}/{sillas}."
                )


            # ------------------------------------------
            # CASO 3: NO EXISTEN SILLAS LIBRES
            # ------------------------------------------

            else:

                retirados.append(pid)

                estados[pid] = "Retirado"

                registrar(
                    pid,
                    "retirarse",
                    f"{pid} se retira porque "
                    "no hay sillas disponibles."
                )


        # ----------------------------------------------
        # D. EL BARBERO VUELVE A DORMIR
        # ----------------------------------------------

        if (
            cliente_actual is None
            and not cola
            and barbero != "Dormido"
        ):

            barbero = "Dormido"

            registrar(
                "Barbero",
                "dormir",
                "El barbero vuelve a dormir "
                "porque no hay clientes."
            )


        # Avanza el reloj de la simulación.
        tiempo += 1


    # ==================================================
    # 8. RESULTADO FINAL
    # ==================================================

    # El último cliente atendido acaba de terminar.
    # Si la barbería quedó vacía, el barbero duerme.
    if cliente_actual is None and barbero != "Dormido":

        barbero = "Dormido"

        registrar(
            "Barbero",
            "dormir",
            "La barbería quedó vacía. "
            "El barbero vuelve a dormir."
        )

    registrar(
        "Sistema",
        "fin",
        "La simulación ha terminado."
    )

    return {
        "sillas": sillas,
        "clientes": clientes,
        "duracion": duracion,
        "llegada": llegada,

        "solicitudes": solicitudes,
        "eventos": eventos,

        "total_eventos": len(eventos),
        "total_atendidos": len(atendidos),
        "total_retirados": len(retirados)
    }


# ==================================================
# 9. PRUEBA DESDE LA TERMINAL
# ==================================================

if __name__ == "__main__":

    for tipo in ("normal", "intensa"):

        resultado = simular_barbero(
            sillas=3,
            clientes=10,
            duracion=3,
            llegada=tipo
        )

        print(f"\nLLEGADA {tipo.upper()}")
        print("-" * 55)

        for evento in resultado["eventos"]:

            print(
                f"t={evento['tiempo']:02d} | "
                f"{evento['mensaje']}"
            )

        print(
            "\nClientes atendidos:",
            resultado["total_atendidos"]
        )

        print(
            "Clientes retirados:",
            resultado["total_retirados"]
        )
