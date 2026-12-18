# Noticias

Portada personal de noticias para [news.davidsingal.com](https://news.davidsingal.com). Reúne feeds RSS de medios locales, nacionales y especializados, y enlaza siempre a la fuente.

```bash
pnpm install
pnpm dev           # http://localhost:3000
pnpm test          # tests de parseo y ranking
pnpm typecheck
pnpm build
pnpm rank          # explica la puntuación de cada noticia
pnpm check:feeds   # comprueba en vivo todas las fuentes
```

Requiere Node 24 o superior. No necesita variables de entorno ni base de datos.

Para cambiar secciones, fuentes, pesos o temas, edita `lib/sections.ts`.

- [Especificaciones](docs/especificaciones.md): qué hace la web y con qué reglas
- [Decisiones](docs/decisiones.md): por qué está hecha así
