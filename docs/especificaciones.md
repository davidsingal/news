# Especificaciones

Estado: primera versión, 18 de diciembre de 2026.

## Objetivo

Una portada de uso personal que muestre lo importante del día en los temas que interesan a su dueño y lleve al medio original para leerlo.

## Páginas

| Ruta | Contenido |
| --- | --- |
| `/` | Resumen del día: avisos, tiempo del fin de semana en Tarragona, hasta 5 destacadas y un bloque por sección con 4 noticias y «Ver todo» |
| `/seccion/<id>` | Hasta 16 noticias de una sección |

Una noticia no se repite dentro de la portada. Los bloques alternan dos composiciones: cuatro columnas con foto, o una noticia grande con tres titulares al lado. La grande es la mejor de las 4 que tenga foto o, si ninguna tiene, la primera.

Cada sección abre con una noticia grande, sigue con 3 tarjetas y termina con una lista con miniaturas. En móvil, las noticias secundarias se reducen a titular y miniatura, y sin foto el titular ocupa todo el ancho.

El menú de secciones queda fijo arriba al bajar. En móvil se desliza hacia los lados y se coloca solo en la sección actual.

Una dirección que no existe muestra una página 404 en español.

## Secciones

| Sección | `id` | Antigüedad máxima | Prioriza |
| --- | --- | --- | --- |
| Venturada y Sierra Norte | `venturada` | 21 días | Venturada y los pueblos de la A-1, de San Agustín del Guadalix a Buitrago |
| Tarragona | `tarragona` | 7 días | Mar, tiempo, puerto y planes en familia |
| España | `nacional` | 2 días | |
| Internacional | `internacional` | 2 días | |
| Fútbol | `futbol` | 2 días | |
| Náutica | `nautica` | 14 días | Seguridad, amarres, normativa, mantenimiento, Mediterráneo |
| Ciencia | `ciencia` | 7 días | |
| Tecnología | `tecnologia` | 3 días | |
| Programación | `programacion` | 10 días | TypeScript, Node, React, Next.js, Vite, Docker |

Las fuentes de cada una están en `lib/sections.ts`.

## Cada noticia

- El titular enlaza a la noticia original, en otra pestaña. Los lectores de pantalla lo avisan.
- Si varios medios cubren la misma historia, sale una vez. El titular despliega entonces la lista de medios, con el titular original y el idioma de cada uno, para elegir cuál abrir. Sin JavaScript la lista está siempre a la vista.
- Dos medios que enlazan a la misma página, como GitHub Blog y Lobsters, cuentan como una sola fuente.
- Si llega por Google News se indica «vía Google News». El enlace pasa por Google antes de abrir el medio.
- Se avisa cuando el original está en catalán o en inglés.
- Se muestra un resumen corto (220 caracteres como máximo) y la foto si el feed los incluye. Si no hay foto o no carga, su hueco muestra el nombre de la sección en grande.

### Textos en español

Claude escribe solo donde aporta algo:

| Noticia | Titular y resumen |
| --- | --- |
| Varios medios | Propios, a partir de 5 medios como máximo: titular de hasta 90 caracteres y resumen de hasta 240 |
| Un medio en catalán o inglés | Traducidos, sin reescribir |
| Un medio en español | Los del medio |

- Solo usa los titulares y resúmenes de los feeds. Si ninguno trae resumen, no se escribe.
- La web rechaza un texto demasiado largo, con enlaces o HTML, o con una cifra que no esté en sus fuentes. En su lugar se ve el titular original.
- Se escriben los de las 16 noticias visibles de cada sección. Un texto se conserva mientras no cambien sus fuentes. Para rehacerlos todos, se sube `VERSION` en `lib/texts.ts`.
- El pie avisa de que los escribe una IA y pueden tener errores.

## Avisos de AEMET

- La portada abre con los avisos de Venturada (zona «Sierra de Madrid») y Tarragona (zona «Litoral norte de Tarragona»). Cada una de esas dos secciones muestra solo los suyos.
- Cada aviso indica nivel, fenómeno y horario. Primero los más graves; los terminados desaparecen.
- Se consultan al abrir la página y cada 5 minutos mientras está a la vista, con una antigüedad máxima de unos 5 minutos. Se muestra la hora de la consulta.
- «Sin avisos» solo aparece si AEMET ha respondido. Si la consulta falla, se dice y se enlaza a AEMET.
- Un aviso con un texto que la web no entiende se muestra tal cual.

## Mar y tiempo en Tarragona

- La página de Tarragona muestra 7 días de oleaje, viento en nudos con rachas, cielo, lluvia y temperatura, y la temperatura del agua. El fin de semana (viernes a domingo) va destacado. En móvil se ven hoy y el fin de semana, y un botón muestra el resto.
- La portada resume solo el fin de semana más próximo, bajo los avisos.
- Son los valores máximos del día en un punto del mar frente al puerto, según Open-Meteo. El estado de la mar usa la escala Douglas.
- Es orientativo: se enlaza a la predicción costera de AEMET y a Puertos del Estado, que son las fuentes oficiales.
- Se actualiza como mucho cada hora. Si el servicio falla, el panel no aparece.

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
| Venturada y Sierra Norte | Servicios y sucesos ×1,6 · Venturada ×1,5 · Niños pequeños ×1,5 | Agenda ×0,7 · Otras edades ×0,6 · Trámites ×0,4 · Felicitaciones ×0,2 |
| Tarragona | Guía del fin de semana ×4 · Mar y tiempo ×2 · Niños pequeños ×2 · Puerto y barco ×1,7 · Planes en familia ×1,6 · Moverse y servicios ×1,3 | Otras edades ×0,6 · Política y empresa ×0,5 · Felicitaciones ×0,2 |
| España | | Opinión ×0,6 · Directos ×0,4 · Deporte ×0,2 |
| Internacional | | Famosos y virales ×0,4 · Directos ×0,4 |
| Fútbol | | Directos y relleno ×0,4 |
| Náutica | Seguridad y avisos ×1,6 · Normativa y amarres ×1,5 · Mantenimiento y maniobra ×1,4 · Mediterráneo ×1,4 · Velero pequeño ×1,4 · Crucero en familia ×1,4 | Sector ×0,6 · Regatas ×0,5 · Motor y grandes yates ×0,4 |
| Ciencia | | Opinión ×0,6 · Curiosidades ×0,4 |
| Tecnología | | Juegos ×0,6 · Compras ×0,3 |
| Programación | Tu stack ×1,6 · Desarrollo ×1,3 | Eventos ×0,4 |

