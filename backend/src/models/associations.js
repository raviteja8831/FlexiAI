const User = require('./User');
const FlexieType = require('./FlexieType');
const Country = require('./Country');
const State = require('./State');
const City = require('./City');
const Area = require('./Area');
const NotificationTemplate = require('./NotificationTemplate');
const PlatformSetting = require('./PlatformSetting');
const Notification = require('./Notification');
const OwnerPlace = require('./OwnerPlace');
const PlaceImage = require('./PlaceImage');
const Booking = require('./Booking');
const PlaceBlockedDate = require('./PlaceBlockedDate');
const Payment = require('./Payment');
const Invoice = require('./Invoice');
const OwnerPayout = require('./OwnerPayout');
const DesignRequest = require('./DesignRequest');
const DesignAsset = require('./DesignAsset');

// Location hierarchy
Country.hasMany(State, { foreignKey: 'country_id', as: 'states' });
State.belongsTo(Country, { foreignKey: 'country_id', as: 'country' });

State.hasMany(City, { foreignKey: 'state_id', as: 'cities' });
City.belongsTo(State, { foreignKey: 'state_id', as: 'state' });

City.hasMany(Area, { foreignKey: 'city_id', as: 'areas' });
Area.belongsTo(City, { foreignKey: 'city_id', as: 'city' });

// Flexie types created by admin users
FlexieType.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

// Notifications
User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Owner places (listings)
User.hasMany(OwnerPlace, { foreignKey: 'owner_id', as: 'places' });
OwnerPlace.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });
OwnerPlace.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

FlexieType.hasMany(OwnerPlace, { foreignKey: 'flexie_type_id', as: 'places' });
OwnerPlace.belongsTo(FlexieType, { foreignKey: 'flexie_type_id', as: 'flexieType' });

OwnerPlace.belongsTo(Country, { foreignKey: 'country_id', as: 'country' });
OwnerPlace.belongsTo(State, { foreignKey: 'state_id', as: 'state' });
OwnerPlace.belongsTo(City, { foreignKey: 'city_id', as: 'city' });
OwnerPlace.belongsTo(Area, { foreignKey: 'area_id', as: 'area' });

OwnerPlace.hasMany(PlaceImage, { foreignKey: 'place_id', as: 'images' });
PlaceImage.belongsTo(OwnerPlace, { foreignKey: 'place_id', as: 'place' });

// Bookings
OwnerPlace.hasMany(Booking, { foreignKey: 'place_id', as: 'bookings' });
Booking.belongsTo(OwnerPlace, { foreignKey: 'place_id', as: 'place' });

User.hasMany(Booking, { foreignKey: 'customer_id', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });
Booking.belongsTo(User, { foreignKey: 'cancelled_by', as: 'canceller' });

OwnerPlace.hasMany(PlaceBlockedDate, { foreignKey: 'place_id', as: 'blockedDates' });
PlaceBlockedDate.belongsTo(OwnerPlace, { foreignKey: 'place_id', as: 'place' });

// Payments
Booking.hasMany(Payment, { foreignKey: 'booking_id', as: 'payments' });
Payment.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });

// Invoices
Booking.hasMany(Invoice, { foreignKey: 'booking_id', as: 'invoices' });
Invoice.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
Invoice.belongsTo(Payment, { foreignKey: 'payment_id', as: 'payment' });
Invoice.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });
Invoice.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

// Owner payouts
User.hasMany(OwnerPayout, { foreignKey: 'owner_id', as: 'payouts' });
OwnerPayout.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });
OwnerPayout.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
OwnerPayout.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });
OwnerPayout.belongsTo(User, { foreignKey: 'marked_by', as: 'marker' });

// Design production workflow
Booking.hasOne(DesignRequest, { foreignKey: 'booking_id', as: 'designRequest' });
DesignRequest.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
DesignRequest.belongsTo(OwnerPlace, { foreignKey: 'place_id', as: 'place' });
DesignRequest.belongsTo(User, { foreignKey: 'admin_id', as: 'admin' });
DesignRequest.belongsTo(User, { foreignKey: 'designer_id', as: 'designer' });

DesignRequest.hasMany(DesignAsset, { foreignKey: 'design_request_id', as: 'assets' });
DesignAsset.belongsTo(DesignRequest, { foreignKey: 'design_request_id', as: 'designRequest' });
DesignAsset.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploader' });

module.exports = {
  User, FlexieType, Country, State, City, Area,
  NotificationTemplate, PlatformSetting, Notification,
  OwnerPlace, PlaceImage, Booking, PlaceBlockedDate, Payment,
  Invoice, OwnerPayout, DesignRequest, DesignAsset,
};
