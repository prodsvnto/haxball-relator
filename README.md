# Relator

Plugin para [node-haxball-client](https://github.com/wxyz-abcd/node-haxball-client) que relata el partido: goles, pases, remates, atajadas, palos, posesión y estadísticas. Dos relatores inventados: El Tano y El Profe.

## Instalación
Copiá `Relator.js` a `addons/plugins` y activalo en Settings → Plugins.

## Comandos
- `#voces`: descarga los gritos (una sola vez)
- `#relator tano` / `#relator profe`: cambia de relator
- `#datos`: un dato del partido
- `#stats`: resumen de estadísticas

## Voces
`voces.json` se generó con [Piper](https://github.com/OHF-Voice/piper1-gpl), modelo `es_MX-ald-medium` (dataset con licencia Unlicense). El plugin verifica su SHA-256: si cambiás el archivo, actualizá `VOCES_SHA256` en `Relator.js`.
