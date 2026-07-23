---
name: deployment
description: Use before creating or modifying the Dockerfile, docker-compose, deployment manifests, or the deploy stage of a CI pipeline in a repo managed by agent. Defines the artifact conventions per repos[].deployment.provider in project.yaml, so deployment code stays consistent regardless of which task or run touches it. Triggers: "dónde va el Dockerfile", "cómo desplegamos esto", "añadir stage de deploy", "docker-compose", "manifest de despliegue", "vercel.json", "infra/".
---

# Artefactos de despliegue por proveedor

Cada repo gestionado por `agent` declara opcionalmente su
`repos[].deployment` en `projects/<nombre>/project.yaml`
(ver [docs/config.md](../../../docs/config.md)). Este skill fija la
convención de dónde y cómo viven los artefactos de despliegue para cada
`provider`.

## Regla no negociable

El agente **solo mantiene estos artefactos como código**. Nunca ejecuta un
despliegue real — ni build-and-push de una imagen a un registry real, ni
`terraform apply`, ni `kubectl apply` contra un cluster real, ni el CLI de
deploy de un proveedor cloud —, ni siquiera contra un entorno de staging.
Eso es siempre acción humana o del pipeline de CI ya existente, nunca del
agente (ver `CLAUDE.md`).

## Cómo usar esto

1. Identifica `repos[].deployment.provider` del repo sobre el que vas a
   trabajar.
2. Lee `references/<provider-o-familia>.md` **antes** de crear o modificar
   el artefacto correspondiente.
3. Si el repo ya tiene artefactos de despliegue con una convención que
   difiere de la propuesta aquí, sigue la convención existente — no la
   fuerces a cambiar como efecto secundario de la tarea.
4. Estas convenciones son una propuesta inicial (no auditada aún contra
   repos reales); ajústalas en el `references/<archivo>.md` correspondiente
   en cuanto el usuario confirme o corrija algo concreto.

## Proveedores cubiertos

| `provider`                | Referencia            |
| -------------------------- | ---------------------- |
| `docker`                   | references/docker.md  |
| `vercel`, `netlify`        | references/paas.md    |
| `aws`, `kubernetes`, `other` | references/cloud.md |
