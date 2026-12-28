import type { Pool } from "mariadb";
import { describe, expect, it } from "vitest";
import { checkDatabase } from "@/lib/health";

const fakePool = (query: () => Promise<unknown>) => ({ query }) as unknown as Pool;

describe("checkDatabase", () => {
  it("reports version, TLS and latency", async () => {
    const report = await checkDatabase(
      fakePool(async () => [{ version: "11.4.5-MariaDB", tls: "TLSv1.3", read_only: 0 }]),
    );
    expect(report.status).toBe("ok");
    expect(report.database).toMatchObject({ reachable: true, version: "11.4.5-MariaDB", tls: "TLSv1.3", readOnly: false });
    expect(report.database.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("never leaks the driver error", async () => {
    const report = await checkDatabase(
      fakePool(async () => {
        throw new Error("Access denied for user 'app'@'10.0.0.5' (using password: YES)");
      }),
    );
    expect(report).toEqual({ status: "error", database: { reachable: false, error: "database unavailable" } });
  });
});