**Reparto entre fuentes**: cada una coloca hasta 4 noticias sin penalización (2 en Venturada, 5 en Tarragona). A partir de ahí, cada noticia más vale la mitad que la anterior: ×0,5, ×0,25, etc.

**Repetidas**: dos noticias de una sección se unen si sus titulares comparten suficientes palabras. No cuentan los años ni las palabras que ese día aparecen en muchos titulares de la sección. Ante la duda no se unen, porque unir dos noticias distintas oculta una. `pnpm measure:stories` lo mide con parejas reales revisadas a mano.

**Con ayuda de Claude**: después de cada lectura, una tarea programada revisa las 40 mejores noticias de cada sección. Une las repetidas, también entre idiomas y secciones, y etiqueta las que no son noticias corrientes: servicio ×1,3, opinión ×0,5, directo ×0,4, relleno ×0,2 y ajena a la sección ×0,1. La etiqueta actúa como un tema más. Una historia presente en varias secciones sale solo donde mejor puntúa. Claude no pone puntuaciones.

Los avisos de dos ayuntamientos nunca se unen, aunque tengan el mismo titular.

`pnpm rank` muestra la puntuación, los medios unidos y los temas de cada noticia en directo. `pnpm rank venturada` lo limita a una sección.

Para las 5 destacadas, la puntuación se calcula en relación con la mejor noticia de su sección y vuelve a premiar la cobertura y tener foto. Entran las mejores, con un máximo de una por sección.

## Actualización y fallos

- Las noticias se leen tres veces al día, hora de Madrid. Vercel puede retrasar cada paso suyo hasta 15 minutos.

  | Lectura | Revisión y textos de Claude | Publicación de la revisión |
  | --- | --- | --- |
  | 8:05 | 8:27 | 8:40 |
  | 15:05 | 15:27 | 15:40 |
  | 21:05 | No | No |

- Tras la lectura de las 21:05, las noticias nuevas salen sin revisar hasta la mañana: con su titular original y quizá repetidas.
- Si Claude no responde a tiempo, se mantiene lo ya revisado y escrito. Las noticias nuevas se ordenan solo con reglas y muestran su titular original.
- El resultado se guarda en un archivo privado de Vercel Blob y las páginas se rehacen a partir de él. Las visitas no consultan los feeds. El pie muestra la hora de la lectura.
- Una fuente falla si da error o tarda más de 15 segundos. Entonces conserva sus noticias anteriores hasta 48 horas, y el pie de página lo indica.
- Si no tiene noticias guardadas, la fuente se omite y el pie también la nombra. La antigüedad máxima de cada sección se aplica igual a las noticias guardadas.
- Si fallan todas, no se guarda nada y sigue la lectura anterior.
- `vercel schedules invoke refresh-news` lanza una lectura a mano, por ejemplo tras añadir una fuente. Cambiar pesos o temas no la necesita: basta con desplegar.
- Sin almacén, como en local, se leen los feeds en directo. Las URL de prueba leen el archivo de producción y no pueden cambiarlo, salvo que `SNAPSHOT_PATH` les asigne uno propio.

## Fotos

- Una foto de más de 200 KB (100 KB la que abre cada página), o de peso desconocido, se sirve reducida y en formato AVIF desde la propia web, con 480 o 1080 píxeles de ancho. Las demás se cargan del medio tal cual.
- El peso se consulta en la lectura programada, sin descargar la foto, y se guarda con las noticias. Las fotos ya medidas no se vuelven a consultar.
- Solo se reducen las de los servidores de `IMAGE_HOSTS`, en `lib/images.ts`. Si hay fotos grandes de otro servidor, la lectura lo anota en el registro.
- Si la copia reducida falla, se carga la original. Si esta también falla, queda el nombre de la sección.
- Se descartan los emojis de WordPress y las imágenes genéricas que algunos medios envían cuando no hay foto.

## Accesibilidad

- El menú marca la sección actual, también para lectores de pantalla.
- Cada página tiene un solo H1 y los titulares siguen el orden de niveles.
- El texto tiene contraste suficiente en claro y en oscuro, y los enlaces sueltos miden al menos 24 px de alto.
- Los avisos de AEMET se anuncian cuando cambian, no en cada consulta.

## Publicación

- `main` se publica en producción y cada rama subida a GitHub recibe una URL de prueba.
- Lo hace la integración de Vercel con GitHub. No hay GitHub Actions.

## Privacidad

- La web pide a los buscadores que no la indexen, pero cualquiera con la dirección puede verla.
- Sin cookies, analítica ni cuentas.
- Las fotos que no se reducen se cargan desde los servidores de cada medio, que por tanto ven la IP del visitante.

## Sin hacer todavía

- Noticias de Salvamento Marítimo: no publica un feed, hay que buscar otra vía.
- Resúmenes con IA, búsqueda, guardar o marcar como leído y notificaciones.
