const NotificationTemplate = require('../models/NotificationTemplate');

exports.getAll = async (req, res) => {
  try {
    const templates = await NotificationTemplate.findAll({ order: [['event_key', 'ASC']] });
    res.json({ success: true, templates });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch notification templates' });
  }
};

exports.update = async (req, res) => {
  try {
    const template = await NotificationTemplate.findByPk(req.params.id);
    if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
    const { title_template, body_template, channels, is_active } = req.body;
    await template.update({ title_template, body_template, channels, is_active });
    res.json({ success: true, template });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update template' });
  }
};
