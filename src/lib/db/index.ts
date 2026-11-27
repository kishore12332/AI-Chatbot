import fs from "fs";
import path from "path";
import initSqlJs, { Database, SqlValue } from "sql.js";

const DB_PATH = path.join(process.cwd(), "data", "mahabalipuram.db");

let dbPromise: Promise<Database> | null = null;

async function openDb(): Promise<Database> {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(
      "Database not found. Run `npm run db:seed` first to create data/mahabalipuram.db.",
    );
  }

  const SQL = await initSqlJs({
    useOldExtensionFunctions: false,
    locateFile: (file) =>
      path.join(process.cwd(), "node_modules", "sql.js", "dist", file),
  });
  const fileBuffer = fs.readFileSync(DB_PATH);
  return new SQL.Database(fileBuffer);
}

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = openDb();
  }
  return dbPromise;
}

export function queryAll<T extends Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = [],
): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export function queryOne<T extends Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = [],
): T | undefined {
  return queryAll<T>(db, sql, params)[0];
}

export type PlaceRow = {
  id: string;
  destination_id: string;
  name: string;
  category: string;
  short_description: string;
  detailed_description: string;
  latitude: number;
  longitude: number;
  visit_duration_minutes: number;
  opening_hours: string | null;
  entry_fee: string | null;
  image_url: string | null;
  heritage_complex: string | null;
  is_start_point: number;
  is_active: number;
  last_verified_at: string | null;
};
