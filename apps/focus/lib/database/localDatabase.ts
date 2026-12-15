import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import type { PGlite } from "@electric-sql/pglite";

import { toParameterisedQuery } from "./parameterisedQuery";

/**
 * The built-in database used when DATABASE_URL is not set.
 *
 * It is PGlite: real PostgreSQL compiled to WebAssembly, running inside the Node.js server process
 * and storing its files in a local folder (.focus-data by default, or FOCUS_DATA_DIR). The API-key
 * migration is applied each time it opens. Every statement in the migration is idempotent, so
 * applying it again changes nothing.
 *
 * One server process owns the folder at a time. To run more than one process, or to deploy,
 * set DATABASE_URL instead (see SETUP.md).
 */

const MIGRATIONS = ["008_focus_api_keys.sql"] as const;

export type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;

export function localDataDirectory(): string {
  return resolve(process.env.FOCUS_DATA_DIR || join(process.cwd(), ".focus-data"));
}

async function openLocalDatabase(): Promise<PGlite> {
  const { PGlite } = await import("@electric-sql/pglite");
  const database = await PGlite.create(localDataDirectory());
  for (const migration of MIGRATIONS) {
    await database.exec(readFileSync(join(process.cwd(), "migrations", migration), "utf8"));
  }
  return database;
}

// Kept on globalThis so a development server reloading this module does not open the folder twice.
const holder = globalThis as typeof globalThis & { __focusLocalDatabase?: Promise<PGlite> };

function localDatabase(): Promise<PGlite> {
  if (!holder.__focusLocalDatabase) {
    holder.__focusLocalDatabase = openLocalDatabase().catch((error: unknown) => {
      holder.__focusLocalDatabase = undefined;
      throw error;
    });
  }
  return holder.__focusLocalDatabase;
}

/** A tagged-template client over the built-in database, returning rows like the Neon driver. */
export const localSql: SqlTag = async (strings, ...values) => {
  const database = await localDatabase();
  const { text, params } = toParameterisedQuery(strings, values);
  const result = await database.query(text, params);
  return result.rows;
};
