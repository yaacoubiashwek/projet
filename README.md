# SmartCampus – Residence module

Part of the **SmartCampus** university platform (module *Applications Web Distribuées*, ESPRIT 4th year).
This repository contains the **Gestion de Résidence** microservice and the infrastructure it needs
to run on its own: service discovery, API gateway, Keycloak, RabbitMQ and MySQL.

| What it manages | Details |
|---|---|
| Buildings and rooms | room type, capacity, monthly price, live status (AVAILABLE / FULL / MAINTENANCE) |
| Reservations | a student requests a bed, a manager approves or rejects it |
| Contracts | created automatically on approval, terminated early or expired at the end date |
| Rent payments | one installment per month, paid / unpaid / late tracking (no real payment gateway) |
| Maintenance | students report problems in their room, managers handle them; a blocking repair takes the room offline |

---

## Architecture

```
                        ┌──────────────┐  1. login (code + PKCE)     ┌───────────────┐
 Angular app :4200 /    │              ├────────────────────────────►│   Keycloak    │
 Postman ───────────────┤              │                             │               │
                        │              │◄──────── JWT ───────────────┤ realm         │
                        └──────┬───────┘                             │ smartcampus   │
                               │ 2. Authorization: Bearer <JWT>      └──────┬────────┘
                               ▼                                            │ public keys (JWKS)
                     ┌───────────────────┐   checks the JWT  ◄──────────────┤
                     │   API Gateway     │                                  │
                     │   :8080           │   lb://residence-service         │
                     └────────┬──────────┘   (resolved through Eureka)      │
                              ▼                                             │
┌──────────────┐     ┌───────────────────┐   checks the JWT again + roles ◄─┘
│ Eureka :8761 │◄────┤ residence-service │──── JPA ───► MySQL (residence_db)
└──────────────┘     │   :8083           │
                     │                   │──── OpenFeign ───► user-service (other team module, optional)
                     │                   │──── events ──────► RabbitMQ  exchange smartcampus.residence.exchange
                     └───────────────────┘                    queue residence.notifications.queue
```

| Concept from the course | Where it is in the code |
|---|---|
| REST API + Swagger (S2, S6) | `residence-service/.../controller`, Swagger UI at `/swagger-ui.html` |
| Database per service (S3) | `residence_db`, only this service talks to it |
| Eureka + Actuator (S4) | `eureka-server/`, `/actuator/health`, `/actuator/info`, `/actuator/metrics` |
| API Gateway (S6) | `api-gateway/` – route `/api/residence/**` → `lb://residence-service` |
| OpenFeign (S7) | `client/UserServiceClient` + Resilience4j fallback, used by `StudentVerifier` |
| RabbitMQ (S8) | `messaging/` – topic exchange, events sent **after** the DB commit |
| Keycloak (S9) | `keycloak/realm-smartcampus.json`, `config/SecurityConfig`, `security/KeycloakRoleConverter` |
| Angular front-end | `frontend/` – keycloak-js login, role-based screens for students and managers |
| Docker Compose (S10) | `Dockerfile` in each module, `docker-compose.yml` |

### Security model

* Keycloak issues the JWT; no service ever sees a password.
* The **gateway** rejects any request without a valid token (signature, issuer, expiry).
* The **residence-service** validates the token again (zero-trust) and checks roles with `@PreAuthorize`.
  Keycloak stores roles in `realm_access.roles`, which `KeycloakRoleConverter` maps to Spring `ROLE_xxx` authorities.
* The student is identified by the token's `sub` claim, **never** by an id sent in the request body,
  so a student cannot act on another student's behalf. Students only see their own reservations, contracts,
  payments and maintenance requests.

### Events published to RabbitMQ

| Routing key | When |
|---|---|
| `residence.reservation.approved` / `.rejected` | a manager decides on a reservation |
| `residence.contract.closed` | contract terminated or expired |
| `residence.payment.late` | an installment passed its due date unpaid (daily job) |
| `residence.maintenance.created` / `.updated` | maintenance request reported / status changed |

A notification service (or any other module) can subscribe with the pattern `residence.#`.

### Business rules

* One active (pending or approved) reservation per student.
* A bed is only taken when the reservation is **approved**. The room becomes FULL when every bed is taken.
  Optimistic locking (`@Version`) prevents two managers from giving away the same last bed.
* Approval creates the contract (the rent is copied from the room price) and one installment per month, due on the 5th.
* Terminating a contract frees the bed, marks the reservation COMPLETED and cancels installments that are not due yet.
  Overdue installments are still owed.
* Students can report maintenance only for the room of their active contract.
  Maintenance goes OPEN → IN_PROGRESS → RESOLVED. A *blocking* repair puts the room in MAINTENANCE until it is resolved.
* A daily job (01:00, or `POST /api/residence/jobs/daily`) flags late payments and expires finished contracts.

---

## Run everything with Docker

Requirements: Docker Desktop.

```bash
docker compose up --build
```

| URL | What |
|---|---|
| **http://localhost:4200** | **Angular web app** (sign in with a test account below) |
| http://localhost:8080/api/residence/... | API Gateway (use this for all API calls) |
| http://localhost:8761 | Eureka dashboard (you should see `API-GATEWAY` and `RESIDENCE-SERVICE`) |
| http://localhost:8083/swagger-ui.html | Swagger UI of the residence service |
| http://localhost:8180 | Keycloak admin console (`admin` / `admin`) |
| http://localhost:15672 | RabbitMQ management UI (`guest` / `guest`) |

Keycloak needs about 30 seconds to start. Requests made before that return 401.

### Test accounts (realm `smartcampus`, client `smartcampus-client`)

