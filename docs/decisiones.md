# Decisiones

Las nuevas se añaden al final. Si una deja de valer, se marca como sustituida en lugar de borrarla.

## 1. RSS en lugar de scraping o una API de noticias

**2026-12-18.** Los feeds son públicos, gratuitos, estables y traen el enlace original. Las API de noticias cuestan dinero y apenas cubren prensa local. A cambio, dependemos de lo que cada medio incluya en su feed.

## 2. Google News solo para Venturada

**2026-12-18.** Sus enlaces pasan por Google en lugar de ir directos al medio, así que se prefieren feeds propios. Venturada es la excepción porque pocos medios publican sobre el municipio. Se descartan los anuncios inmobiliarios, las páginas del tiempo y los resultados electorales que devuelve la búsqueda.

## 3. Next.js con páginas cacheadas y sin base de datos

> Sustituida en parte por la decisión 23.

**2026-12-18.** No hay nada que guardar: la portada se deduce de los feeds. Next.js la regenera cada 15 minutos (ISR) y las visitas reciben HTML ya hecho. Se usa el modelo de caché clásico y no Cache Components, porque toda la página caduca a la vez. Habrá que añadir almacenamiento si se quiere historial, favoritos o leídos.

## 4. «Hasta 10 destacadas» es un límite para toda la portada

**2026-12-18.** La petición admitía 10 en total o 10 por tema. Se eligió 10 en total, con todas las secciones representadas, y 10 en la página de cada sección.

## 5. Ranking con reglas, sin IA

**2026-12-18.** Es gratuito, inmediato y se puede explicar por qué sale cada noticia. Las historias repetidas se detectan comparando palabras del titular, por lo que no se unen entre idiomas distintos y alguna puede escaparse. Es el primer candidato a mejorar con IA.

## 6. Toda la personalización en un archivo

**2026-12-18.** `lib/sections.ts` contiene secciones, fuentes, pesos y palabras clave. Es suficiente para un solo usuario y evita construir un panel de administración.

## 7. Fotos enlazadas al medio

**2026-12-18.** No se copian ni se optimizan, lo que evita costes y republicar material ajeno. Si una foto no carga, desaparece. Se envían sin `Referer`.

## 8. Sin indexar en buscadores

**2026-12-18.** Es una herramienta personal con titulares de terceros. No lleva contraseña; se puede añadir más adelante.

## 9. Fuentes descartadas

**2026-12-18.** Comprobadas a mano ese día:

| Fuente | Motivo |
| --- | --- |
| Marca, RTVE, Náutica y Yates | El feed responde, pero tiene noticias viejas |
| Sport, The Guardian | Rechazan la petición (403) |
| Nauta360, El Resurgir de Madrid | No responden |
| Port de Tarragona, Masmar | No se encontró un feed válido |

## 10. Despliegue con la integración de Vercel, sin GitHub Actions

**2026-12-18.** Vercel construye y publica al recibir cada cambio del repositorio. Evita mantener flujos de CI y guardar credenciales de Vercel en GitHub. A cambio, los tests no se ejecutan solos: hay que pasar `pnpm test` y `pnpm typecheck` antes de subir cambios.

## 11. Ayuntamientos como fuente en la Sierra Norte

**2026-12-18.** La prensa cubre poco estos municipios y sus ayuntamientos publican un feed propio, con enlace directo. Se usan los de Venturada, San Agustín del Guadalix, El Molar, Guadalix de la Sierra, Cabanillas, Redueña, Navalafuente, Bustarviejo, Valdemanco, La Cabrera, Lozoyuela y Buitrago.

Sin feed municipal utilizable:

| Municipio | Motivo |
| --- | --- |
| Pedrezuela | Ha desactivado los feeds; no se extrae la web por otra vía |
| El Vellón | Su web no responde bien |
| Torrelaguna | El feed no se actualiza desde mayo de 2025 |
| Garganta de los Montes | El feed no se actualiza desde 2020 |
| Gargantilla del Lozoya | No se encontró la web |

