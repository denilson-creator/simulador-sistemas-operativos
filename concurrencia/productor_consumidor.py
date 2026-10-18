
from collections import deque

# ==============================================
# 1. FUNCIÓN PRINCIPAL
# ==============================================

def simular_productor_consumidor(
    capacidad=5,
    cantidad=10,
    orden="alternado"
):

    # Validación de los parámetros.
    if type(capacidad) is not int or not 1 <= capacidad <= 20:
        raise ValueError(
            "La capacidad debe estar entre 1 y 20."
        )

    if type(cantidad) is not int or not 1 <= cantidad <= 100:
        raise ValueError(
            "La cantidad debe estar entre 1 y 100."
        )

    if orden not in ("alternado", "productor", "consumidor"):
        raise ValueError("Orden de ejecución inválido.")

    # ==========================================
    # 2. VARIABLES DEL SISTEMA
    # ==========================================

    buffer = deque()

    mutex = 1
    vacios = capacidad
    llenos = 0

    producidos = 0
    consumidos = 0

    eventos = []


    # ==========================================
    # 3. REGISTRO DE EVENTOS
    # ==========================================

    def registrar(actor, accion, mensaje, elemento=None):
        """
        Guarda el estado del sistema después
        de una operación o intento de operación.
        """

        eventos.append({
            "paso": len(eventos),
            "actor": actor,
            "accion": accion,
            "mensaje": mensaje,
            "elemento": elemento,
            "buffer": list(buffer),
            "mutex": mutex,
            "vacios": vacios,
            "llenos": llenos,
            "producidos": producidos,
            "consumidos": consumidos
        })


    # ==========================================
    # 4. OPERACIÓN DEL PRODUCTOR
    # ==========================================

    def producir():

        nonlocal mutex, vacios, llenos, producidos

        if producidos >= cantidad:
            return False

        # No puede producir si el búfer está lleno.
        if vacios == 0:
            registrar(
                "Productor",
                "bloqueado",
                "El productor espera: búfer lleno."
            )
            return False

        # wait(vacios)
        vacios -= 1

        # wait(mutex)
        mutex -= 1

        elemento = f"E{producidos + 1}"

        # Sección crítica: insertar en el búfer.
        buffer.append(elemento)
        producidos += 1

        registrar(
            "Productor",
            "producir",
            f"El productor agregó {elemento}.",
            elemento
        )

        # signal(mutex)
        mutex += 1

        # signal(llenos)
        llenos += 1

        registrar(
            "Productor",
            "liberar",
            "Productor liberó mutex y actualizó llenos.",
            elemento
        )

        return True


    # ==========================================
    # 5. OPERACIÓN DEL CONSUMIDOR
    # ==========================================

    def consumir():

        nonlocal mutex, vacios, llenos, consumidos

        # No puede consumir si está vacío.
        if llenos == 0:
            registrar(
                "Consumidor",
                "bloqueado",
                "El consumidor espera: búfer vacío."
            )
            return False

        # wait(llenos)
        llenos -= 1

        # wait(mutex)
        mutex -= 1

        # Sección crítica: retirar del búfer.
        elemento = buffer.popleft()
        consumidos += 1

        registrar(
            "Consumidor",
            "consumir",
            f"El consumidor retiró {elemento}.",
            elemento
        )

        # signal(mutex)
        mutex += 1

        # signal(vacios)
        vacios += 1

        registrar(
            "Consumidor",
            "liberar",
            "Consumidor liberó mutex y actualizó vacíos.",
            elemento
        )

        return True


    # ==========================================
    # 6. EJECUCIÓN DE LA SIMULACIÓN
    # ==========================================

    registrar(
        "Sistema",
        "inicio",
        "Búfer vacío y semáforos inicializados."
    )

    turno = 0

    while consumidos < cantidad:

        if orden == "productor":

            # Prioriza producir hasta llenar el búfer.
            if producidos < cantidad:

                if not producir():
                    consumir()

            else:
                consumir()

        elif orden == "consumidor":

            # Intenta consumir primero.
            if not consumir():
                producir()

        else:

            # Alterna las oportunidades de ejecución.
            if turno % 2 == 0:

                if not producir():
                    consumir()

            else:

                if not consumir():
                    producir()

            turno += 1

    registrar(
        "Sistema",
        "fin",
        "Todos los elementos fueron consumidos."
    )

    # ==========================================
    # 7. RESULTADO FINAL
    # ==========================================

    return {
        "capacidad": capacidad,
        "cantidad": cantidad,
        "orden": orden,
        "eventos": eventos,
        "total_eventos": len(eventos),
        "producidos": producidos,
        "consumidos": consumidos
    }


# ==============================================
# 8. PRUEBA INDIVIDUAL
# ==============================================

if __name__ == "__main__":

    resultado = simular_productor_consumidor(
        capacidad=3,
        cantidad=6,
        orden="productor"
    )

    for evento in resultado["eventos"]:

        print(
            f"Paso {evento['paso']}: "
            f"{evento['actor']} - "
            f"{evento['mensaje']}"
        )

        print(
            f"Buffer: {evento['buffer']} | "
            f"Mutex: {evento['mutex']} | "
            f"Vacíos: {evento['vacios']} | "
            f"Llenos: {evento['llenos']}"
        )

        print("-" * 50)
