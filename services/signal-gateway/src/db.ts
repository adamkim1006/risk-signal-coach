import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for signal-gateway");
}

export const sql = postgres(databaseUrl);

export async function closeSql() {
  await sql.end();
}
