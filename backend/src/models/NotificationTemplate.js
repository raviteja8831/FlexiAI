const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const NotificationTemplate = sequelize.define('NotificationTemplate', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  event_key: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  title_template: { type: DataTypes.STRING(200), allowNull: false },
  body_template: { type: DataTypes.TEXT, allowNull: false },
  channels: { type: DataTypes.JSON, defaultValue: ['in_app'] },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'notification_templates',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = NotificationTemplate;