La prensa sobre los pueblos de la zona llega con una búsqueda de Google News, lo que amplía la decisión 2. Se descartan resultados electorales, marcadores deportivos, páginas del tiempo y El Molar de Tarragona.

## 12. Revisión de prioridades y pesos

**2026-12-18.** Se midió la portada con noticias reales y había tres problemas:

| Problema | Cambio |
| --- | --- |
| Lo recién publicado ganaba a lo importante: una noticia en 3 medios quedaba fuera de las 10 primeras | La cobertura pasa de +30 % a +60 % por medio, y la posición en el feed pesa menos |
| Un medio que publica mucho copaba la sección (6 de 10 en Programación) | Límite por fuente en todas las secciones |
| Un cuentacuentos puntuaba más que unas obras | Temas con subida o bajada en cada sección, que sustituyen a las palabras clave con un único peso |

Los pesos son un punto de partida elegido a mano, no calculado. Se ajustan en `lib/sections.ts` mirando el resultado con `pnpm rank`. Los temas se buscan solo en el titular, así que un titular ambiguo puede clasificarse mal. Todas las secciones valen lo mismo en la portada.

## 13. De 10 a 16 noticias

**2026-12-18.** Sustituye el límite de la decisión 4, en la portada y en cada sección. El máximo por sección en la portada sube de 2 a 3: con 2, las ocho secciones llenarían siempre los 16 huecos a partes iguales y el ranking no decidiría nada.

## 14. Tarragona orientada a los días de barco

**2026-12-18.** Se visita en fines de semana y vacaciones, así que interesa más el mar, el puerto y qué hacer en familia que la política local. Se añaden el Port de Tarragona, Salou, Cambrils, las secciones Ocio y Costa del Diari de Tarragona, y dos búsquedas en Google News (tiempo y planes).

La guía semanal «Qué hacer en Tarragona este fin de semana» lleva un peso muy alto porque se publica días antes y, si no, quedaría enterrada al llegar el viernes.

Sin feed utilizable: Ajuntament de Tarragona, Tarragona Turisme, Nàutic Tarragona y Port Torredembarra.

## 15. Open-Meteo para el mar y el tiempo

**2026-12-18.** Es gratuito para uso no comercial, no pide clave y da oleaje y viento en una respuesta sencilla. AEMET es la fuente oficial, pero su API exige clave y su predicción costera es texto; por eso se enlaza en lugar de integrarse. Los avisos oficiales sí se integran, por otra vía (decisión 16).

## 16. Avisos de AEMET desde sus feeds públicos

**2026-12-18.** AEMET publica los avisos de cada zona en RSS, sin clave. Las zonas son las que la propia AEMET asigna a cada municipio en su página de predicción.

Los avisos no van dentro de la página cacheada, como las noticias, sino que el navegador los pide a `/api/alerts`. Con ISR, la primera visita tras horas sin tráfico vería una copia antigua, y un «sin avisos» caducado sería peligroso.

## 17. Planes para niños de 1 a 8 años

**2026-12-18.** Cuentacuentos, títeres, belenes vivientes, cabalgatas o PortAventura suben en Venturada y Tarragona, y bajan los planes juveniles o para mayores. La edad se deduce de las palabras del titular, porque los feeds no la indican.

## 18. Última copia buena de cada fuente

> Sustituida por la decisión 23.

**2026-12-18.** Varias fuentes fallan a ratos desde Vercel y sus noticias desaparecían hasta la siguiente actualización. Se guarda la última respuesta buena en Runtime Cache de Vercel, que se conserva entre despliegues y no obliga a añadir una base de datos.

Es una caché, no un almacén: Vercel puede borrar copias antes de 24 horas, y producción y pruebas no las comparten. Los avisos de AEMET quedan fuera a propósito, porque un aviso antiguo es peor que reconocer que no se ha podido consultar.

## 19. Hacker News por su API oficial

