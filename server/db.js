require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path'); 

const db = new sqlite3.Database('./vsms.db');

function initDB() {
  try {
    const schemaPath = path.join(__dirname, 'vsms_schema_sqlite.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    db.exec(schema, (err) => {
      if (err) {
        console.error('SQL ERROR:', err.message);
      } else {
        console.log('Database initialized');
      }
    });

  } catch (err) {
    console.error('FILE ERROR:', err.message);
  }
}

initDB();

const pool = {
  query: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        db.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve([rows]);
        });
      } else {
        db.run(sql, params, function (err) {
          if (err) reject(err);
          else resolve([{ insertId: this.lastID, affectedRows: this.changes }]);
        });
      }
    });
  }
};

module.exports = pool;

