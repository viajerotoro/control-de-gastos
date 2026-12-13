# 💰 Control de gastos

Aplicación web para registrar ingresos y gastos personales y ver en qué se va la plata. Hecha con **HTML, CSS y JavaScript puro**, sin librerías ni servidor.

**👉 Probala acá:** https://viajerotoro.github.io/control-de-gastos/

| Escritorio | Celular |
|---|---|
| ![Escritorio](capturas/escritorio.png) | <img src="capturas/celular.png" width="260"> |

## Qué hace

- **Cargar movimientos:** gastos o ingresos, con descripción, monto, categoría y fecha. Valida los datos antes de guardar.
- **Editar y borrar** cualquier movimiento.
- **Resumen:** total de ingresos, total de gastos y saldo.
- **Gráfico de gastos por categoría**, dibujado a mano con `<canvas>` (sin librerías), con porcentajes.
- **Filtros combinables:** buscador por texto, mes, tipo y categoría. El resumen y el gráfico se actualizan con los filtros.
- **Guardado automático** en el navegador con `localStorage`: los datos quedan aunque se cierre la página.
- **Exportar a CSV** para abrir los movimientos en Excel o Google Sheets.
- **Diseño adaptable** a celular y computadora.

## Qué practiqué

- Manipulación del DOM y **eventos** (incluida la delegación de eventos en la lista).
- Métodos de arreglos: `filter`, `map`, `reduce`, `sort`, `find`.
- Persistencia con `localStorage` y `JSON`.
- Dibujo en **Canvas 2D**.
- Formato de moneda con `Intl.NumberFormat`.
- Seguridad básica: el texto que escribe el usuario se escapa antes de mostrarlo.
- CSS con **Grid**, **Flexbox**, variables y *media queries*.

## Cómo usarla en tu compu

No hace falta instalar nada: descargá el proyecto y abrí `index.html` en el navegador.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | Estructura de la página |
| `estilo.css` | Diseño y versión para celular |
| `app.js` | Toda la lógica, comentada paso a paso |

## Autor

Ramiro Noé Bär · Córdoba, Argentina · [GitHub](https://github.com/viajerotoro)
