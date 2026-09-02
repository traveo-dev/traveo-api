# Traveo API

The backend API for Traveo, built with [ElysiaJS](https://elysiajs.com/).

## Prerequisites

- [Bun](https://bun.sh/)
- PostgreSQL database

## Installation

1. Install project dependencies:
   ```bash
   bun install
   ```

2. Configure environment variables:
   Copy the example environment file and add your database connection string.
   ```bash
   cp .env.example .env
   ```
   *Note: If you don't have a local Postgres instance, you can provision a free hosted database via [Supabase](https://supabase.com/) or [Neon](https://neon.tech/).*

## Database Setup

Push the schema to your database to instantiate the tables:

```bash
bunx drizzle-kit push
```

## Development

Start the local development server:

```bash
bun dev
```

The API will be available at `http://localhost:3000`.

You can view and interact with the OpenAPI (Swagger) documentation at **[http://localhost:3000/swagger](http://localhost:3000/swagger)**.