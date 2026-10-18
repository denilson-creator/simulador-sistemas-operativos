
# ==================================================
# 1. CONFIGURACIÓN INICIAL
# ==================================================

TOTAL_FILOSOFOS = 5


def simular_filosofos(modo="seguro", comidas=1):

    if modo not in ("seguro", "interbloqueo"):
        raise ValueError("Modo de simulación no válido.")

    if type(comidas) is not int or not 1 <= comidas <= 10:
        raise ValueError(
            "Las comidas deben estar entre 1 y 10."
        )

    # Estados de cada filósofo.
    estados = ["Pensando"] * TOTAL_FILOSOFOS

    # None significa que el tenedor está disponible.
    # Un número indica qué filósofo lo tiene.
    tenedores = [None] * TOTAL_FILOSOFOS

    # Cantidad de comidas de cada filósofo.
    comidas_realizadas = [0] * TOTAL_FILOSOFOS

    eventos = []

    hay_interbloqueo = False


    # ==============================================
    # 2. FUNCIONES AUXILIARES
    # ==============================================

    def izquierdo(filosofo):
        return filosofo

    def derecho(filosofo):
        return (filosofo + 1) % TOTAL_FILOSOFOS

    def registrar(actor, accion, mensaje):
        """
        Guarda el estado del sistema en cada evento.
        """

        eventos.append({
            "paso": len(eventos),
            "actor": actor,
            "accion": accion,
            "mensaje": mensaje,
            "estados": estados.copy(),
            "tenedores": tenedores.copy(),
            "comidas": comidas_realizadas.copy()
        })


    registrar(
        "Sistema",
        "inicio",
        "Los cinco filósofos están pensando."
    )


    # ==============================================
    # 3. MODALIDAD SEGURA
    # ==============================================

    if modo == "seguro":

        while any(
            cantidad < comidas
            for cantidad in comidas_realizadas
        ):

            comiendo = []

            # Los filósofos que aún necesitan comer
            # intentan adquirir sus dos tenedores.
            for i in range(TOTAL_FILOSOFOS):

                if comidas_realizadas[i] >= comidas:
                    estados[i] = "Terminado"
                    continue

                estados[i] = "Hambriento"

                registrar(
                    f"Filósofo {i}",
                    "hambre",
                    f"El filósofo {i} quiere comer."
                )

                izq = izquierdo(i)
                der = derecho(i)

                if (
                    tenedores[izq] is None
                    and tenedores[der] is None
                ):

                    # Adquiere los dos recursos juntos.
                    tenedores[izq] = i
                    tenedores[der] = i

                    estados[i] = "Comiendo"

                    comiendo.append(i)

                    registrar(
                        f"Filósofo {i}",
                        "comer",
                        f"El filósofo {i} tomó "
                        f"los tenedores {izq} y {der}."
                    )

                else:

                    estados[i] = "Esperando"

                    registrar(
                        f"Filósofo {i}",
                        "espera",
                        f"El filósofo {i} espera "
                        "dos tenedores disponibles."
                    )

            # Termina la ronda de comidas.
            # Cada filósofo libera sus recursos.
            for i in comiendo:

                izq = izquierdo(i)
                der = derecho(i)

                tenedores[izq] = None
                tenedores[der] = None

                comidas_realizadas[i] += 1

                if comidas_realizadas[i] >= comidas:
                    estados[i] = "Terminado"
                else:
                    estados[i] = "Pensando"

                registrar(
                    f"Filósofo {i}",
                    "liberar",
                    f"El filósofo {i} terminó de comer "
                    "y liberó sus dos tenedores."
                )

        registrar(
            "Sistema",
            "fin",
            "Todos los filósofos terminaron sus comidas."
        )


    # ==============================================
    # 4. MODALIDAD CON INTERBLOQUEO
    # ==============================================

    else:

        # Todos los filósofos quieren comer.
        for i in range(TOTAL_FILOSOFOS):

            estados[i] = "Hambriento"

            registrar(
                f"Filósofo {i}",
                "hambre",
                f"El filósofo {i} quiere comer."
            )

        # Primera fase: todos toman su tenedor izquierdo.
        for i in range(TOTAL_FILOSOFOS):

            izq = izquierdo(i)

            tenedores[izq] = i

            estados[i] = "Esperando"

            registrar(
                f"Filósofo {i}",
                "tomar_izquierdo",
                f"El filósofo {i} tomó "
                f"el tenedor izquierdo {izq}."
            )

        # Segunda fase: intentan tomar el derecho.
        for i in range(TOTAL_FILOSOFOS):

            der = derecho(i)

            if tenedores[der] is not None:

                estados[i] = "Bloqueado"

                registrar(
                    f"Filósofo {i}",
                    "bloqueado",
                    f"El filósofo {i} no puede tomar "
                    f"el tenedor derecho {der}."
                )

        # Los cinco están esperando circularmente.
        hay_interbloqueo = all(
            estado == "Bloqueado"
            for estado in estados
        )

        if hay_interbloqueo:

            registrar(
                "Sistema",
                "deadlock",
                "INTERBLOQUEO: todos tienen un tenedor "
                "y esperan otro que está ocupado."
            )


    # ==============================================
    # 5. RESULTADOS
    # ==============================================

    return {
        "modo": modo,
        "total_filosofos": TOTAL_FILOSOFOS,
        "comidas_objetivo": comidas,
        "interbloqueo": hay_interbloqueo,
        "comidas_realizadas": comidas_realizadas,
        "eventos": eventos,
        "total_eventos": len(eventos)
    }


# ==================================================
# 6. PRUEBA DEL PROGRAMA
# ==================================================

if __name__ == "__main__":

    resultado = simular_filosofos(
        modo="seguro",
        comidas=2
    )

    for evento in resultado["eventos"]:

        print(
            f"Paso {evento['paso']}: "
            f"{evento['mensaje']}"
        )

        print("Estados:", evento["estados"])
        print("Tenedores:", evento["tenedores"])
        print("-" * 50)

    print("Comidas:", resultado["comidas_realizadas"])
    print("Interbloqueo:", resultado["interbloqueo"])
