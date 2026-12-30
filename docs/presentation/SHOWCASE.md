<p align="center"><img src="images/banner-en.png" alt="Next.js notes app on vDB MariaDB"></p>

# Next.js notes app on vDB MariaDB: showcase

**English** · [Tiếng Việt](SHOWCASE.vi.md) · [Back to README](../../README.md)

App Router and TypeScript with one shared connection pool, verified TLS and a health endpoint.

Download: [PowerPoint](vdb-mariadb-nextjs-example-en.pptx) · [PDF](vdb-mariadb-nextjs-example-en.pdf)

## Why Next.js and databases need care

| Before | With this project |
| --- | --- |
| Hot reload opens a new pool after every edit | One pool per process, kept on globalThis |
| A driver error message leaks to the visitor | /api/health answers 503 with a general message, details stay on the server |
| Database code ends up in a client component | server-only stops lib/db.ts from being imported there |

## What the app shows

<img src="images/features-en.png" alt="One shared pool; Verified TLS; Read/write split; Health endpoint; Vietnamese search; Server-side only">

## Screenshots

**Notes page, production build on a local MariaDB 11.4**

<img src="../../docs/presentation/images/shot-home.png" alt="Notes page, production build on a local MariaDB 11.4">

**Searching "ha nôi" finds "Hà Nội"**

<img src="../../docs/presentation/images/shot-search.png" alt="Searching &quot;ha nôi&quot; finds &quot;Hà Nội&quot;">

## A note from form to list

<img src="images/flow-en.png" alt="User adds a note → Validate → Write → List">

## Where things live

| Part | What it does |
| --- | --- |
| lib/db.ts | Primary and replica pools, one per process |
| lib/config.ts | VDB_* settings with validation |
| lib/notes.ts, lib/health.ts | Queries and the database check |
| app/api/ | /api/health and /api/notes route handlers |
| app/actions.ts, app/note-form.tsx | Server Action and the form that calls it |
| migrations/, scripts/migrate.mjs | SQL migrations applied under a lock |

## Run it locally

1. Run npm ci, create certificates and start MariaDB
2. Export the VDB_* variables and run db:migrate
3. Run npm run dev and open http://localhost:3000

```bash
npm ci
scripts/gen-certs.sh certs
export VDB_PASSWORD=<local> DB_ROOT_PASSWORD=<local-root>
scripts/start-mariadb.sh 11.4

export VDB_HOST=127.0.0.1 VDB_USER=app VDB_DATABASE=notes
export VDB_SSL_CA=$PWD/certs/ca.pem
npm run db:migrate
npm run dev                  # http://localhost:3000
curl -s localhost:3000/api/health
```

## Know these limits

- **Node.js runtime only.** The driver cannot run on the Edge runtime
- **Pools multiply.** Each instance has its own pool. Pool size times instances must stay below the plan's limit
- **No login.** Add authentication before you publish the app
- **Short syllables.** Two-letter words need innodb_ft_min_token_size=2. On vDB, ask support to set it

## Deck preview

[<img src="images/deck-en.png" alt="Deck preview">](vdb-mariadb-nextjs-example-en.pdf)
