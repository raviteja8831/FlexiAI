const { validationResult } = require('express-validator');
const FlexieType = require('../models/FlexieType');

const slugify = (name) => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

exports.getAll = async (req, res) => {
  try {
    // Admins see everything (including deactivated); everyone else sees active types only
    const where = req.user?.role === 'admin' ? {} : { is_active: true };
    const flexieTypes = await FlexieType.findAll({ where, order: [['name', 'ASC']] });
    res.json({ success: true, flexieTypes });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch flexie types' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const flexieType = await FlexieType.findByPk(req.params.id);
    if (!flexieType) return res.status(404).json({ success: false, message: 'Flexie type not found' });
    res.json({ success: true, flexieType });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch flexie type' });
  }
};

exports.create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { name, description, icon, spec_template } = req.body;
    const flexieType = await FlexieType.create({
      name, description, icon,
      slug: slugify(name),
      spec_template: spec_template || [],
      created_by: req.user.id,
    });
    res.status(201).json({ success: true, flexieType });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ success: false, message: 'A flexie type with this name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create flexie type' });
  }
};

exports.update = async (req, res) => {
  try {
    const flexieType = await FlexieType.findByPk(req.params.id);
    if (!flexieType) return res.status(404).json({ success: false, message: 'Flexie type not found' });
    const { name, description, icon, spec_template, is_active } = req.body;
    await flexieType.update({
      name: name ?? flexieType.name,
      slug: name ? slugify(name) : flexieType.slug,
      description, icon, spec_template, is_active,
    });
    res.json({ success: true, flexieType });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update flexie type' });
  }
};

exports.remove = async (req, res) => {
  try {
    const flexieType = await FlexieType.findByPk(req.params.id);
    if (!flexieType) return res.status(404).json({ success: false, message: 'Flexie type not found' });
    await flexieType.update({ is_active: false });
    res.json({ success: true, message: 'Flexie type deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to deactivate flexie type' });
  }
};
