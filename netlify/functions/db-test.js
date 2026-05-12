const sql = require('mssql');

const CORS = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS };

  const config = {
    server:   process.env.DB_HOST,
    port:     Number(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
      encrypt:                false,
      trustServerCertificate: true,
    },
    connectionTimeout: 15000,
    requestTimeout:    15000,
  };

  let pool;
  try {
    pool = await sql.connect(config);

    const infoRes = await pool.request().query(`
      SELECT
        @@VERSION          AS sqlVersion,
        DB_NAME()          AS databaseName,
        GETDATE()          AS serverTime,
        SYSTEM_USER        AS connectedAs,
        @@SERVERNAME       AS serverName
    `);

    const tableRes = await pool.request().query(`
      SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE
      FROM   INFORMATION_SCHEMA.TABLES
      ORDER  BY TABLE_TYPE, TABLE_SCHEMA, TABLE_NAME
    `);

    return {
      statusCode: 200,
      headers: CORS,
      body: JSON.stringify({
        success:    true,
        connection: infoRes.recordset[0],
        tables:     tableRes.recordset,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: CORS,
      body: JSON.stringify({ success: false, error: err.message, code: err.code }),
    };
  } finally {
    if (pool) {
      try { await pool.close(); } catch (_) {}
    }
  }
};
