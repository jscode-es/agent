# `vercel` / `netlify` — PaaS con despliegue por git push

```
vercel.json | netlify.toml   Configuración de build (comando, output dir,
                              redirects, headers) — sin secretos dentro.
```

- No hay artefacto de contenedor: el propio proveedor construye y despliega
  al detectar el push a la rama configurada (normalmente `main`) — el agente
  nunca abre esa integración ni fuerza un deploy manual desde su CLI
  (`vercel deploy`, `netlify deploy`), solo mantiene el archivo de
  configuración.
- Variables de entorno de build/runtime se declaran **solo por nombre** en
  la documentación del repo (p. ej. `README`), nunca con su valor real en
  `vercel.json`/`netlify.toml` ni en el código.
- El PR/MR que abre `pr-publisher` es lo único que dispara, en estos
  proveedores, un deploy preview automático del lado de la plataforma — eso
  no lo controla `agent`, es un efecto del propio proveedor al ver el PR
  abierto, no una acción que el agente ejecute.
