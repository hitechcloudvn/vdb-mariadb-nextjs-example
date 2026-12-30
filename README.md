<p align="center"><img src="docs/presentation/images/banner-en.png" alt="Next.js notes app on vDB MariaDB: App Router and TypeScript with one shared connection pool, verified TLS and a health endpoint"></p>

# Next.js notes app on vDB MariaDB

**English** · [Tiếng Việt](README.vi.md)

An example for Next.js developers who use HiTechCloud vDB MariaDB through the [`mariadb`](https://www.npmjs.com/package/mariadb) Node.js driver. The app keeps one pool per process, even when `next dev` reloads, reads from a replica, writes to the primary and never lets database errors reach the browser. Needs Node.js 20.9 or later, and Docker for the local database.

> Independent project by HiTechCloud. Not an official product of, and not endorsed by, the MariaDB Foundation or MariaDB plc. MariaDB is a trademark of MariaDB plc / MariaDB Foundation.

**Showcase**: [features, flow, components](docs/presentation/SHOWCASE.md) · **Overview deck**: [PowerPoint](docs/presentation/vdb-mariadb-nextjs-example-en.pptx), [PDF](docs/presentation/vdb-mariadb-nextjs-example-en.pdf)

<p align="center"><img src="docs/presentation/images/features-en.png" alt="What the app shows: One shared pool; Verified TLS; Read/write split; Health endpoint; Vietnamese search; Server-side only"></p>

<p align="center">
<img src="docs/presentation/images/shot-home.png" width="49%" alt="Notes page, production build on a local MariaDB 11.4">
<img src="docs/presentation/images/shot-search.png" width="49%" alt="Searching &quot;ha nôi&quot; finds &quot;Hà Nội&quot;">
</p>

## How it works

<p align="center"><img src="docs/presentation/images/flow-en.png" alt="User adds a note → Validate → Write → List"></p>

## Database details

* **Pooled singleton**: one pool per server process, kept on `globalThis` so hot reload in
  `next dev` does not open new connections on every edit ([`lib/db.ts`](lib/db.ts)).
* **TLS with verification**: trusts only the CA from the customer portal; the host name is checked.
* **Read/write split**: lists and searches read from `VDB_REPLICA_HOST`; writes and
  read-after-write go to the primary.
* **Health endpoint**: `GET /api/health` returns version, TLS protocol, `read_only` and latency, or
  `503` with a generic message (driver errors never leak).
* **Vietnamese full-text search** in `utf8mb4_uca1400_vietnamese_ai_ci`, SQL migrations with a lock,
  route handlers and a Server Action form.

## Quick start

Requires Node.js 20.9+ (22 recommended), Docker and OpenSSL for the local database.

```bash
npm ci
scripts/gen-certs.sh certs                     # throwaway CA, valid 2 days
export VDB_PASSWORD=<local-password> DB_ROOT_PASSWORD=<local-root-password>
scripts/start-mariadb.sh 11.4                  # or 10.11 / 11.8
export VDB_HOST=127.0.0.1 VDB_USER=app VDB_DATABASE=notes VDB_SSL_CA=$PWD/certs/ca.pem
npm run db:migrate
npm run dev                                    # http://localhost:3000
curl -s localhost:3000/api/health
```

Tests: `npm test` (unit, no database) and `npm run test:integration` (needs the database above).

## Connect to vDB MariaDB

Put the values from the [customer portal](https://my.hitechcloud.vn) in `.env.local` (see
[`.env.example`](.env.example)):

```dotenv
VDB_HOST=<your-vdb-host>
VDB_PORT=3306
VDB_USER=<user>
VDB_PASSWORD=<password>
VDB_DATABASE=notes
VDB_SSL_CA=/path/to/vdb-ca.pem
VDB_REPLICA_HOST=<your-vdb-replica-host>   # optional
```

Optional tuning: `VDB_POOL_SIZE` (default 10), `VDB_CONNECT_TIMEOUT_MS` (5000), `VDB_QUERY_TIMEOUT_MS`
(10000). Keep `VDB_POOL_SIZE × number of server instances` below the connection limit of your plan.

## API

| Route | |
|---|---|
| `GET /api/health` | `200 {"status":"ok","database":{"version","tls","readOnly","latencyMs"}}` or `503` |
| `GET /api/notes?q=` | list or full-text search (replica) |
| `POST /api/notes` | `{"title","body"}` → `201`; `422` on invalid input (primary) |

## Vietnamese search: what the collation does

`utf8mb4_uca1400_vietnamese_ai_ci` ignores tone marks and case but keeps `ă â đ ê ô ơ ư` as separate
letters: `ha nôi` finds `Hà Nội`, `NGUYÊN THI HĂNG` finds `Nguyễn Thị Hằng`, but `pho` does **not**
find `phở`. For fully mark-free search use `utf8mb4_uca1400_ai_ci` on that column. Many syllables have
two letters, so the server needs `innodb_ft_min_token_size=2` (on vDB MariaDB, ask support to set it).
The integration tests pin these rules down.

## Notes

* `serverExternalPackages: ["mariadb"]` keeps the driver out of the bundle; routes using it declare
  `runtime = "nodejs"` (the driver cannot run on the Edge runtime).
* `server-only` stops `lib/db.ts` from being imported into client components.
* Pools are per process: serverless platforms that start many instances can exceed the server's
  connection limit. Prefer a long-running Node.js server close to the database.

## Related

* [vdb-mariadb-snippets](https://github.com/hitechcloudvn/vdb-mariadb-snippets): connection code in eight languages
* [vdb-mariadb-workshop](https://github.com/hitechcloudvn/vdb-mariadb-workshop): hands-on labs
* Official MariaDB AI tooling (MCP and agent plugins): [mariadb/ai-plugins](https://github.com/mariadb/ai-plugins)

## CI

[![CI](https://github.com/hitechcloudvn/vdb-mariadb-nextjs-example/actions/workflows/ci.yml/badge.svg)](https://github.com/hitechcloudvn/vdb-mariadb-nextjs-example/actions/workflows/ci.yml)

CI runs ESLint, `tsc --strict`, Vitest unit tests and `next build`, then integration tests and a
production `/api/health` check against **TLS-only MariaDB 10.11, 11.4 and 11.8** (the LTS versions
vDB MariaDB offers).

## License

[Apache-2.0](LICENSE) © 2026 HiTechCloud

## Project documents

[License](LICENSE) · [Security policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Support](SUPPORT.md) · [Changelog](CHANGELOG.md)
