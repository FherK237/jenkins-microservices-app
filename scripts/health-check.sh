#!/bin/bash
# Script de health check para verificar que todos los servicios estén funcionando

set -e

echo "🏥 Verificando salud de los servicios..."

API_GATEWAY_URL="${API_GATEWAY_URL:-http://localhost:3000}"
USER_SERVICE_URL="${USER_SERVICE_URL:-http://localhost:3001}"
PRODUCT_SERVICE_URL="${PRODUCT_SERVICE_URL:-http://localhost:3002}"

MAX_RETRIES=30
RETRY_INTERVAL=2

check_service() {
    local service_name=$1
    local url=$2
    local retries=0

    echo "  Verificando $service_name en $url/health..."
    
    while [ $retries -lt $MAX_RETRIES ]; do
        if curl -s -f "$url/health" > /dev/null 2>&1; then
            echo "  ✅ $service_name está funcionando"
            return 0
        fi
        retries=$((retries + 1))
        echo "  ⏳ Esperando $service_name... (intento $retries/$MAX_RETRIES)"
        sleep $RETRY_INTERVAL
    done

    echo "  ❌ $service_name no respondió después de $MAX_RETRIES intentos"
    return 1
}

# Verificar cada servicio
check_service "API Gateway" "$API_GATEWAY_URL"
check_service "User Service" "$USER_SERVICE_URL"
check_service "Product Service" "$PRODUCT_SERVICE_URL"

echo ""
echo "✅ Todos los servicios están funcionando correctamente"
