const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlaceBlockedDate = sequelize.define('PlaceBlockedDate', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  place_id: { type: DataTypes.INTEGER, allowNull: false },
  start_date: { type: DataTypes.DATEONLY, allowNull: false },
  end_date: { type: DataTypes.DATEONLY, allowNull: false },
  reason: { type: DataTypes.STRING(300) },
}, {
  tableName: 'place_blocked_dates',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

module.exports = PlaceBlockedDate;
