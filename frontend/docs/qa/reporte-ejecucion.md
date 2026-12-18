# Informe de pruebas del 7 de julio de 2026

Este informe recoge los resultados de esa fecha. Consulta la [lista de pruebas](checklist-sistema-completo.md) para ver el estado de cada caso.

## Alcance

La revisión amplió las pruebas de cotización y registro en Vitest, Playwright y pytest. El entorno local permitió ejecutar las pruebas de la web y verificar la sintaxis de Python. Faltaba el intérprete necesario para ejecutar pytest.

## Casos añadidos

Frontend:

- 30 casos unitarios con descripciones que coinciden o discrepan con el tipo de contenido.
- Sobres que conservan medidas, fragilidad u orientación de un paquete anterior. El formulario debe ignorar esos valores.
- Paquetes sin base y electrodomésticos con una orientación insegura.
- Cotización y registro público con el mismo origen y destino.
- Cotización de sobres sin medidas ni selector 3D y registro con un tipo de contenido incorrecto.
- Las pruebas detectaron un error al clasificar alimentos en plural. La corrección incorporó `conservas`, `galletas`, `fideos`, `huevos` y otros plurales.

Backend:

- Rechazar paquetes con alguna dimensión igual a cero o sin `orientacion_base`.
- Asignar `None` a `orientacion_base` en sobres con documentos.
- Validar la orientación de los electrodomésticos según la base elegida.

## Resultados

| Comando | Resultado |
|---|---|
| `npm run test -- shipmentValidation publicShipment` | 49 pruebas aprobadas |
| `npm run test` | 65 pruebas aprobadas |
| `npm run test:e2e -- validacion-entradas.spec.js` | 12 escenarios aprobados |
| `npm run test:e2e` | 30 escenarios aprobados |
| `npm run build` | Aprobado |
| `npm run lint` | 0 errores, 104 advertencias preexistentes |
| `compileall` en los archivos modificados del backend | Aprobado |
| `pytest app/tests/test_validations.py app/tests/test_optimization_restrictions.py` | Bloqueado por un error del entorno virtual |

## Bloqueo de pytest

El entorno virtual de `C:\Users\angel\Desktop\CarmencitaExpress` apuntaba a este ejecutable:

```text
C:\Users\angel\AppData\Local\Programs\Python\Python311\python.exe
```

El equipo no tenía ese archivo. El comando `python` falló y `py` no encontró ninguna instalación. Para verificar la sintaxis, el equipo de pruebas usó `compileall` con el intérprete de Codex.

## Observaciones

- Playwright completó las pruebas de validación.
- Vite advirtió sobre el tamaño del archivo que incluye Three.js y React Three Fiber.
- La mayoría de las advertencias de ESLint correspondían a importaciones de `React` y variables `error` sin uso.
- La revisión no incluyó cambios en pagos, Yape, RENIEC, SUNAT ni Lycet.

## Pendientes de esa fecha

- Recrear el entorno virtual con Python 3.11 y ejecutar la suite completa de pytest.
- Repetir todos los flujos de Playwright para una nueva certificación.
- Revisar las advertencias de ESLint en otra tarea.
