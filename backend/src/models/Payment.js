const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  booking_id: { type: DataTypes.INTEGER, allowNull: false },
  merchant_transaction_id: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  phonepe_transaction_id: { type: DataTypes.STRING(64) },
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), defaultValue: 'INR' },
  status: {
    type: DataTypes.ENUM('initiated', 'pending', 'success', 'failed', 'cancelled', 'refunded'),
    defaultValue: 'initiated',
  },
  payment_instrument: { type: DataTypes.STRING(50) },
  raw_request: { type: DataTypes.JSON },
  raw_response: { type: DataTypes.JSON },
  raw_callback_payload: { type: DataTypes.JSON },
  initiated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  completed_at: { type: DataTypes.DATE },
}, {
  tableName: 'payments',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Payment;
