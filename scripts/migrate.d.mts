import type { Connection, PoolConnection } from "mariadb";

export declare const MIGRATIONS_DIR: string;
/** Apply pending migrations/*.sql; returns the names applied by this call. */
export declare function migrate(conn: Connection | PoolConnection, dir?: string): Promise<string[]>;
