const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlatformSetting = sequelize.define('PlatformSetting', {
  key_name: { type: DataTypes.STRING(60), primaryKey: true },
  value: { type: DataTypes.TEXT },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'platform_settings',
  timestamps: true,
  createdAt: false,
  updatedAt: 'updated_at',
});

module.exports = PlatformSetting;
