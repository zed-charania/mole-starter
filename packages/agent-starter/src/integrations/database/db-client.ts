import { logger } from "../../monitoring/logger";
import { metrics } from "../../monitoring/metrics";

export interface DbRecord {
  id: string;
  [key: string]: unknown;
}

/**
 * Simple key-value store interface.
 *
 * Swap in a real DB adapter (Postgres, SQLite, etc.) by implementing
 * the DbAdapter interface and passing it to DbClient.
 */
export interface DbAdapter {
  get(table: string, id: string): Promise<DbRecord | null>;
  list(table: string, filter?: Record<string, unknown>): Promise<DbRecord[]>;
  upsert(table: string, record: DbRecord): Promise<DbRecord>;
  delete(table: string, id: string): Promise<boolean>;
}

/**
 * In-memory adapter — safe for local dev and testing.
 * Replace with a real DB adapter for production.
 */
export class InMemoryDbAdapter implements DbAdapter {
  private store = new Map<string, Map<string, DbRecord>>();

  async get(table: string, id: string): Promise<DbRecord | null> {
    return this.table(table).get(id) ?? null;
  }

  async list(table: string, filter?: Record<string, unknown>): Promise<DbRecord[]> {
    const records = Array.from(this.table(table).values());
    if (!filter) return records;
    return records.filter((r) =>
      Object.entries(filter).every(([k, v]) => r[k] === v)
    );
  }

  async upsert(table: string, record: DbRecord): Promise<DbRecord> {
    this.table(table).set(record.id, record);
    return record;
  }

  async delete(table: string, id: string): Promise<boolean> {
    return this.table(table).delete(id);
  }

  private table(name: string): Map<string, DbRecord> {
    if (!this.store.has(name)) {
      this.store.set(name, new Map());
    }
    return this.store.get(name)!;
  }
}

export class DbClient {
  constructor(private adapter: DbAdapter) {}

  async get(table: string, id: string): Promise<DbRecord | null> {
    const start = Date.now();
    try {
      const result = await this.adapter.get(table, id);
      metrics.observe("db_query_duration_ms", Date.now() - start, { op: "get", table });
      return result;
    } catch (err) {
      logger.error({ table, id, err }, "DB get failed");
      throw err;
    }
  }

  async list(table: string, filter?: Record<string, unknown>): Promise<DbRecord[]> {
    const start = Date.now();
    try {
      const result = await this.adapter.list(table, filter);
      metrics.observe("db_query_duration_ms", Date.now() - start, { op: "list", table });
      return result;
    } catch (err) {
      logger.error({ table, filter, err }, "DB list failed");
      throw err;
    }
  }

  async upsert(table: string, record: DbRecord): Promise<DbRecord> {
    const start = Date.now();
    try {
      const result = await this.adapter.upsert(table, record);
      metrics.observe("db_query_duration_ms", Date.now() - start, { op: "upsert", table });
      return result;
    } catch (err) {
      logger.error({ table, record, err }, "DB upsert failed");
      throw err;
    }
  }

  async delete(table: string, id: string): Promise<boolean> {
    const start = Date.now();
    try {
      const result = await this.adapter.delete(table, id);
      metrics.observe("db_query_duration_ms", Date.now() - start, { op: "delete", table });
      return result;
    } catch (err) {
      logger.error({ table, id, err }, "DB delete failed");
      throw err;
    }
  }
}
