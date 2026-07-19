import { Sequelize } from "sequelize";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;

// 1. Initialize Sequelize Instance
const sequelize = new Sequelize(
  DB_NAME || "deadlineiq_db",
  DB_USER || "root",
  DB_PASSWORD,
  {
    host: DB_HOST || "127.0.0.1",
    port: DB_PORT || 3306,
    dialect: "mysql",
    // Log executed SQL queries only in development mode
    logging: process.env.NODE_ENV === "development" ? (msg) => console.log(`[Sequelize] ${msg}`) : false,
    pool: {
      max: 5,          // Maximum number of connections in pool
      min: 0,          // Minimum number of connections in pool
      acquire: 30000,  // Maximum time (ms) that pool will try to get connection before throwing error
      idle: 10000,     // Maximum time (ms) that a connection can be idle before being released
    },
  }
);

/**
 * @description Automatically creates the database schema if it does not exist in MySQL.
 * Prevents "database 'deadlineiq_db' does not exist" connection errors.
 */
const ensureDatabaseExists = async () => {
  try {
    // Establish connection to local MySQL server without selecting a database
    const connection = await mysql.createConnection({
      host: DB_HOST || "127.0.0.1",
      port: DB_PORT || 3306,
      user: DB_USER || "root",
      password: DB_PASSWORD,
    });

    // Create the schema if it's missing
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME || "deadlineiq_db"}\`;`);
    await connection.end();
    console.log(`[Database] Schema verification complete: '${DB_NAME || "deadlineiq_db"}' is ready.`);
  } catch (error) {
    console.error(`[Database] Schema creation failed: ${error.message}`);
    throw error;
  }
};

export { sequelize, ensureDatabaseExists };
