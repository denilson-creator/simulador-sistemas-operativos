# SO-SIMULADOR

**Simulador educativo de Sistemas Operativos desarrollado con Python, Flask, HTML, CSS y JavaScript.**

El proyecto permite estudiar la **gestión de procesos y planificación de CPU**, la **gestión de memoria** y cinco **problemas clásicos de concurrencia** mediante representaciones visuales que pueden reproducirse, pausarse, reiniciarse y analizarse paso a paso.

## 1. Requisitos

- Python 3 con `pip` (se recomienda Python 3.10 o superior).
- Un navegador moderno, como Google Chrome o Microsoft Edge.
- Visual Studio Code (recomendado para revisar y editar el proyecto).
- Flask, indicado en `requirements.txt` (`Flask>=3.0,<4.0`).

## 2. Instalación y ejecución en Windows

1. Abre la carpeta `simulador-sistemas-operativos` en Visual Studio Code.
2. Abre una terminal de PowerShell en la **carpeta raíz del proyecto**, donde está `app.py`.
3. Instala la dependencia:

   ```powershell
   py -m pip install -r requirements.txt
   ```

4. Inicia el servidor:

   ```powershell
   py app.py
   ```

5. Abre en el navegador:

   **http://127.0.0.1:5000/**

6. Para detener el servidor, presiona `Ctrl + C` en la terminal.

> **Importante:** no abras los archivos HTML con doble clic. Debes ingresar mediante Flask para que funcionen las rutas, las plantillas y las API. El modo de depuración de `app.py` está destinado al desarrollo local, no a desplegar el proyecto públicamente.

## 3. Módulos implementados

### A. Gestión de procesos y planificación de CPU

**Página:** `http://127.0.0.1:5000/`

El motor de planificación se encuentra en `planificacion/engine.py` e implementa:

| Algoritmo | Funcionamiento |
| --- | --- |
| **FCFS** (First Come, First Served) | Atiende los procesos según el orden de llegada. |
| **SJF** (Shortest Job First) | Selecciona el proceso disponible con menor duración; no expropiativo. |
| **SRTF** (Shortest Remaining Time First) | Prioriza el menor tiempo restante; expropiativo. |
| **Round Robin (RR)** | Distribuye la CPU por turnos utilizando un *quantum*. |

Funciones principales:

- Ingresar y editar procesos con identificador (**PID**), tiempo de llegada y duración.
- Seleccionar la política de planificación; configurar el *quantum* en Round Robin.
- Importar procesos desde archivos TXT o CSV compatibles.
- Observar la ejecución paso a paso, el uso de CPU, las colas y el diagrama de Gantt.
- Consultar los resultados y métricas producidos por el motor Python.

**Límites del motor:** entre 1 y 100 procesos; llegada entera de 0 a 100000; duración entera de 1 a 1000; *quantum* entero de 1 a 1000. El motor limita también la duración global de la simulación.

**Ejemplo de archivo de importación:**

```text
PID,llegada,duracion
P0,0,6
P1,1,3
P2,3,2
P3,5,4
```

La importación admite separadores por comas, punto y coma o tabulaciones. Se incluyen ejemplos en `ejemplos/procesos.txt` y `ejemplos/procesos_50_ejemplo.txt`.

### B. Gestión de memoria

**Página:** `http://127.0.0.1:5000/memoria`

El motor se encuentra en `memoria/engine.py` e implementa:

- Particionamiento fijo y dinámico.
- Asignación mediante First Fit, Best Fit, Worst Fit y Next Fit.
  - **First Fit:** selecciona el primer espacio libre suficiente.
  - **Best Fit:** selecciona el espacio libre más pequeño que pueda contener el proceso.
  - **Worst Fit:** selecciona el espacio libre de mayor tamaño.
  - **Next Fit:** continúa la búsqueda desde la posición posterior a la última asignación y vuelve al inicio al llegar al final de la memoria.
- Atención de solicitudes de memoria en orden FCFS.
- Cálculo de fragmentación interna y externa.
- Liberación automática de los espacios cuando termina la permanencia de cada proceso.
- Historial de estados de memoria para reproducir la simulación paso a paso.
- Visualización del espacio solicitado y del espacio reservado, incluyendo el número de partición y las direcciones de memoria.
- Tabla de estados de los procesos: pendiente de llegada, esperando asignación, en memoria y liberado.
- Indicador de utilización máxima de la memoria disponible.

