# E-Commerce Microservices Platform — Docker Operations Guide

Quick command reference for managing **ecommerce** containers (`ecommerce-redis`, `ecommerce-kafka`, `ecommerce-api-gateway`, `ecommerce-auth-service`, `ecommerce-product-service`, `ecommerce-order-service`, `ecommerce-inventory-service`, `ecommerce-notification-service`, `ecommerce-frontend`). PostgreSQL runs locally on port `5432` (managed via **pgAdmin**).

## Start & Stop

```powershell
# Start infrastructure only (Redis & Kafka)
docker compose up -d

# Start Redis, Kafka + all 6 backend microservices (connects to local PostgreSQL via host.docker.internal:5432)
docker compose --profile backend up -d --build

# Start everything including frontend (:3000)
docker compose --profile all up -d --build

# Stop containers (preserves Redis/Kafka volumes and local Postgres databases)
docker compose --profile all down
```

## Health & Logs

```powershell
docker compose --profile all ps
docker compose logs -f api-gateway
docker compose logs -f order-service notification-service
```

## Kafka & Redis Inspection

```powershell
# List Kafka topics
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list

# Consume order-created events
docker exec -it ecommerce-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic order-created --from-beginning

# Inspect Redis product cache keys
docker exec -it ecommerce-redis redis-cli KEYS "product:*"
```