**2026-12-18.** El feed de hnrss.org, un servicio de terceros, fallaba a menudo. Primero se probó la API de búsqueda de Algolia: en local respondía en 0,4 segundos, pero desde Vercel tardaba unos 7 y superaba el límite. La API oficial responde desde Vercel en menos de 0,1 segundos.

Se toman las 40 primeras de su lista de mejores historias y se descartan las de menos de 150 puntos. Son 41 peticiones pequeñas, porque la API entrega cada historia por separado.

## 20. Náutica útil para quien tiene barco

**2026-12-19.** La sección dependía de Gaceta Náutica, que a veces rechaza a Vercel, y el resto eran sobre todo regatas lejanas. Se añaden Navegar, Náutica Digital, Navegantes Oceánicos y ANEN en español, y Practical Boat Owner para mantenimiento. Sail-World se queda con la mitad de peso.

Revisadas y descartadas:

| Fuente | Motivo |
| --- | --- |
| TopBarcos, Cosas de Barcos, Nautal | Rechazan la petición (403) |
| Salvamento Marítimo, Fondear, La Taberna del Puerto | No se encontró un feed |
| RFEV | Su web daba error |
| Orca Ibérica | El feed no se actualiza desde 2024 |
| Cruising World, SAIL, Noonsite | Centradas en Estados Unidos o con un feed poco útil |

Los feeds españoles casi nunca incluyen foto, así que sus noticias salen sin imagen.

## 21. La portada como resumen del día

**2026-12-22.** Sustituye la decisión 13 en la portada; las secciones siguen con 16 noticias. Las 16 destacadas mezclaban temas y dejaban los bloques por sección muy abajo. Ahora hay 5, de secciones distintas, y cada sección tiene su bloque con foto y «Ver todo». Como todas las secciones aparecen en su bloque, ya no se reserva un hueco para cada una entre las destacadas.

El tiempo del fin de semana sube junto a los avisos, porque es información práctica y quedaba escondida en el bloque de Tarragona.

## 22. Diseño de periódico

