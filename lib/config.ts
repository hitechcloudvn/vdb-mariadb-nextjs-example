/** Database settings read from the environment. Values come from the customer portal. */
export interface Endpoint {
  host: string;
  port: number;
}

export interface DbConfig {
  primary: Endpoint;
  /** Read replica; equals `primary` when VDB_REPLICA_HOST is not set. */
  replica: Endpoint;
  user: string;
  password: string;
  database: string;
  /** Path to the CA certificate. When set, TLS is required and the host name is verified. */
  sslCa: string | undefined;
  connectionLimit: number;
  connectTimeoutMs: number;
  queryTimeoutMs: number;
}

export type Env = Readonly<Record<string, string | undefined>>;

function required(env: Env, name: string): string {
  const value = env[name];
  if (value === undefined || value === "") {
    throw new Error(`environment variable ${name} is required`);
  }
  return value;
}

function integer(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}, got "${raw}"`);
  }
  return value;
}

export function loadConfig(env: Env = process.env): DbConfig {
  const primary: Endpoint = {
    host: required(env, "VDB_HOST"),
    port: integer(env, "VDB_PORT", 3306, 1, 65535),
  };
  const replicaHost = env.VDB_REPLICA_HOST;
  const replica: Endpoint =
    replicaHost === undefined || replicaHost === ""
      ? primary
      : { host: replicaHost, port: integer(env, "VDB_REPLICA_PORT", primary.port, 1, 65535) };
  const sslCa = env.VDB_SSL_CA === "" ? undefined : env.VDB_SSL_CA;
  return {
    primary,
    replica,
    user: required(env, "VDB_USER"),
    password: required(env, "VDB_PASSWORD"),
    database: required(env, "VDB_DATABASE"),
    sslCa,
    connectionLimit: integer(env, "VDB_POOL_SIZE", 10, 1, 200),
    connectTimeoutMs: integer(env, "VDB_CONNECT_TIMEOUT_MS", 5000, 100, 60000),
    queryTimeoutMs: integer(env, "VDB_QUERY_TIMEOUT_MS", 10000, 100, 600000),
  };
}
