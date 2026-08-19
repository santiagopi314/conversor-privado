# Conversor Privado

Herramientas gratis para trabajar con PDFs e imágenes, con un diferencial claro frente a iLovePDF o Smallpdf: **tus archivos nunca se suben a un servidor — todo se procesa en tu navegador.**

> Gratis, sin subir tus archivos, 100% privado.

## Herramientas del MVP

1. **Unir PDFs** — combinar varios PDFs en uno.
2. **Comprimir** — reducir el peso de imágenes y PDFs.
3. **PDF → Imágenes** — exportar páginas como JPG/PNG.
4. **Imágenes → PDF** — varias fotos a un solo PDF.

Todas corren 100% del lado del cliente, sin backend de procesamiento.

## Stack

- [Astro](https://astro.build) + [React](https://react.dev) (islas interactivas)
- [Tailwind CSS](https://tailwindcss.com)
- [pdf-lib](https://pdf-lib.js.org), [pdf.js](https://mozilla.github.io/pdf.js/), [browser-image-compression](https://github.com/Donaldcwl/browser-image-compression), [jsPDF](https://github.com/parallax/jsPDF)

## Desarrollo

```sh
npm install
npm run dev
```

| Comando           | Acción                                        |
| ------------------ | ---------------------------------------------- |
| `npm install`       | Instala las dependencias                       |
| `npm run dev`       | Levanta el servidor local en `localhost:4321`  |
| `npm run build`     | Genera el sitio de producción en `./dist/`     |
| `npm run preview`   | Previsualiza el build de producción            |

## Arquitectura

```
Usuario  →  Navegador (esta web)
                 │
                 ├─ Elige archivos (nunca salen de su compu)
                 ├─ pdf-lib / pdf.js procesan TODO acá
                 └─ Descarga el resultado
```

No hay servidor procesando archivos: el hosting solo sirve archivos estáticos.

## Contribuir

Los issues y PRs son bienvenidos. Este es un proyecto open source (MIT).

## Licencia

[MIT](LICENSE)
