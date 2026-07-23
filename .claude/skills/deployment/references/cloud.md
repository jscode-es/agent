# `aws` / `kubernetes` / `other` — infraestructura como código

```
infra/                  IaC (Terraform, CloudFormation, Pulumi...) — un módulo/stack
                         por entorno, nunca credenciales ni state files versionados.
k8s/ | manifests/       Manifiestos Kubernetes (Deployment, Service, Ingress...),
                         un directorio por entorno si los valores difieren (base +
                         overlays, p. ej. con Kustomize).
```

- El agente edita estos archivos como cualquier otro código de la tarea,
  siguiendo la convención ya existente en el repo si la hay. Nunca ejecuta
  `terraform apply`, `terraform destroy`, `kubectl apply`/`kubectl delete`
  contra un cluster real, ni ningún CLI de despliegue de un proveedor cloud
  (`aws`, `gcloud`, `az`) — eso es siempre el pipeline de CI ya existente o
  una acción humana explícita.
- `terraform plan`/`kubectl diff` (o equivalentes de solo lectura, sin
  aplicar cambios) sí pueden usarse para validar que el archivo generado es
  sintácticamente correcto, nunca para aplicar el cambio.
- Si hay varios entornos (dev/staging/prod), la diferencia vive en el propio
  IaC (variables/overlays por entorno) — el agente nunca asume cuál es el
  entorno "de verdad" ni prioriza uno sobre otro salvo que la tarea lo pida
  explícitamente.
