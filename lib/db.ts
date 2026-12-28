import "server-only";
import { readFileSync } from "node:fs";
import mariadb, { type Pool, type PoolConfig } from "mariadb";
import { loadConfig, type DbConfig, type Endpoint } from "./config";

export interface Pools {
  /** Writes and reads that must see the latest data. */
  primary: Pool;
  /** Reads that tolerate replication lag. Same pool as `primary` without a replica. */
  replica: Pool;
}

export function poolConfig(config: DbConfig, endpoint: Endpoint): PoolConfig {
  return {
    host: endpoint.host,
    port: endpoint.port,
    user: config.user,
    password: config.password,
    database: config.database,
    // TLS: trust only the vDB CA; rejectUnauthorized also verifies the host name.
    ssl: config.sslCa ? { ca: readFileSync(config.sslCa), rejectUnauthorized: true } : undefined,
    connectionLimit: config.connectionLimit,
    connectTimeout: config.connectTimeoutMs,
    acquireTimeout: config.connectTimeoutMs + 2000,
    queryTimeout: config.queryTimeoutMs,
    idleTimeout: 60,
    // Returns BIGINT ids as numbers (safe below 2^53) and dates as Date objects.
    bigIntAsNumber: true,
    insertIdAsNumber: true,
    checkDuplicate: false,
  };
}

export function createPools(config: DbConfig = loadConfig()): Pools {
  const primary = mariadb.createPool(poolConfig(config, config.primary));
  const sameServer =
    config.replica.host === config.primary.host && config.replica.port === config.primary.port;
  const replica = sameServer ? primary : mariadb.createPool(poolConfig(config, config.replica));
  return { primary, replica };
}

// One set of pools per server process. In development Next.js reloads modules on every edit,
// so keep the pools on globalThis instead of creating a new pool (and new connections) each time.
const globalForDb = globalThis as typeof globalThis & { __vdbPools?: Pools };

export function getPools(): Pools {
  globalForDb.__vdbPools ??= createPools();
  return globalForDb.__vdbPools;
}

export async function closePools(): Promise<void> {
  const pools = globalForDb.__vdbPools;
  globalForDb.__vdbPools = undefined;
  if (!pools) return;
  await pools.primary.end();
  if (pools.replica !== pools.primary) await pools.replica.end();
}
