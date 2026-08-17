const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DesignRequest = sequelize.define('DesignRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  booking_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  place_id: { type: DataTypes.INTEGER, allowNull: false },
  admin_id: { type: DataTypes.INTEGER, allowNull: false },
  designer_id: { type: DataTypes.INTEGER },
  brief_content: { type: DataTypes.TEXT },
  brief_colors: { type: DataTypes.JSON, defaultValue: [] },
  main_content: { type: DataTypes.STRING(200) },
  sub_content: { type: DataTypes.STRING(300) },
  status: {
    type: DataTypes.ENUM('assigned', 'samples_submitted', 'sample_selected', 'customer_approved', 'customer_rejected', 'deployed'),
    defaultValue: 'assigned',
  },
  customer_feedback: { type: DataTypes.TEXT },
  deployed_at: { type: DataTypes.DATE },
}, {
  tableName: 'design_requests',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = DesignRequest;
