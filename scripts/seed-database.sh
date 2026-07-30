#!/bin/bash
# Script para sembrar datos de prueba en la base de datos

set -e

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-userdb}"
DB_USER="${DB_USER:-user}"
DB_PASSWORD="${DB_PASSWORD:-password}"

echo "🌱 Sembrando base de datos..."

# Ejecutar migraciones
echo "  Ejecutando migraciones..."
for migration in shared/database/migrations/*.sql; do
    echo "    Aplicando: $migration"
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$migration"
done

# Ejecutar seeds
echo "  Insertando datos de prueba..."
for seed in shared/database/seeds/*.sql; do
    echo "    Aplicando: $seed"
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$seed"
done

echo "✅ Base de datos sembrada exitosamente"
