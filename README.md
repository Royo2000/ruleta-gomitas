# Ruleta de Gomitas 🍬

Ruleta del intercambio de gomitas (Roy, Jos, Luigi, Idoia y Pablo). Página estática, pensada para celular.

- `index.html`, `style.css`, `app.js` — la página.
- `fotos.js` — qué fotos usa (caras y fondo de Sanborns).
- `img/` — fotos; `audio/trailer.mp3` — música del teaser (ElevenLabs).

Para probarla en la PC: `python -m http.server 5190` dentro de esta carpeta y abrir http://localhost:5190

## Bloqueo de giros (Supabase)

Quién ya giró se guarda en Supabase, proyecto `ruleta-gomitas` (org Zetared, plan gratis), tabla `giros`.
La página solo puede leer la lista y llamar `reclamar_giro(p)`, que aparta el giro una sola vez.
Para reiniciar (por ejemplo, para volver a jugar): en el SQL Editor de ese proyecto, `delete from giros;`
