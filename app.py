from pathlib import Path
from flask import Flask, jsonify, render_template, request
from werkzeug.exceptions import BadRequest
from planificacion.engine import planificar
from concurrencia.productor_consumidor import simular_productor_consumidor
from concurrencia.filosofos import simular_filosofos
from concurrencia.lectores_escritores import simular_lectores_escritores
from concurrencia.barbero_dormilon import simular_barbero
from concurrencia.fumadores import simular_fumadores
from memoria.engine import simular_memoria


app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['MAX_CONTENT_LENGTH'] = 1024 * 1024


@app.get('/')
def inicio():
    return render_template('planificacion/index.html')


@app.get('/concurrencia')
def concurrencia():
    return render_template('concurrencia/index.html')


@app.post('/api/planificar')
def calcular():
    try:
        cuerpo = request.get_json()
        if not isinstance(cuerpo, dict):
            raise ValueError('Envía datos JSON válidos.')
        resultado = planificar(cuerpo.get('procesos'), cuerpo.get('politica', 'FCFS'), cuerpo.get('quantum', 2))
        return jsonify(resultado)
    except (ValueError, TypeError, BadRequest) as error:
        return jsonify({'error': str(error)}), 400

# SIMULACIÓN DE CONCURRENCIA
# Problema: Productor - Consumidor
@app.post("/api/productor-consumidor")
def ejecutar_productor_consumidor():

    try:
        # Recibe los datos enviados desde HTML.
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError(
                "Debes enviar datos JSON válidos."
            )

        # Obtiene los parámetros de la simulación.
        capacidad = datos.get("capacidad", 5)
        cantidad = datos.get("cantidad", 10)
        orden = datos.get("orden", "alternado")

        # Ejecuta la lógica programada en Python.
        resultado = simular_productor_consumidor(
            capacidad=capacidad,
            cantidad=cantidad,
            orden=orden
        )

        # Devuelve los resultados a la interfaz HTML.
        return jsonify(resultado)

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": str(error)
        }), 400

# Página visual del problema Productor-Consumidor
@app.get("/concurrencia/productor-consumidor")
def pagina_productor_consumidor():

    return render_template(
        "concurrencia/productor_consumidor.html"
    )


# =====================================================
# CONCURRENCIA: FILÓSOFOS COMENSALES
# =====================================================

@app.post("/api/filosofos")
def ejecutar_filosofos():

    try:
        # Recibe los parámetros enviados desde HTML.
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError(
                "Debes enviar datos JSON válidos."
            )

        # Obtiene la modalidad de ejecución.
        modo = datos.get("modo", "seguro")

        # Obtiene la cantidad de comidas.
        comidas = datos.get("comidas", 1)

        # Llama al algoritmo desarrollado en Python.
        resultado = simular_filosofos(
            modo=modo,
            comidas=comidas
        )

        # Devuelve los eventos a la interfaz.
        return jsonify(resultado)

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": str(error)
        }), 400
# ==============================================
# PÁGINA HTML: FILÓSOFOS COMENSALES
# ==============================================

@app.get("/concurrencia/filosofos")
def pagina_filosofos():

    return render_template(
        "concurrencia/filosofos.html"
    )


# =====================================================
# CONCURRENCIA: LECTORES - ESCRITORES
# =====================================================

@app.post("/api/lectores-escritores")
def ejecutar_lectores_escritores():

    try:
        # Recibe los parámetros enviados desde HTML.
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError(
                "Debes enviar datos JSON válidos."
            )

        # Obtiene las cantidades de procesos.
        lectores = datos.get("lectores", 3)
        escritores = datos.get("escritores", 2)

        # Política de prioridad seleccionada.
        prioridad = datos.get("prioridad", "lectores")

        # Ejecuta el algoritmo desarrollado en Python.
        resultado = simular_lectores_escritores(
            lectores=lectores,
            escritores=escritores,
            prioridad=prioridad
        )

        # Devuelve todos los eventos a la interfaz.
        return jsonify(resultado)

    except (ValueError, TypeError) as excepcion:

        return jsonify({
            "error": str(excepcion)
        }), 400

# ==============================================
# PÁGINA HTML: LECTORES - ESCRITORES
# ==============================================

@app.get("/concurrencia/lectores-escritores")
def pagina_lectores_escritores():

    return render_template(
        "concurrencia/lectores_escritores.html"
    )


# =====================================================
# CONCURRENCIA: BARBERO DORMILÓN
# =====================================================

@app.post("/api/barbero-dormilon")
def ejecutar_barbero():

    try:
        # Recibe la configuración enviada desde HTML.
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError(
                "Debes enviar datos JSON válidos."
            )

        # Parámetros del problema.
        sillas = datos.get("sillas", 3)
        clientes = datos.get("clientes", 10)
        duracion = datos.get("duracion", 3)
        llegada = datos.get("llegada", "intensa")

        # Ejecuta el algoritmo desarrollado en Python.
        resultado = simular_barbero(
            sillas=sillas,
            clientes=clientes,
            duracion=duracion,
            llegada=llegada
        )

        # Envía los eventos y resultados al navegador.
        return jsonify(resultado)

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": str(error)
        }), 400

# =====================================================
# PÁGINA HTML: BARBERO DORMILÓN
# =====================================================

@app.get("/concurrencia/barbero-dormilon")
def pagina_barbero():

    return render_template(
        "concurrencia/barbero_dormilon.html"
    )


# =====================================================
# CONCURRENCIA: PROBLEMA DE LOS FUMADORES
# =====================================================

@app.post("/api/fumadores")
def ejecutar_fumadores():

    try:
        # Recibe los datos enviados desde la interfaz.
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError(
                "Debes enviar datos JSON válidos."
            )

        # Parámetros de la simulación.
        rondas = datos.get("rondas", 9)
        duracion = datos.get("duracion", 3)
        modo = datos.get("modo", "rotativo")

        # Ejecuta el algoritmo de Python.
        resultado = simular_fumadores(
            rondas=rondas,
            duracion=duracion,
            modo=modo
        )

        # Devuelve los eventos para la interfaz visual.
        return jsonify(resultado)

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": str(error)
        }), 400


# =====================================================
# PÁGINA HTML: PROBLEMA DE LOS FUMADORES
# =====================================================

@app.get("/concurrencia/fumadores")
def pagina_fumadores():

    return render_template(
        "concurrencia/fumadores.html"
    )

# ==============================================
# GESTIÓN DE MEMORIA
# ==============================================

@app.get('/memoria')
def pagina_memoria():
    return render_template('memoria/index.html')


@app.post('/api/memoria')
def ejecutar_memoria():
    try:
        datos = request.get_json(silent=True)

        if not isinstance(datos, dict):
            raise ValueError('Debes enviar datos JSON válidos.')

        resultado = simular_memoria(
            procesos=datos.get('procesos'),
            modalidad=datos.get('modalidad', 'fija'),
            memoria_total=datos.get('memoria_total', 40),
            memoria_so=datos.get('memoria_so', 10),
            particiones=datos.get('particiones'),
            algoritmo=datos.get('algoritmo', 'FIRST_FIT')
        )

        return jsonify(resultado)

    except (ValueError, TypeError) as error:
        return jsonify({'error': str(error)}), 400

if __name__ == '__main__':
    app.run(debug=True)
