const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OwnerPayout = sequelize.define('OwnerPayout', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  booking_id: { type: DataTypes.INTEGER, allowNull: false },
  invoice_id: { type: DataTypes.INTEGER },
  gross_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  commission_deducted: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  net_payout_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'processing', 'paid', 'failed'), defaultValue: 'pending' },
  payout_reference: { type: DataTypes.STRING(100) },
  paid_at: { type: DataTypes.DATE },
  marked_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'owner_payouts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = OwnerPayout;
