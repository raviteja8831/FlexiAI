const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    // Without this, Sequelize serializes JS Date values (hold_expires_at, approved_at, ...)
    // as UTC while MySQL's own `DEFAULT CURRENT_TIMESTAMP` columns (created_at/updated_at)
    // use the server's SYSTEM timezone — a silent mismatch that breaks any date comparison
    // between the two (e.g. the booking hold-expiry cron). Must match the DB server's
    // actual system timezone (IST here); if you deploy to a server in a different zone,
    // update this — or better, standardize the whole stack on UTC and set MySQL's
    // `time_zone` accordingly instead of matching IST.
    timezone: '+05:30',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      underscored: true,
      timestamps: true,
    },
  }
);

module.exports = sequelize;
