const Country = require('../models/Country');
const State = require('../models/State');
const City = require('../models/City');
const Area = require('../models/Area');

exports.getCountries = async (req, res) => {
  try {
    const countries = await Country.findAll({ where: { is_active: true }, order: [['name', 'ASC']] });
    res.json({ success: true, countries });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch countries' });
  }
};

exports.getStates = async (req, res) => {
  const { country_id } = req.query;
  if (!country_id) return res.status(400).json({ success: false, message: 'country_id required' });
  try {
    const states = await State.findAll({ where: { country_id, is_active: true }, order: [['name', 'ASC']] });
    res.json({ success: true, states });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch states' });
  }
};

exports.getCities = async (req, res) => {
  const { state_id } = req.query;
  if (!state_id) return res.status(400).json({ success: false, message: 'state_id required' });
  try {
    const cities = await City.findAll({ where: { state_id, is_active: true }, order: [['name', 'ASC']] });
    res.json({ success: true, cities });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch cities' });
  }
};

exports.getAreas = async (req, res) => {
  const { city_id } = req.query;
  if (!city_id) return res.status(400).json({ success: false, message: 'city_id required' });
  try {
    const areas = await Area.findAll({ where: { city_id, is_active: true }, order: [['name', 'ASC']] });
    res.json({ success: true, areas });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch areas' });
  }
};

// Grow-on-write: if an owner's city isn't in the list yet, create it unverified
// so admin can merge/clean up duplicates later without blocking onboarding.
exports.createCity = async (req, res) => {
  const { state_id, name } = req.body;
  if (!state_id || !name) return res.status(400).json({ success: false, message: 'state_id and name required' });
  try {
    const [city] = await City.findOrCreate({
      where: { state_id, name: name.trim() },
      defaults: { is_verified: false },
    });
    res.status(201).json({ success: true, city });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create city' });
  }
};

exports.createArea = async (req, res) => {
  const { city_id, name } = req.body;
  if (!city_id || !name) return res.status(400).json({ success: false, message: 'city_id and name required' });
  try {
    const [area] = await Area.findOrCreate({
      where: { city_id, name: name.trim() },
      defaults: { is_verified: false },
    });
    res.status(201).json({ success: true, area });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create area' });
  }
};

// Admin: verify/merge cleanup for grow-on-write entries
exports.verifyCity = async (req, res) => {
  try {
    const city = await City.findByPk(req.params.id);
    if (!city) return res.status(404).json({ success: false, message: 'City not found' });
    await city.update({ is_verified: true });
    res.json({ success: true, city });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to verify city' });
  }
};

exports.verifyArea = async (req, res) => {
  try {
    const area = await Area.findByPk(req.params.id);
    if (!area) return res.status(404).json({ success: false, message: 'Area not found' });
    await area.update({ is_verified: true });
    res.json({ success: true, area });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to verify area' });
  }
};
