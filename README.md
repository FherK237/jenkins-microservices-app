# Jenkins Microservices App

## Práctica 1: Pipeline Multi-Contenedor con Microservicios y Orquestación

### Descripción
Aplicación de microservicios con pipeline CI/CD avanzado en Jenkins que implementa orquestación con Docker Compose, pruebas de contrato entre servicios, circuit breakers y despliegue en ambientes efímeros.

### Arquitectura

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   API Gateway   │────▶│  User Service   │     │ Product Service │
│   (port 3000)   │────▶│  (port 3001)    │     │  (port 3002)    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                              │       │                   │
                    ┌─────────┘       │                   │
                    ▼                 ▼                   ▼
              ┌──────────┐    ┌──────────┐         ┌──────────┐
              │PostgreSQL │    │  Redis   │         │PostgreSQL │
              └──────────┘    └──────────┘         └──────────┘
                              ┌──────────┐
                              │ RabbitMQ │
                              └──────────┘
```

### Servicios
- **API Gateway** (puerto 3000): Punto de entrada, enrutamiento con circuit breakers
- **User Service** (puerto 3001): CRUD de usuarios con PostgreSQL, Redis y RabbitMQ
- **Product Service** (puerto 3002): CRUD de productos con PostgreSQL y Redis

### Estructura del Proyecto
```
jenkins-microservices-app/
├── services/
│   ├── api-gateway/
│   │   ├── src/
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── user-service/
│   │   ├── src/
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── package.json
│   └── product-service/
│       ├── src/
│       ├── tests/
│       ├── Dockerfile
│       └── package.json
├── shared/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeds/
│   └── contracts/
│       └── user-contract.json
├── docker/
│   ├── docker-compose.base.yml
│   ├── docker-compose.test.yml
│   ├── docker-compose.e2e.yml
│   └── docker-compose.performance.yml
├── monitoring/
│   ├── prometheus/
│   └── grafana/
├── scripts/
│   ├── health-check.sh
│   └── seed-database.sh
├── Jenkinsfile.advanced
└── README.md
```

### Requisitos Previos
- Docker y Docker Compose instalados
- Jenkins corriendo en contenedor Docker (localhost:8080)
- Plugins de Jenkins: Pipeline, Docker Pipeline, Git

### Cómo ejecutar localmente
```bash
# Levantar todos los servicios
docker-compose -f docker/docker-compose.test.yml up -d --build

# Verificar salud de servicios
./scripts/health-check.sh

# Ejecutar pruebas
cd services/user-service && npm test
cd services/product-service && npm test
cd services/api-gateway && npm test
```

### Pipeline Stages
1. **Preparación y Validación** - Verifica estructura y ejecuta análisis estático
2. **Pruebas de Contrato** - Valida contratos entre servicios
3. **Build y Test por Servicio** - Construye y prueba cada microservicio en paralelo
4. **Pruebas de Integración** - Levanta entorno completo con Docker Compose
5. **Pruebas de Carga** - Ejecuta pruebas de rendimiento con K6
6. **Pruebas de Resiliencia** - Simula fallos de servicios
7. **Construcción de Imágenes** - Build y push de imágenes Docker
8. **Despliegue en Ambiente Efímero** - Deploy con Helm/Kubernetes
9. **Pruebas E2E** - End-to-end en ambiente desplegado
