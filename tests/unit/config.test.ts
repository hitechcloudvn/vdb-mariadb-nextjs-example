import { describe, expect, it } from "vitest";
import { loadConfig } from "@/lib/config";

const base = {
  VDB_HOST: "db.example.test",
  VDB_USER: "app",
  VDB_PASSWORD: "unit-test-only",
  VDB_DATABASE: "notes",
};

describe("loadConfig", () => {
  it("uses defaults and points the replica at the primary when none is set", () => {
    const config = loadConfig(base);
    expect(config.primary).toEqual({ host: "db.example.test", port: 3306 });
    expect(config.replica).toBe(config.primary);
    expect(config.sslCa).toBeUndefined();
    expect(config.connectionLimit).toBe(10);
    expect(config.connectTimeoutMs).toBe(5000);
  });

  it("reads a separate replica endpoint", () => {
    const config = loadConfig({ ...base, VDB_PORT: "3307", VDB_REPLICA_HOST: "replica.example.test" });
    expect(config.replica).toEqual({ host: "replica.example.test", port: 3307 });
  });

  it("rejects missing and invalid values", () => {
    expect(() => loadConfig({ ...base, VDB_HOST: "" })).toThrow(/VDB_HOST is required/);
    expect(() => loadConfig({ ...base, VDB_PORT: "70000" })).toThrow(/VDB_PORT must be an integer/);
    expect(() => loadConfig({ ...base, VDB_POOL_SIZE: "two" })).toThrow(/VDB_POOL_SIZE/);
  });
});
