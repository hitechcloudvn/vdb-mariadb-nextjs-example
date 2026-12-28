// Apply migrations/*.sql in order, once each, recording them in schema_migrations.
// usage: node scripts/migrate.mjs      (reads the same VDB_* variables as the app)
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mariadb from "mariadb";

const here = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = path.join(here, "..", "migrations");

/**
 * @param {import("mariadb").Connection} conn
 * @param {string} [dir]
 * @returns {Promise<string[]>} names of the migrations applied by this call
 */
export async function migrate(conn, dir = MIGRATIONS_DIR) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name VARCHAR(255) PRIMARY KEY,
       applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
  // Serialise concurrent deploys.
  const [{ got }] = await conn.query("SELECT GET_LOCK('schema_migrations', 30) AS got");
  if (Number(got) !== 1) throw new Error("could not acquire the migration lock");
  try {
    const done = new Set(
      (await conn.query("SELECT name FROM schema_migrations")).map((/** @type {{name: string}} */ r) => r.name),
    );
    const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
    const applied = [];
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = await readFile(path.join(dir, file), "utf8");
      // DDL auto-commits in MariaDB; keep one statement per file where possible.
      for (const statement of sql.split(/;\s*(?:\n|$)/).map((s) => s.trim()).filter(Boolean)) {
        await conn.query(statement);
      }
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
      applied.push(file);
    }
    return applied;
  } finally {
    await conn.query("SELECT RELEASE_LOCK('schema_migrations')");
  }
}

function env(name, fallback) {
  const value = process.env[name];
  if (value) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`environment variable ${name} is required`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { readFileSync } = await import("node:fs");
  const ca = process.env.VDB_SSL_CA;
  const conn = await mariadb.createConnection({
    host: env("VDB_HOST"),
    port: Number(env("VDB_PORT", "3306")),
    user: env("VDB_USER"),
    password: env("VDB_PASSWORD"),
    database: env("VDB_DATABASE"),
    ssl: ca ? { ca: readFileSync(ca), rejectUnauthorized: true } : undefined,
    connectTimeout: 5000,
  });
  try {
    const applied = await migrate(conn);
    console.log(applied.length ? `applied: ${applied.join(", ")}` : "nothing to apply");
  } finally {
    await conn.end();
  }
}