En la configuración de particiones fijas, el sistema puede distribuir la memoria disponible en partes iguales y asignar el sobrante a la última partición. También permite ajustar manualmente los tamaños, siempre que la suma coincida con la memoria disponible.

El campo **Tiempo de permanencia en memoria** (`permanencia`) indica cuántas unidades de tiempo permanece un proceso cargado en RAM antes de liberar su espacio. No representa la ráfaga de CPU del módulo de planificación. El motor también acepta la antigua clave `duracion` para mantener compatibilidad con solicitudes anteriores.

### C. Problemas clásicos de concurrencia

**Menú:** `http://127.0.0.1:5000/concurrencia`

| Problema | Archivo de lógica Python | Características |
| --- | --- | --- |
| **Productor–Consumidor** | `concurrencia/productor_consumidor.py` | Búfer limitado, producción, consumo, cola FIFO y representación de contadores tipo semáforo. |
| **Filósofos comensales** | `concurrencia/filosofos.py` | Cinco filósofos, cinco tenedores, solución segura y demostración de interbloqueo. |
| **Lectores–Escritores** | `concurrencia/lectores_escritores.py` | Acceso simultáneo de lectores, escritura exclusiva y prioridad a lectores o escritores. |
| **Barbero Dormilón** | `concurrencia/barbero_dormilon.py` | Barbero dormido o atendiendo, sillas limitadas, cola de clientes y retiros. |
| **Fumadores** | `concurrencia/fumadores.py` | Un agente, tres fumadores, recursos compartidos y selección rotativa o pseudoaleatoria. |

Todas estas páginas incluyen controles para preparar la simulación, avanzar por eventos, reproducir, pausar y reiniciar, además de indicadores visuales y registro de operaciones.

## 4. Acceso a la aplicación publicada

La versión desplegada para demostración académica está disponible en Render:

**https://simulador-sistemas-operativos.onrender.com**

La instancia gratuita puede tardar unos segundos en responder cuando vuelve a activarse después de un periodo sin uso.

## 5. Estructura del proyecto

```text
simulador-so/
├── app.py                         # Servidor Flask, páginas y API
├── requirements.txt               # Dependencia de Flask
├── README.md                      # Guía del proyecto
│
├── planificacion/
│   ├── __init__.py
│   └── engine.py                  # Gestión de procesos y planificación CPU
│
├── memoria/
│   ├── __init__.py
│   └── engine.py                  # Particiones y asignación de memoria
│
├── concurrencia/
│   ├── __init__.py
│   ├── productor_consumidor.py
│   ├── filosofos.py
│   ├── lectores_escritores.py
│   ├── barbero_dormilon.py
│   └── fumadores.py
│
├── templates/
│   ├── planificacion/
│   │   └── index.html
│   ├── memoria/
│   │   └── index.html
│   └── concurrencia/
│       ├── index.html
│       ├── productor_consumidor.html
│       ├── filosofos.html
│       ├── lectores_escritores.html
│       ├── barbero_dormilon.html
│       └── fumadores.html
│
├── static/
│   ├── css/
│   │   ├── styles.css
│   │   ├── memoria.css
│   │   └── concurrencia.css
│   └── js/
│       ├── interfaz.js
│       ├── memoria.js
│       ├── concurrencia.js
│       ├── filosofos.js
│       ├── lectores_escritores.js
│       ├── barbero_dormilon.js
│       └── fumadores.js
│
├── ejemplos/
│   ├── procesos.txt
│   └── procesos_50_ejemplo.txt
└── tests/
    └── test_memoria.py              # Pruebas de políticas de asignación
```

Esta estructura corresponde a la **versión organizada**, después de retirar los respaldos de código antiguo y los archivos temporales. Si aún aparecen `original/`, `static/css/original.css` o `__pycache__/` en tu computadora, no forman parte de los archivos necesarios para ejecutar el simulador actual. Las carpetas `__pycache__/` pueden regenerarse automáticamente al ejecutar Python.

## 6. Direcciones de las páginas y API

| Página web | Ruta |
| --- | --- |
| Gestión de procesos y planificación CPU | `/` |
| Gestión de memoria | `/memoria` |
| Menú de concurrencia | `/concurrencia` |
| Productor–Consumidor | `/concurrencia/productor-consumidor` |
| Filósofos comensales | `/concurrencia/filosofos` |
| Lectores–Escritores | `/concurrencia/lectores-escritores` |
| Barbero Dormilón | `/concurrencia/barbero-dormilon` |
| Fumadores | `/concurrencia/fumadores` |

