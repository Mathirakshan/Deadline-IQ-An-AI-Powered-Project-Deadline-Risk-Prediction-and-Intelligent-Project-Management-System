import { Sequelize } from "sequelize";
import mysql from "mysql2/promise";
import fs from "node:fs";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

const parseBoolean = (val, fallback = false) => {
  if (val === undefined || val === null || val === "") return fallback;
  return ["true", "1", "yes", "on"].includes(String(val).toLowerCase());
};

const parseDatabaseUrl = (rawUrl) => {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, "") || "deadlineiq_db",
      hasSslParam: parsed.searchParams.has("ssl") || parsed.searchParams.has("ssl-mode"),
    };
  } catch (err) {
    console.warn(`[Database] Invalid DATABASE_URL ignored: ${err.message}`);
    return null;
  }
};

const urlConfig = parseDatabaseUrl(process.env.DATABASE_URL);

const DB_HOST = urlConfig?.host || process.env.DB_HOST || "127.0.0.1";
const DB_PORT = urlConfig?.port || Number(process.env.DB_PORT) || 3306;
const DB_USER = urlConfig?.user || process.env.DB_USER || "root";
const DB_PASSWORD = urlConfig?.password ?? process.env.DB_PASSWORD ?? "";
const DB_NAME = urlConfig?.database || process.env.DB_NAME || "deadlineiq_db";

// TiDB Cloud Serverless requires TLS 1.2+. Auto-enable for *.tidbcloud.com hosts.
const isTiDbCloud = DB_HOST.toLowerCase().includes("tidbcloud.com");
const useSsl = parseBoolean(
  process.env.DB_SSL,
  isTiDbCloud || Boolean(urlConfig?.hasSslParam) || DB_PORT === 4000
);

const buildSslOptions = () => {
  if (!useSsl) return undefined;
  const rejectUnauthorized = parseBoolean(process.env.DB_SSL_REJECT_UNAUTHORIZED, true);
  const sslOpts = {
    minVersion: "TLSv1.2",
    rejectUnauthorized,
  };
  if (process.env.DB_SSL_CA && fs.existsSync(process.env.DB_SSL_CA)) {
    sslOpts.ca = fs.readFileSync(process.env.DB_SSL_CA, "utf8");
  }
  return sslOpts;
};

const sslOptions = buildSslOptions();

const dialectOptions = {
  connectTimeout: 20000,
  decimalNumbers: true,
  ...(sslOptions ? { ssl: sslOptions } : {}),
};

// 1. Initialize Sequelize Instance (works for both local MySQL and TiDB Cloud Serverless)
const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: "mysql",
  dialectOptions,
  timezone: "+00:00",
  logging:
    process.env.NODE_ENV === "development" && parseBoolean(process.env.DB_LOGGING, false)
      ? (msg) => console.log(`[Sequelize] ${msg}`)
      : false,
  pool: {
    max: Number(process.env.DB_POOL_MAX) || 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  retry: {
    max: 3,
  },
});

/**
 * @description Automatically creates the database schema if it does not exist.
 * Skips gracefully when DB_AUTO_CREATE=false or when managed cloud DBs disallow CREATE DATABASE.
 */
const ensureDatabaseExists = async () => {
  const autoCreate = parseBoolean(process.env.DB_AUTO_CREATE, !isTiDbCloud);
  if (!autoCreate) {
    console.log(`[Database] Skipping auto-create (DB_AUTO_CREATE=false). Target schema: '${DB_NAME}'.`);
    return;
  }

  let connection;
  try {
    connection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      connectTimeout: 20000,
      ...(sslOptions ? { ssl: sslOptions } : {}),
    });

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    console.log(`[Database] Schema verification complete: '${DB_NAME}' is ready (SSL: ${useSsl ? "ON" : "OFF"}).`);
  } catch (error) {
    // On TiDB Cloud or restricted users, the schema may already exist even if CREATE DATABASE is denied.
    console.warn(`[Database] Auto-create skipped or failed (${error.message}). Proceeding to direct connection...`);
  } finally {
    if (connection) {
      await connection.end().catch(() => {});
    }
  }
};

export { sequelize, ensureDatabaseExists, DB_NAME, DB_HOST, DB_PORT, useSsl, isTiDbCloud };
