import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "@/lib/config";
import { poolConfig } from "@/lib/db";

const env = { VDB_HOST: "db.example.test", VDB_USER: "app", VDB_PASSWORD: "unit-test-only", VDB_DATABASE: "notes" };

describe("poolConfig", () => {
  it("verifies the server certificate and host name when a CA is configured", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "vdb-ca-"));
    const ca = path.join(dir, "ca.pem");
    writeFileSync(ca, "-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----\n");
    const config = loadConfig({ ...env, VDB_SSL_CA: ca });

    const pool = poolConfig(config, config.primary);
    expect(pool.ssl).toMatchObject({ rejectUnauthorized: true });
    expect(String((pool.ssl as { ca: Buffer }).ca)).toContain("BEGIN CERTIFICATE");
  });

  it("sets timeouts and pool size", () => {
    const config = loadConfig({ ...env, VDB_POOL_SIZE: "4", VDB_QUERY_TIMEOUT_MS: "1500" });
    const pool = poolConfig(config, config.primary);
    expect(pool).toMatchObject({ connectionLimit: 4, queryTimeout: 1500, connectTimeout: 5000 });
    expect(pool.ssl).toBeUndefined();
  });
});
