# Recorridas · Antártico Ice SRL

Registro de recorridas de la planta elaboradora de hielo en Paraná 4368/70, Munro. El producto es hielo marca Cubito.

## Cómo correrla

Desde esta carpeta:

```bash
npm install
npm run build
env -u DATABASE_URL npm start
```

Queda en http://127.0.0.1:3456

`npm start` escucha solo en `127.0.0.1`, puerto `3456`.

Si en el entorno hay un `DATABASE_URL` de otra base, el `env -u` evita usarla. Sin esa variable, la app usa PGlite en memoria mientras el proceso está vivo. Al publicarla, `cursor-app.json` pide Postgres y los datos quedan entre sesiones.

## Qué hace

- Datos de la visita: fecha, hora, quién recorre, quién atiende, sectores.
- Lo que está en orden y desvíos (sector, observación, severidad, foto, plan con responsable, plazo y estado).
- Seguimiento de desvíos abiertos de visitas anteriores.
- Informe de visita para imprimir o guardar en PDF (`window.print()`).

Severidades: observación, menor, mayor, crítica. Estados del plan: abierto, en curso, cerrado.

Las fotos se achican en el navegador y se guardan como data URL en la base.
