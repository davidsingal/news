# Especificaciones

Estado: primera versión, 18 de diciembre de 2026.

## Objetivo

Una portada de uso personal que muestre lo importante del día en los temas que interesan a su dueño y lleve al medio original para leerlo.

## Páginas

| Ruta | Contenido |
| --- | --- |
| `/` | Hasta 10 destacadas entre todas las secciones y, debajo, 4 titulares más por sección |
| `/seccion/<id>` | Hasta 10 noticias de una sección |

Una noticia no se repite dentro de la portada.

## Secciones

Cada sección se identifica con una bandera del Código Internacional de Señales.

| Sección | `id` | Bandera | Antigüedad máxima | Prioriza |
| --- | --- | --- | --- | --- |
| Venturada y Sierra Norte | `venturada` | V | 21 días | Venturada y los pueblos de la A-1, de San Agustín del Guadalix a Buitrago |
| Tarragona | `tarragona` | T | 5 días | Puerto, amarres, temporales |
| España | `nacional` | N | 2 días | |
| Internacional | `internacional` | I | 2 días | |
| Fútbol | `futbol` | F | 2 días | |
| Náutica | `nautica` | M (mar) | 14 días | Mediterráneo, amarres, normativa, seguridad |
| Tecnología | `tecnologia` | E | 3 días | |
| Programación | `programacion` | P | 10 días | TypeScript, Node, React, Next.js, Vite, Docker |

Las fuentes de cada una están en `lib/sections.ts`.

## Cada noticia

- El titular y el nombre del medio enlazan a la noticia original, en otra pestaña.
- Si varios medios cubren la misma historia, sale una vez y «También en» enlaza a los demás.
- Si llega por Google News se indica «vía Google News». El enlace pasa por Google antes de abrir el medio.
- Se avisa cuando está en catalán o en inglés. No se traduce.
- Se muestra un resumen corto (220 caracteres como máximo) y la foto si el feed los incluye.

## Orden

Puntuación dentro de una sección:

```
peso de la fuente × frescura × posición × temas × cobertura
```

- **Frescura**: se reduce a la mitad cada cierto número de horas, distinto por sección (`halfLifeHours`).
- **Posición**: los primeros puestos del feed puntúan algo más. Nunca resta más de un 35 %, porque muchos feeds son cronológicos.
- **Temas**: cada sección sube o baja noticias según las palabras del titular (tabla siguiente). Si coinciden varios, se aplican la mayor subida y la mayor bajada.
- **Cobertura**: +60 % por cada medio adicional que publica la historia, hasta 3.

| Sección | Sube | Baja |
| --- | --- | --- |
| Venturada y Sierra Norte | Servicios y sucesos ×1,6 · Venturada ×1,5 | Agenda ×0,7 · Trámites ×0,4 |
| Tarragona | Puerto y barco ×1,6 · Meteorología ×1,4 | |
| España | | Opinión ×0,6 · Deporte ×0,2 |
| Internacional | | Famosos y virales ×0,4 |
| Fútbol | | Directos y relleno ×0,4 |
| Náutica | Útil a bordo ×1,5 | Regatas ×0,75 |
| Tecnología | | Juegos ×0,6 · Compras ×0,3 |
| Programación | Tu stack ×1,6 · Desarrollo ×1,3 | Eventos ×0,4 |

**Reparto entre fuentes**: cada una coloca como máximo 3 noticias antes de dar paso a las demás (2 en Venturada, 4 en Fútbol, sin límite práctico en Tarragona, que solo tiene dos). Las que exceden el límite pasan al final, no se pierden.

Los avisos de dos ayuntamientos nunca se unen, aunque tengan el mismo titular.

`pnpm rank` muestra la puntuación y los temas de cada noticia en directo. `pnpm rank venturada` lo limita a una sección.

Para las 10 destacadas, la puntuación se calcula en relación con la mejor noticia de su sección y vuelve a premiar la cobertura y tener foto. Entra primero una de cada sección; los huecos restantes van a las mejores, con un máximo de 2 por sección.

## Actualización y fallos

- Las páginas se regeneran como mucho cada 15 minutos, cuando alguien las visita. Tras un rato sin visitas, la primera puede mostrar la versión anterior mientras se genera la nueva.
- Una fuente que falla o tarda más de 6 segundos se omite, y el pie de página la nombra.
- Si fallan todas, se sigue sirviendo la última versión buena.

## Publicación

- `main` se publica en producción y cada rama subida a GitHub recibe una URL de prueba.
- Lo hace la integración de Vercel con GitHub. No hay GitHub Actions.

## Privacidad

- La web pide a los buscadores que no la indexen, pero cualquiera con la dirección puede verla.
- Sin cookies, analítica ni cuentas.
- Las fotos se cargan desde los servidores de cada medio, que por tanto ven la IP del visitante.

## Sin hacer todavía

- Resúmenes con IA, búsqueda, guardar o marcar como leído, avisos y tiempo o estado de la mar.
