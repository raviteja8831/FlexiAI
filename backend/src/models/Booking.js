const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  place_id: { type: DataTypes.INTEGER, allowNull: false },
  customer_id: { type: DataTypes.INTEGER, allowNull: false },
  start_date: { type: DataTypes.DATEONLY, allowNull: false },
  end_date: { type: DataTypes.DATEONLY, allowNull: false },
  total_days: { type: DataTypes.INTEGER, allowNull: false },
  price_per_day_snapshot: { type: DataTypes.DECIMAL(10, 2) },
  subtotal_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  commission_percent_snapshot: { type: DataTypes.DECIMAL(5, 2) },
  commission_amount: { type: DataTypes.DECIMAL(12, 2) },
  total_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'payment_pending', 'paid', 'active', 'completed', 'cancelled', 'expired'),
    defaultValue: 'pending',
  },
  owner_response_reason: { type: DataTypes.TEXT },
  requested_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  responded_at: { type: DataTypes.DATE },
  hold_expires_at: { type: DataTypes.DATE },
  reminder_sent: { type: DataTypes.BOOLEAN, defaultValue: false },
  cancelled_by: { type: DataTypes.INTEGER },
  cancellation_reason: { type: DataTypes.TEXT },
}, {
  tableName: 'bookings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Booking;