| User | Password | Role |
|---|---|---|
| student1 | student123 | STUDENT |
| student2 | student123 | STUDENT |
| manager1 | manager123 | MANAGER |
| admin1 | admin123 | ADMIN |

These are local test values imported from `keycloak/realm-smartcampus.json`.

### Get a token by hand

```bash
curl -s -X POST http://localhost:8180/realms/smartcampus/protocol/openid-connect/token \
  -d grant_type=password -d client_id=smartcampus-client \
  -d username=student1 -d password=student123
```

Then call the API with `Authorization: Bearer <access_token>`.

### Postman

Import `postman/SmartCampus-Residence.postman_collection.json` and run the folders in order (0 → 6).
The login requests store the tokens in collection variables automatically, and each request checks
the expected status code (200, 201, 401, 403, 409…).

---

## Run locally without Docker (development)

Start only the infrastructure in Docker, then run the Spring apps from the IDE or Maven:

```bash
docker compose up -d keycloak rabbitmq
cd eureka-server      && mvn spring-boot:run
cd residence-service  && mvn spring-boot:run -Dspring-boot.run.profiles=h2   # in-memory DB, no MySQL needed
cd api-gateway        && mvn spring-boot:run
cd frontend           && npm install && npm start                            # http://localhost:4200
```

`npm start` runs `ng serve` with `proxy.conf.json`, which forwards `/api` to the gateway on port 8080, so the browser never makes cross-origin calls. In Docker, nginx does the same job (`frontend/nginx.conf`).

## Front-end (Angular)

Angular 21 (standalone components, signals), keycloak-js for login (Authorization Code + PKCE), no UI library: the design system is in `frontend/src/styles.scss`.

| Role | Screens |
|---|---|
| STUDENT | Home (housing journey, room, next rent, open issues) · Find a room (filters, request a bed) · My stay (contract, rent schedule, requests) · Maintenance (report and follow problems) |
| MANAGER / ADMIN | Overview (KPIs, pending requests, occupancy) · Reservations (approve / reject) · Rooms & buildings (CRUD) · Contracts & rent (mark paid, end contract) · Maintenance board (start, block room, resolve) |

The token is attached by `core/auth.interceptor.ts` and refreshed before it expires; routes are protected by `core/guards.ts`. The back end still checks every role, the UI only hides what a user cannot do.

## Tests

```bash
mvn clean verify
```

* `DomainRulesTest`: room status and payment-schedule rules.
* `KeycloakRoleConverterTest`: Keycloak roles → Spring roles.
* `ResidenceApiIntegrationTest`: the whole workflow through the REST API with simulated JWTs
  (401/403 checks, validation errors, reserve → approve → contract → payments → maintenance → termination).

---

## API overview

All paths are prefixed with `/api/residence`. "Staff" means MANAGER or ADMIN.

| Method | Path | Role |
|---|---|---|
| GET | `/buildings`, `/buildings/{id}` | any signed-in user |
| POST / PUT / DELETE | `/buildings`, `/buildings/{id}` | staff |
| GET | `/rooms?buildingId=&type=&status=`, `/rooms/{id}` | any signed-in user |
| POST / PUT / DELETE | `/rooms`, `/rooms/{id}` | staff |
| POST | `/reservations` | STUDENT |
| GET | `/reservations/me` | STUDENT |
| GET | `/reservations?status=` | staff |
| GET | `/reservations/{id}` | owner or staff |
| PATCH | `/reservations/{id}/approve`, `/reservations/{id}/reject` | staff |
| PATCH | `/reservations/{id}/cancel` | STUDENT (own, pending) |
| GET | `/contracts/me` | STUDENT |
| GET | `/contracts?status=` | staff |
| GET | `/contracts/{id}`, `/contracts/{id}/payments` | owner or staff |
| PATCH | `/contracts/{id}/terminate` | staff |
| GET | `/payments/me` | STUDENT |
| GET | `/payments?status=` | staff |
| PATCH | `/payments/{id}/pay` | staff |
| POST | `/jobs/daily` | staff |
| POST | `/maintenance` | STUDENT (own room) or staff |
| GET | `/maintenance/me` | any signed-in user |
| GET | `/maintenance?status=` | staff |
| GET | `/maintenance/{id}` | reporter or staff |
| PATCH | `/maintenance/{id}/status` | staff |

The full, always up-to-date documentation is in Swagger UI.

## Integration with the other SmartCampus modules

* **User service**: set `STUDENT_CHECK_ENABLED=true` and the residence service calls
  `GET /api/users/{id}` on the Eureka service `user-service` (OpenFeign) before accepting a reservation.
  If that service is down, the circuit breaker lets the reservation through and logs a warning.
* **Notifications / dashboards**: consume the RabbitMQ events listed above.
* **Gateway**: other modules add their own route next to `residence-service` in `api-gateway/src/main/resources/application.yml`.

## Project layout

```
├── frontend/             Angular app (served by nginx in Docker)
├── api-gateway/          Spring Cloud Gateway + Keycloak JWT check
├── eureka-server/        Netflix Eureka discovery server
├── residence-service/    the business microservice
│   └── src/main/java/tn/esprit/smartcampus/residence/
│       ├── controller/   REST endpoints (+ Swagger annotations)
│       ├── service/      business rules and transactions
│       ├── entity/       JPA entities
│       ├── repository/   Spring Data repositories
│       ├── dto/          request / response records (validation)
│       ├── security/     JWT → current user, Keycloak role mapping
│       ├── client/       OpenFeign client to user-service + fallback
│       ├── messaging/    RabbitMQ topology, events, publisher
│       ├── exception/    uniform JSON errors
│       └── config/       security, Swagger, demo data
├── keycloak/             realm export (roles, client, test users)
├── postman/              ready-to-run collection
└── docker-compose.yml
```
