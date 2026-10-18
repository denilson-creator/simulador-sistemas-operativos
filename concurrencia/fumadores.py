import random
# =====================================================
# 1. FUNCIÓN PRINCIPAL
# =====================================================

def simular_fumadores(
    rondas=9,
    duracion=3,
    modo="rotativo"
):

    # Validación de parámetros.
    if type(rondas) is not int or not 1 <= rondas <= 30:
        raise ValueError(
            "Las rondas deben estar entre 1 y 30."
        )

    if type(duracion) is not int or not 1 <= duracion <= 10:
        raise ValueError(
            "La duración debe estar entre 1 y 10."
        )

    if modo not in ("rotativo", "aleatorio"):
        raise ValueError(
            "El modo debe ser rotativo o aleatorio."
        )


    # =================================================
    # 2. RECURSOS Y FUMADORES
    # =================================================

    ingredientes = [
        "Tabaco",
        "Papel",
        "Fósforos"
    ]

    fumadores = [
        {"pid": "F1", "recurso": "Tabaco"},
        {"pid": "F2", "recurso": "Papel"},
        {"pid": "F3", "recurso": "Fósforos"}
    ]

    estados = {
        fumador["pid"]: "Esperando"
        for fumador in fumadores
    }

    cantidades = {
        fumador["pid"]: 0
        for fumador in fumadores
    }


    # =================================================
    # 3. VARIABLES COMPARTIDAS
    # =================================================

    tiempo = 0

    mesa = []

    fumador_activo = None

    agente = "Disponible"

    ronda_actual = 0

    eventos = []

    # Semilla fija para repetir la misma demostración.
    generador = random.Random(42)


    # =================================================
    # 4. REGISTRO DE EVENTOS
    # =================================================

    def registrar(actor, accion, mensaje):

        eventos.append({
            "paso": len(eventos),
            "tiempo": tiempo,
            "ronda": ronda_actual,

            "actor": actor,
            "accion": accion,
            "mensaje": mensaje,

            "mesa": mesa.copy(),
            "agente": agente,

            "fumador_activo": fumador_activo,
            "estados": estados.copy(),
            "cantidades": cantidades.copy(),

            "total_completadas": sum(
                cantidades.values()
            )
        })


    # =================================================
    # 5. ESTADO INICIAL
    # =================================================

    registrar(
        "Sistema",
        "inicio",
        "El agente y los tres fumadores están listos. "
        "La mesa está vacía."
    )


    # =================================================
    # 6. EJECUTAR LAS RONDAS
    # =================================================

    for ronda in range(rondas):

        ronda_actual = ronda + 1

        # Selección del fumador correspondiente.
        if modo == "rotativo":
            posicion = ronda % 3
        else:
            posicion = generador.randrange(3)

        seleccionado = fumadores[posicion]

        pid = seleccionado["pid"]

        recurso_propio = seleccionado["recurso"]


        # ---------------------------------------------
        # A. EL AGENTE COLOCA DOS INGREDIENTES
        # ---------------------------------------------

        # El fumador seleccionado ya posee el tercero.
        mesa = [
            ingrediente
            for ingrediente in ingredientes
            if ingrediente != recurso_propio
        ]

        agente = "Esperando"

        registrar(
            "Agente",
            "colocar",
            f"El agente coloca {mesa[0]} y {mesa[1]} "
            f"sobre la mesa, en la ronda {ronda_actual}."
        )

        tiempo += 1


        # ---------------------------------------------
        # B. EL FUMADOR CORRECTO SE PREPARA
        # ---------------------------------------------

        estados[pid] = "Preparando"

        registrar(
            pid,
            "preparar",
            f"{pid} tiene {recurso_propio} y reconoce "
            "que puede utilizar los ingredientes "
            "de la mesa."
        )

        tiempo += 1


        # ---------------------------------------------
        # C. TOMA LOS INGREDIENTES
        # ---------------------------------------------

        mesa = []

        fumador_activo = pid

        estados[pid] = "Fumando"

        registrar(
            pid,
            "fumar",
            f"{pid} toma los dos ingredientes "
            "y comienza su operación."
        )


        # ---------------------------------------------
        # D. FINALIZA SU OPERACIÓN
        # ---------------------------------------------

        tiempo += duracion

        cantidades[pid] += 1

        estados[pid] = "Esperando"

        fumador_activo = None

        agente = "Disponible"

        registrar(
            pid,
            "terminar",
            f"{pid} terminó su operación. "
            "El agente puede iniciar otra ronda."
        )

        tiempo += 1


    # =================================================
    # 7. FINAL DE LA SIMULACIÓN
    # =================================================

    registrar(
        "Sistema",
        "fin",
        "Todas las rondas terminaron. "
        "La mesa está libre."
    )

    return {
        "modo": modo,
        "rondas": rondas,
        "duracion": duracion,

        "fumadores": fumadores,
        "eventos": eventos,

        "total_eventos": len(eventos),
        "total_completadas": sum(
            cantidades.values()
        ),

        "cantidades_finales": cantidades,
        "tiempo_final": tiempo
    }


# =====================================================
# 8. PRUEBAS DESDE LA TERMINAL
# =====================================================

if __name__ == "__main__":

    for modalidad in ("rotativo", "aleatorio"):

        resultado = simular_fumadores(
            rondas=9,
            duracion=3,
            modo=modalidad
        )

        print(
            f"\nMODALIDAD: {modalidad.upper()}"
        )

        print("-" * 60)

        for evento in resultado["eventos"]:

            print(
                f"t={evento['tiempo']:02d} | "
                f"{evento['actor']:8s} | "
                f"{evento['mensaje']}"
            )

        print("\nRESULTADOS")

        print(
            "Rondas completadas:",
            resultado["total_completadas"]
        )

        print(
            "Operaciones por fumador:",
            resultado["cantidades_finales"]
        )

        print(
            "Tiempo final:",
            resultado["tiempo_final"]
        )
