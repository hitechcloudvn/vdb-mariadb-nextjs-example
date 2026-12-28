import type { Pool } from "mariadb";

export interface HealthReport {
  status: "ok" | "error";
  database: {
    reachable: boolean;
    version?: string;
    tls?: string;
    readOnly?: boolean;
    latencyMs?: number;
    error?: string;
  };
}

/** One round trip to the server; never throws. Error text is generic so nothing leaks. */
export async function checkDatabase(pool: Pool, timeoutMs = 2000): Promise<HealthReport> {
  const started = performance.now();
  try {
    const rows: { version: string; tls: string | null; read_only: number }[] = await pool.query({
      sql: `SELECT VERSION() AS version,
                   (SELECT VARIABLE_VALUE FROM information_schema.SESSION_STATUS
                     WHERE VARIABLE_NAME = 'Ssl_version') AS tls,
                   @@global.read_only AS read_only`,
      timeout: timeoutMs,
    });
    const row = rows[0];
    return {
      status: "ok",
      database: {
        reachable: true,
        version: row?.version,
        tls: row?.tls ? row.tls : "none",
        readOnly: row?.read_only === 1,
        latencyMs: Math.round((performance.now() - started) * 10) / 10,
      },
    };
  } catch {
    return { status: "error", database: { reachable: false, error: "database unavailable" } };
  }
}
