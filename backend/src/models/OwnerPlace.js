const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OwnerPlace = sequelize.define('OwnerPlace', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  flexie_type_id: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT },
  specs: { type: DataTypes.JSON, defaultValue: {} },
  address_line: { type: DataTypes.STRING(300) },
  country_id: { type: DataTypes.INTEGER },
  state_id: { type: DataTypes.INTEGER },
  city_id: { type: DataTypes.INTEGER },
  area_id: { type: DataTypes.INTEGER },
  pincode: { type: DataTypes.STRING(12) },
  latitude: { type: DataTypes.DECIMAL(10, 8) },
  longitude: { type: DataTypes.DECIMAL(11, 8) },
  ownership_type: { type: DataTypes.ENUM('private', 'government'), defaultValue: 'private' },
  price_per_day: { type: DataTypes.DECIMAL(10, 2) },
  price_per_week: { type: DataTypes.DECIMAL(10, 2) },
  price_per_month: { type: DataTypes.DECIMAL(10, 2) },
  min_booking_days: { type: DataTypes.INTEGER, defaultValue: 1 },
  status: {
    type: DataTypes.ENUM('draft', 'pending_approval', 'approved', 'rejected', 'inactive', 'suspended'),
    defaultValue: 'draft',
  },
  rejection_reason: { type: DataTypes.TEXT },
  approved_by: { type: DataTypes.INTEGER },
  approved_at: { type: DataTypes.DATE },
  view_count: { type: DataTypes.INTEGER, defaultValue: 0 },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'owner_places',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = OwnerPlace;
