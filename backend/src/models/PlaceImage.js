const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlaceImage = sequelize.define('PlaceImage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  place_id: { type: DataTypes.INTEGER, allowNull: false },
  image_url: { type: DataTypes.STRING(500), allowNull: false },
  thumbnail_url: { type: DataTypes.STRING(500) },
  is_primary: { type: DataTypes.BOOLEAN, defaultValue: false },
  display_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'place_images',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

module.exports = PlaceImage;
