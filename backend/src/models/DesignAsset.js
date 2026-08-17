const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DesignAsset = sequelize.define('DesignAsset', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  design_request_id: { type: DataTypes.INTEGER, allowNull: false },
  uploaded_by: { type: DataTypes.INTEGER, allowNull: false },
  role: { type: DataTypes.ENUM('brief_photo', 'sample'), allowNull: false },
  slot: { type: DataTypes.ENUM('main_photo', 'sub_photo', 'logo') },
  image_url: { type: DataTypes.STRING(500), allowNull: false },
  thumbnail_url: { type: DataTypes.STRING(500) },
  notes: { type: DataTypes.STRING(300) },
  is_selected: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
  tableName: 'design_assets',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

module.exports = DesignAsset;