**2026-12-22.** Inspirado en la tipografía, la retícula y la sobriedad de [The Fox Newspaper](https://fox.heronwp.com/newspaper2/), sin copiar su código, sus fuentes ni su composición.

- **Tipografía**: titulares en Archivo condensada y texto en Newsreader. Las dos son libres y están en Google Fonts; Next.js las sirve desde la propia web.
- **Color**: blanco y negro. Solo tienen color las fotos y los niveles de aviso. Se retiran las banderas náuticas que identificaban cada sección, porque no aportaban información.
- **Sin foto**: cambia la decisión 7. Antes, una foto que no cargaba desaparecía. La retícula necesita ese hueco, así que ahora lo ocupa el nombre de la sección.
- **Fecha de la cabecera**: la corrige el navegador, porque la página cacheada puede ser de otro día.

## 23. Lectura programada tres veces al día y guardada en Vercel Blob

**2026-12-22.** Sustituye las decisiones 3 (en la frecuencia y en no guardar nada) y 18. Regenerar cada 15 minutos era innecesario para una portada que se mira unas pocas veces al día, y cada página leía sus fuentes por separado. Ahora una tarea de Vercel Schedules las lee todas a la vez. A cambio, una noticia puede tardar unas 7 horas en aparecer de día y 11 de noche.

- **Un archivo, no una base de datos**: son unos 0,8 MB que se sobrescriben enteros. Una base de datos tendría sentido para historial, favoritos o leídos.
- **Noticias sin puntuar**: el ranking se calcula al generar la página, así que cambiar pesos no obliga a releer los feeds.
- **Tarea privada**: no tiene URL pública ni secreto que guardar.
- **Red de seguridad**: las páginas se rehacen al recibir visitas cada 6 horas, o cada hora si llevan el tiempo del mar, sin leer los feeds. No es cada hora en todas para no gastar las 10.000 lecturas mensuales del plan gratuito de Blob.
- **Sin reintentos**: Vercel no repite una lectura fallida; se conserva la anterior hasta la siguiente.

## 24. Reducir solo las fotos grandes

**2026-12-22.** Las fotos eran 3,2 de los 3,5 MB de la portada en móvil, y la principal pesaba 1,35 MB. De las 91 fotos del sitio, 33 superaban los 200 KB y sumaban el 84 % del peso, así que solo se reducen esas.

- **Cuota**: el plan Hobby de Vercel incluye 5.000 transformaciones al mes. Con dos anchos, un solo formato y unas 40 fotos grandes nuevas al día serían unas 2.400, y hasta 540 más por las que abren las nueve páginas. Si se agota, Vercel no cobra: da error y la web carga la original.
- **Lista cerrada de servidores**: con una lista abierta, cualquiera podría gastar la cuota.
- **Umbral**: `LARGE_IMAGE_BYTES`, en `lib/images.ts`. La foto que abre la página tiene uno más bajo, `LARGE_LEAD_IMAGE_BYTES`, porque de ella depende lo rápida que se percibe. Bajarlo aligera más las páginas y gasta más cuota.
- **Newsreader sin tamaño óptico**: ahorra 74 KB y la diferencia apenas se aprecia.

## 25. Menos desplazamiento en móvil

**2026-12-22.** La portada medía unas 12 pantallas de móvil y en Tarragona la primera noticia salía tras unos 1.400 píxeles. El menú pasa a ser fijo para cambiar de sección sin volver arriba, la previsión se pliega y los avisos ocupan menos. Los avisos activos y el fin de semana nunca se ocultan, porque son lo que se consulta antes de salir.

Los titulares siguen abriéndose en otra pestaña. Se revisará más adelante.

## 26. Unir menos noticias, pero sin equivocarse

**2026-12-22.** Primera fase para evitar repetidas, todavía sin IA. Se midió con 66 parejas de titulares reales revisadas a mano: 35 repetidas, 25 distintas y 6 dudosas, que no puntúan.

| | Repetidas detectadas | Uniones erróneas |
| --- | --- | --- |
| Antes | 17 de 35 | 2 |
| Ahora | 19 de 35 | 0 |

- **Palabras del tema del día**: el día del indulto al ex fiscal general, «Gobierno», «fiscal» y «general» bastaban para unir noticias distintas. Ahora no cuentan las que aparecen en 6 titulares o más y en al menos el 4 % de la sección. A cambio, se escapan algunas repetidas sobre ese tema.
- **Techo de las reglas**: las que faltan están en otro idioma, en otra sección o contadas con otras palabras. Quedan para la siguiente fase, con IA.
- **Límite por fuente progresivo**: antes, lo que excedía el límite iba al final, detrás de noticias mucho peores. Ahora cada una vale la mitad que la anterior.
- **Relleno**: bajan las felicitaciones de los ayuntamientos y los directos.
- **Criterio**: el mismo hecho, o su actualización, es una historia. Opinión, cronologías y hechos distintos de un mismo asunto, no.

Las reglas se ajustaron con esas mismas parejas, así que el resultado con otros titulares puede ser peor. Los titulares están en `test/fixtures/stories.ts`.

## 27. Claude une las repetidas y etiqueta, las reglas puntúan

**2026-12-22.** Sustituye en parte la decisión 5 y cambia los horarios de la 23. Una tarea programada de Claude, incluida en el plan Pro, evita pagar una API aparte. A cambio, gasta del límite de uso del plan y depende de una función en vista previa.

Medido con Claude Haiku 5.5 y las mismas parejas de la decisión 26, en tres pasadas:

| | Repetidas detectadas | Uniones erróneas |
| --- | --- | --- |
| Reglas | 19 de 35 | 0 |
| Reglas y Claude | 35 de 35 | 0 |

Esa lista es más fácil que la real, porque son 108 titulares elegidos por tener pareja. Con las 320 candidatas de un día tardó unos 2 minutos y gastó unos 29.000 tokens de salida.

- **Almacén aparte**: Claude lee textos de terceros, así que su clave solo abre `news-exchange`. Vercel valida lo que encuentra allí y descarta lo que no se refiera a noticias del snapshot.
- **Dos pasos en Vercel**: leer y publicar son tareas distintas para no esperar a Claude ni darle acceso a la web.
- **Etiquetas, no puntos**: el orden se sigue explicando con `pnpm rank`, y cambiar un factor no obliga a repetir la revisión.
- **Lo ya revisado se conserva** mientras la noticia siga en el snapshot. Una unión errónea dura, por tanto, lo que dure la noticia.

## 28. Dos lecturas al día en lugar de tres

**2026-12-22.** Cambia los horarios de las decisiones 23 y 27. Se quita la lectura del mediodía para gastar menos del plan de Claude y de la cuota mensual de imágenes de Vercel. A cambio, entre las 7:00 y las 20:00 no entran noticias nuevas.

## 29. Textos propios solo donde aportan

**2026-12-22.** Sustituye la regla de no traducir. Con varios medios, un texto propio reúne lo que cuenta cada uno. Con uno solo en otro idioma, basta con traducir. Con uno solo en español, reescribirlo no añade nada y puede introducir errores.

- **Sin leer los artículos**: solo se usan los feeds. Se probaron 72 enlaces y fallaban sobre todo El País, El Mundo, ABC y La Vanguardia, por muros de pago o bloqueos.
- **Desplegable en lugar de «También en»**: con un texto propio, ningún medio es el autor del titular, así que se elige cuál abrir.
- **La tarea recibe el snapshot entero**: así ordena las noticias con el mismo código que la web y escribe solo las visibles. Son noticias públicas y no hay claves en él.
- **Dos subidas**: primero la revisión y luego los textos. Si Claude agota su tiempo o su límite, la revisión ya está a salvo.
- **Comprobar cifras, no significado**: el código detecta una cifra inventada, pero no una frase mal entendida. Por eso el pie lo avisa.

Medido con Claude Haiku 5.5 y las noticias de ese día: 59 textos, 58 y 59 válidos al primer intento con esfuerzo bajo y medio, en 4 y 5 minutos. Esos 59 son el primer día; después solo se escriben los nuevos.

## 30. Lecturas antes de cada visita

**2026-12-24.** Cambia los horarios de la decisión 28. La web se visita entre las 9:00 y las 11:00, entre las 16:00 y las 19:00 y sobre las 22:00. Con la segunda lectura a las 19:05, por la tarde se veía casi lo mismo que por la mañana.

Se midió la hora de publicación de unas 1.200 noticias, contando solo días completos de cada fuente. El 35 % sale entre las 9:00 y las 14:00, y hay tandas a las 5:00, 6:00 y 7:00. Con lecturas a las 8:00, 15:00 y 21:00, cada visita encuentra un 28 %, 43 % y 29 % de las noticias del día.

- **La de la noche, sin Claude**: es un vistazo corto y no gasta plan. A cambio, lo nuevo sale sin traducir ni agrupar hasta la mañana.
- **Publicar 13 minutos después de Claude**: las dos primeras vueltas con textos tardaron menos de 5 minutos. Si un día no llega a tiempo, esa revisión no se publica.
- **Más imágenes**: la tercera lectura trae fotos nuevas y gasta más cuota de Vercel. Si se acerca al límite, es la primera que se quita.

La muestra es de pocos días y de la semana de Navidad. ABC, Mundo Deportivo y The Verge quedaron fuera, porque sus feeds guardan menos de un día.

## 31. Sección de Ciencia

**2026-12-29.** Tiene sección propia, separada de Tecnología. Se publica menos que en otros temas, así que las noticias duran 7 días y pierden valor despacio.

Combina prensa general, Agencia SINC y The Conversation, más Ars Technica y Quanta Magazine en inglés. Fuentes descartadas:

| Fuente | Motivo |
| --- | --- |
| BBC Science & Environment | Casi todo eran temporales e inundaciones |
| Nature | Mezcla noticias con artículos académicos, sin resumen ni foto |
| Science | El feed llega vacío |
| New Scientist | Rechaza la lectura automática (HTTP 406) |
