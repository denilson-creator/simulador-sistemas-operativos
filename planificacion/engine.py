"""Motor determinista de planificación CPU; un paso equivale a una unidad de tiempo."""
from collections import deque

MAX_PROCESOS = 100
MAX_TIEMPO = 100000


def planificar(procesos, politica='FCFS', quantum=2):
    if not isinstance(procesos, list) or not 1 <= len(procesos) <= MAX_PROCESOS:
        raise ValueError('Introduce entre 1 y 100 procesos.')
    if politica not in ('FCFS', 'SJF', 'SRTF', 'RR'):
        raise ValueError('Política no válida.')
    if isinstance(quantum, bool) or not isinstance(quantum, int) or not 1 <= quantum <= 1000:
        raise ValueError('El quantum debe ser un entero entre 1 y 1000.')
    datos = []
    ids = set()
    for i, p in enumerate(procesos):
        if not isinstance(p, dict):
            raise ValueError(f'Proceso {i + 1} inválido.')
        pid = str(p.get('pid', '')).strip()
        llegada = p.get('llegada')
        duracion = p.get('duracion')
        if not pid or len(pid) > 25 or pid in ids:
            raise ValueError('Cada proceso necesita un identificador único de hasta 25 caracteres.')
        if any(isinstance(v, bool) or not isinstance(v, int) for v in (llegada, duracion)):
            raise ValueError('Llegada y duración deben ser enteros.')
        if not (0 <= llegada <= MAX_TIEMPO and 1 <= duracion <= 1000):
            raise ValueError('Llegada: 0–100000. Duración: 1–1000.')
        ids.add(pid)
        datos.append({'pid': pid, 'llegada': llegada, 'duracion': duracion,
                      'restante': duracion, 'inicio': None, 'fin': None, 'orden': i})
    datos.sort(key=lambda p: (p['llegada'], p['orden']))
    # Límite para evitar bloqueos del navegador y del servidor.
    total = sum(p['duracion'] for p in datos)
    if max(p['llegada'] for p in datos) + total > MAX_TIEMPO:
        raise ValueError('Simulación demasiado larga: reduce llegadas o duraciones.')

    tiempo = 0
    terminados = 0
    siguiente = 0
    cola = deque()
    actual = None
    usado_quantum = 0
    pasos = []
    segmentos = []

    while terminados < len(datos):
        # Se incorporan procesos que ya llegaron, en orden estable.
        while siguiente < len(datos) and datos[siguiente]['llegada'] <= tiempo:
            cola.append(datos[siguiente])
            siguiente += 1

        if politica == 'SRTF':
            disponibles = [p for p in datos if p['llegada'] <= tiempo and p['restante'] > 0]
            actual = min(disponibles, key=lambda p: (p['restante'], p['llegada'], p['orden'])) if disponibles else None
        elif actual is None:
            if politica == 'SJF' and cola:
                actual = min(cola, key=lambda p: (p['duracion'], p['llegada'], p['orden']))
                cola.remove(actual)
            elif cola:
                actual = cola.popleft()
            usado_quantum = 0

        pid = actual['pid'] if actual else None
        if actual is not None:
            if actual['inicio'] is None:
                actual['inicio'] = tiempo
            actual['restante'] -= 1
            usado_quantum += 1

        tiempo += 1
        if not segmentos or segmentos[-1]['pid'] != pid:
            segmentos.append({'pid': pid, 'inicio': tiempo - 1, 'fin': tiempo})
        else:
            segmentos[-1]['fin'] = tiempo

        # Incorporar llegadas al final de este intervalo ANTES de reenlistar RR.
        while siguiente < len(datos) and datos[siguiente]['llegada'] <= tiempo:
            cola.append(datos[siguiente]); siguiente += 1

        if actual is not None and actual['restante'] == 0:
            actual['fin'] = tiempo
            terminados += 1
            actual = None
            usado_quantum = 0
        elif politica == 'RR' and actual is not None and usado_quantum >= quantum:
            cola.append(actual)
            actual = None
            usado_quantum = 0

        if politica == 'SRTF':
            esperando = [p['pid'] for p in datos if p['llegada'] <= tiempo and p['restante'] > 0 and p is not actual]
            # Se calcula el estado al cierre del intervalo; la decisión siguiente se toma en la iteración posterior.
        else:
            esperando = [p['pid'] for p in cola]
        pasos.append({'tiempo': tiempo, 'pid': pid, 'cola': esperando,
                      'restantes': {p['pid']: p['restante'] for p in datos},
                      'terminados': [p['pid'] for p in datos if p['fin'] is not None],
                      'completados': terminados})
        if tiempo >= MAX_TIEMPO and terminados < len(datos):
            raise ValueError('Se excedió el tiempo máximo de simulación.')

    resultado = []
    for p in sorted(datos, key=lambda p: p['orden']):
        retorno = p['fin'] - p['llegada']
        resultado.append({'pid': p['pid'], 'llegada': p['llegada'], 'duracion': p['duracion'],
                          'inicio': p['inicio'], 'fin': p['fin'],
                          'espera': retorno - p['duracion'], 'retorno': retorno,
                          'respuesta': p['inicio'] - p['llegada']})
    n = len(datos)
    return {'politica': politica, 'quantum': quantum, 'procesos': resultado,
            'segmentos': segmentos, 'pasos': pasos, 'tiempo_total': tiempo,
            'cpu_utilizacion': round(100 * total / tiempo, 2),
            'promedio_espera': round(sum(p['espera'] for p in resultado) / n, 2),
            'promedio_retorno': round(sum(p['retorno'] for p in resultado) / n, 2)}
