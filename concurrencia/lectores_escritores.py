
# ==================================================
# 1. FUNCIÓN PRINCIPAL
# ==================================================

def simular_lectores_escritores(
    lectores=3,
    escritores=2,
    prioridad="lectores"
):

    # Validación de los datos.
    if type(lectores) is not int or not 1 <= lectores <= 10:
        raise ValueError(
            "Los lectores deben estar entre 1 y 10."
        )

    if type(escritores) is not int or not 1 <= escritores <= 10:
        raise ValueError(
            "Los escritores deben estar entre 1 y 10."
        )

    if prioridad not in ("lectores", "escritores"):
        raise ValueError(
            "La prioridad debe ser lectores o escritores."
        )


    # ==================================================
    # 2. CREACIÓN DE SOLICITUDES
    # ==================================================

    solicitudes = []

    for i in range(lectores):

        llegada = (
            0 if i < 2
            else 2 + (i - 2) * 2
        )

        solicitudes.append({
            "pid": f"R{i + 1}",
            "tipo": "lector",
            "llegada": llegada,
            "duracion": 4
        })

    for i in range(escritores):

        solicitudes.append({
            "pid": f"W{i + 1}",
            "tipo": "escritor",
            "llegada": 1 + i * 2,
            "duracion": 3
        })

    solicitudes.sort(
        key=lambda s: (
            s["llegada"],
            s["tipo"] != "lector",
            s["pid"]
        )
    )


    # ==================================================
    # 3. VARIABLES DEL SISTEMA
    # ==================================================

    pendientes_lectores = []
    pendientes_escritores = []

    # PID del lector y tiempo en que terminará.
    activos_lectores = {}

    # Solo puede existir un escritor activo.
    activo_escritor = None

    finalizados = []

    version = 0
    total_lecturas = 0
    total_escrituras = 0

    eventos = []

    tiempo = 0
    proxima = 0


    # ==================================================
    # 4. REGISTRO DE EVENTOS
    # ==================================================

    def registrar(actor, accion, mensaje):

        eventos.append({
            "paso": len(eventos),
            "tiempo": tiempo,
            "actor": actor,
            "accion": accion,
            "mensaje": mensaje,

            "lectores_activos": list(activos_lectores),

            "escritor_activo": (
                activo_escritor["pid"]
                if activo_escritor else None
            ),

            "lectores_espera": list(pendientes_lectores),
            "escritores_espera": list(pendientes_escritores),

            "finalizados": list(finalizados),
            "version": version,

            "lecturas": total_lecturas,
            "escrituras": total_escrituras
        })


    registrar(
        "Sistema",
        "inicio",
        "El recurso compartido está disponible."
    )


    # ==================================================
    # 5. EJECUCIÓN DE LA SIMULACIÓN
    # ==================================================

    limite = max(
        solicitud["llegada"]
        for solicitud in solicitudes
    ) + 100

    while len(finalizados) < len(solicitudes):

        if tiempo > limite:
            raise RuntimeError(
                "La simulación excedió el límite de tiempo."
            )


        # ----------------------------------------------
        # A. FINALIZACIÓN DE OPERACIONES
        # ----------------------------------------------

        for pid, fin in list(activos_lectores.items()):

            if fin <= tiempo:

                del activos_lectores[pid]

                finalizados.append(pid)
                total_lecturas += 1

                registrar(
                    pid,
                    "fin_lectura",
                    f"{pid} terminó de leer."
                )

        if (
            activo_escritor is not None
            and activo_escritor["fin"] <= tiempo
        ):

            pid = activo_escritor["pid"]

            activo_escritor = None

            finalizados.append(pid)

            version += 1
            total_escrituras += 1

            registrar(
                pid,
                "fin_escritura",
                f"{pid} terminó de escribir. "
                f"Datos: versión {version}."
            )


        # ----------------------------------------------
        # B. LLEGADA DE NUEVAS SOLICITUDES
        # ----------------------------------------------

        nuevos = []

        while (
            proxima < len(solicitudes)
            and solicitudes[proxima]["llegada"] <= tiempo
        ):

            solicitud = solicitudes[proxima]

            proxima += 1

            pid = solicitud["pid"]

            nuevos.append(pid)

            if solicitud["tipo"] == "lector":

                pendientes_lectores.append(pid)

            else:

                pendientes_escritores.append(pid)

            registrar(
                pid,
                "llegada",
                f"{pid} solicita acceso al recurso."
            )


        # ----------------------------------------------
        # C. ASIGNACIÓN DEL RECURSO COMPARTIDO
        # ----------------------------------------------

        if activo_escritor is None:

            # Prioridad a lectores:
            # admite lectores aunque existan
            # escritores esperando.

            if (
                prioridad == "lectores"
                and pendientes_lectores
            ):

                while pendientes_lectores:

                    pid = pendientes_lectores.pop(0)

                    activos_lectores[pid] = tiempo + 4

                    registrar(
                        pid,
                        "leer",
                        f"{pid} comienza a leer "
                        f"la versión {version}."
                    )

            # El escritor solo puede acceder
            # cuando no hay lectores activos.

            elif (
                not activos_lectores
                and pendientes_escritores
            ):

                pid = pendientes_escritores.pop(0)

                activo_escritor = {
                    "pid": pid,
                    "fin": tiempo + 3
                }

                registrar(
                    pid,
                    "escribir",
                    f"{pid} comienza a escribir "
                    "en exclusiva."
                )

            # Si no hay escritores esperando,
            # pueden ingresar los lectores.

            elif (
                not pendientes_escritores
                and pendientes_lectores
            ):

                while pendientes_lectores:

                    pid = pendientes_lectores.pop(0)

                    activos_lectores[pid] = tiempo + 4

                    registrar(
                        pid,
                        "leer",
                        f"{pid} comienza a leer "
                        f"la versión {version}."
                    )


        # ----------------------------------------------
        # D. REGISTRAR PROCESOS EN ESPERA
        # ----------------------------------------------

        for pid in nuevos:

            if (
                pid in pendientes_lectores
                or pid in pendientes_escritores
            ):

                registrar(
                    pid,
                    "espera",
                    f"{pid} debe esperar para "
                    "acceder al recurso."
                )

        tiempo += 1


    # ==================================================
    # 6. RESULTADO FINAL
    # ==================================================

    registrar(
        "Sistema",
        "fin",
        "Todas las solicitudes han terminado."
    )

    return {
        "prioridad": prioridad,
        "lectores": lectores,
        "escritores": escritores,
        "solicitudes": solicitudes,
        "eventos": eventos,
        "total_eventos": len(eventos),
        "version_final": version,
        "lecturas_finalizadas": total_lecturas,
        "escrituras_finalizadas": total_escrituras
    }


# ==================================================
# 7. PRUEBA DEL PROGRAMA
# ==================================================

if __name__ == "__main__":

    for modo in ("lectores", "escritores"):

        resultado = simular_lectores_escritores(
            lectores=3,
            escritores=2,
            prioridad=modo
        )

        print(f"\nPRIORIDAD A {modo.upper()}")

        for evento in resultado["eventos"]:

            print(
                f"t={evento['tiempo']:02d} "
                f"{evento['actor']:7s} | "
                f"{evento['mensaje']}"
            )

        print(
            "Lecturas:",
            resultado["lecturas_finalizadas"]
        )

        print(
            "Escrituras:",
            resultado["escrituras_finalizadas"]
        )
