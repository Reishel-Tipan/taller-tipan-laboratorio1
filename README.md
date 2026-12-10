# Sistema Bibliotecario

Laboratorio 01 — Construcción y Evolución del Software: del modelo de datos al primer CRUD REST.

## Arquitectura

![Arquitectura general](docs/arquitectura-general.png)

Tres microservicios con base de datos propia: **Identidad y usuarios** (Persona, Usuario, Rol, UsuarioRol), **Catálogo** (Libro, Ejemplar, Autor, Categoría) y **Circulación** (Préstamo, Reserva, Devolución). Este incremento implementa el microservicio de Identidad con el CRUD de Persona.

## DER preliminar

![DER preliminar](docs/der-preliminar.png)

Reglas principales:

- Persona y Usuario son entidades distintas: datos personales ≠ credenciales de acceso.
- Una Persona puede no tener cuenta; cada Usuario corresponde a una sola Persona (`id_persona UNIQUE`).
- Usuario–Rol es N:M y se resuelve con `usuario_rol`, con `UNIQUE (id_usuario, id_rol)`.
- Un Libro tiene varios Ejemplares; un Préstamo tiene un Usuario y un Ejemplar; una Reserva, un Usuario y un Libro.
- Entre microservicios las referencias (REF) no son FK físicas: se validan por API/eventos.

## Ramas

| Rama | Uso |
|------|-----|
| `master` | versión estable |
| `pruebas` | integración y pruebas |
| `desarrollo` | trabajo diario |

## Estructura

```
taller-tipan-laboratorio1/
├── backend/                 # API NestJS + TypeORM
│   └── src/
│       ├── persona/         # entidad, DTO, servicio, controlador y módulo
│       ├── app.module.ts    # ConfigModule + conexión TypeORM
│       └── main.ts          # arranque y ValidationPipe global
├── database/01_schema.sql   # esquema exportado con pg_dump
├── docs/                    # diagramas y script de pruebas REST
├── docker-compose.yml       # PostgreSQL 17
└── .env                     # contraseña local (no se versiona)
```

## Puesta en marcha

Requisitos: Git, Docker Desktop y Node.js 20 o superior.

1. Crear `.env` en la raíz:

   ```
   POSTGRES_PASSWORD=tu_contraseña
   ```

2. Levantar PostgreSQL (puerto local `5434`) y cargar el esquema:

   ```powershell
   docker compose up -d
   Get-Content database/01_schema.sql | docker compose exec -T postgres psql -U biblioteca -d biblioteca_db
   ```

3. Ejecutar el backend (puerto `3000`):

   ```powershell
   cd backend
   npm install
   npm run start:dev
   ```

   El backend lee el `.env` de la raíz. Variables opcionales: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME`.

## API Persona

| Método | Ruta | Respuesta |
|--------|------|-----------|
| POST | `/persona` | 201 creada · 400 datos inválidos · 409 identificación repetida |
| GET | `/persona` | 200 lista |
| GET | `/persona/:id` | 200 · 400 UUID inválido · 404 no existe |
| PATCH | `/persona/:id` | 200 actualizada · 404 |
| DELETE | `/persona/:id` | 200 eliminada · 404 |

Pruebas con PowerShell (backend en ejecución):

```powershell
powershell -ExecutionPolicy Bypass -File docs/pruebas-persona.ps1
```

## Siguientes incrementos

| Incremento | Alcance |
|------------|---------|
| Rol | resource rol, tabla rol, DTO, service, controller y pruebas |
| Usuario | FK a Persona, hash seguro de contraseña y restricciones de acceso |
| UsuarioRol | asignar y revocar roles respetando `UNIQUE(id_usuario, id_rol)` |
