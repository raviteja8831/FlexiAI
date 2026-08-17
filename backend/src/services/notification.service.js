const NotificationTemplate = require('../models/NotificationTemplate');
const Notification = require('../models/Notification');

function render(template, data) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => (data[key] !== undefined ? data[key] : `{{${key}}}`));
}

// Single seam every event in the app should go through: writes a `notifications` row
// from the matching admin-editable template, and pushes it live via socket.io. This is
// where real push delivery (FCM/Expo) would hook in later — nothing else needs to change.
async function notify(io, userId, eventKey, data = {}, relatedEntity = {}) {
  try {
    const template = await NotificationTemplate.findOne({ where: { event_key: eventKey, is_active: true } });
    if (!template) {
      console.warn(`[notify] No active template for event_key="${eventKey}" — skipped`);
      return null;
    }

    const notification = await Notification.create({
      user_id: userId,
      template_key: eventKey,
      title: render(template.title_template, data),
      message: render(template.body_template, data),
      type: eventKey.startsWith('booking') ? 'booking' : eventKey.startsWith('payment') ? 'payment'
        : eventKey.startsWith('listing') ? 'listing' : eventKey.startsWith('payout') ? 'payout' : 'system',
      related_entity_type: relatedEntity.type || null,
      related_entity_id: relatedEntity.id || null,
      sent_via: template.channels || ['in_app'],
    });

    io?.to(`user_${userId}`).emit('notification:new', {
      id: notification.id, title: notification.title, message: notification.message, type: notification.type,
    });

    return notification;
  } catch (err) {
    console.error(`[notify] Failed for event_key="${eventKey}", user=${userId}:`, err.message);
    return null;
  }
}

module.exports = { notify };