Las API reciben solicitudes **POST** con JSON y devuelven resultados y eventos en JSON:

```text
/api/planificar
/api/memoria
/api/productor-consumidor
/api/filosofos
/api/lectores-escritores
/api/barbero-dormilon
/api/fumadores
```

Flask recibe los datos, llama al algoritmo Python correspondiente y devuelve los resultados. JavaScript los representa en la página; no vuelve a calcular la política de planificación ni las reglas de sincronización.

## 7. Cómo comprobar los módulos

Para ejecutar las pruebas automatizadas de las políticas de gestión de memoria (incluidas pruebas específicas de Next Fit en particiones fijas y dinámicas), utiliza desde la carpeta raíz:

```powershell
py -m unittest discover -s tests -v
```

Desde la carpeta raíz del proyecto, también puedes ejecutar cada algoritmo de concurrencia por separado:

```powershell
py -m concurrencia.productor_consumidor
py -m concurrencia.filosofos
py -m concurrencia.lectores_escritores
py -m concurrencia.barbero_dormilon
py -m concurrencia.fumadores
```

Después, ejecuta `py app.py` y comprueba cada página desde el menú **Concurrencia**. Verifica los estados visuales, el registro de eventos y los botones de reproducción.

## 8. ¿Cómo funciona la simulación?

Este es un **simulador didáctico basado en eventos y tiempo lógico**. Los algoritmos de Python generan una secuencia de estados o acontecimientos, y JavaScript los reproduce de forma visual.

- **No ejecuta procesos reales compitiendo por la CPU** del equipo.
- **No crea hilos concurrentes reales** para los problemas clásicos.
- Los semáforos, recursos compartidos, bloqueos y accesos son representaciones de sus reglas de sincronización.
- En concurrencia, un clic en **Siguiente paso** representa un *evento*, que no necesariamente equivale a una unidad de tiempo.
- La velocidad de animación del navegador es independiente del tiempo lógico que calcula Python.

Esta separación permite comprender el comportamiento de los algoritmos de manera controlada y reproducible.

## 9. ¿Qué archivo modificar según la necesidad?

| Necesidad | Archivo o carpeta |
| --- | --- |
| Cambiar la gestión de procesos y los algoritmos de CPU | `planificacion/engine.py` |
| Cambiar la asignación y liberación de memoria | `memoria/engine.py` |
| Modificar la interfaz de gestión de memoria | `templates/memoria/`, `static/css/memoria.css` y `static/js/memoria.js` |
| Cambiar un algoritmo de concurrencia | Archivo correspondiente en `concurrencia/` |
| Modificar rutas, recepción de parámetros o API | `app.py` |
| Modificar títulos, campos o estructura de una pantalla | `templates/` |
| Cambiar colores y distribución visual | `static/css/` |
| Cambiar animaciones, eventos visuales o controles | `static/js/` |
| Añadir archivos de ejemplo de planificación | `ejemplos/` |

**Criterio de mantenimiento:** cuando una función o estilo existente necesite mejorarse, se debe reemplazar la sección correspondiente en lugar de añadir copias o reglas duplicadas. Los algoritmos, las vistas y los controles deben permanecer separados por responsabilidad.

## 10. Solución de problemas frecuentes

- **No abre la página:** verifica que `py app.py` siga ejecutándose y entra a `http://127.0.0.1:5000/`.
- **`ModuleNotFoundError: No module named 'flask'`:** ejecuta `py -m pip install -r requirements.txt`.
- **El botón no ejecuta la simulación:** revisa que Flask esté activo y que no haya errores en la consola del navegador (F12) o en la terminal.
- **Los cambios de CSS o JavaScript no aparecen:** guarda el archivo y actualiza con `Ctrl + F5`.
- **No encuentra un módulo Python:** abre la terminal en la carpeta `simulador-sistemas-operativos`, no dentro de `concurrencia/`.

---

**Estado del proyecto:** gestión de procesos y planificación de CPU, gestión de memoria y cinco simuladores clásicos de concurrencia implementados. Proyecto orientado al aprendizaje y la demostración académica de conceptos de Sistemas Operativos.
