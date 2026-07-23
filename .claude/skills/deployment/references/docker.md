# `docker` — Contenedor con Dockerfile propio

```
Dockerfile              Build multi-stage: una stage "build" (deps + compilación)
                         y una stage "runtime" mínima (solo el artefacto final).
.dockerignore           Excluye node_modules, .git, agent/, archivos .env reales.
docker-compose.yml       Solo para levantar el repo en local (con sus dependencias,
                         p. ej. una BD) — nunca se usa para producción.
```

- La stage de runtime corre como usuario no-root y expone solo el puerto
  necesario.
- Ningún secreto ni valor real de `.env` se copia a la imagen ni se hardcodea
  en el `Dockerfile` — las variables de entorno reales las inyecta quien
  ejecute el contenedor (CI/orquestador), nunca el agente.
- Si el repo usa `databases[]`, el `docker-compose.yml` de desarrollo local
  puede levantar esa base de datos como servicio adicional — sigue siendo un
  entorno local, nunca la conexión de `connectionEnvVar` apunta aquí a nada
  compartido.
- Si el pipeline de CI (`repos[].ci`) tiene un stage de build de imagen, el
  agente puede mantener su definición (Jenkinsfile, `.gitlab-ci.yml`, etc.)
  pero nunca ejecuta ese stage manualmente ni hace `docker push` él mismo.
