const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const PlaceImage = require('../models/PlaceImage');
const OwnerPlace = require('../models/OwnerPlace');

const uploadDir = path.join(__dirname, '../../uploads');
const thumbDir = path.join(uploadDir, 'thumbs');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `place_${req.params.place_id}_${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new Error('Only image files allowed'), false);
};

exports.upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

const verifyPlaceOwner = (placeId, userId) => OwnerPlace.findOne({ where: { id: placeId, owner_id: userId } });

exports.uploadImage = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image uploaded' });
  const { place_id } = req.params;
  try {
    const place = await verifyPlaceOwner(place_id, req.user.id);
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });

    // Always encode thumbnails as JPEG — the filename must carry a matching
    // extension so express.static's mime lookup doesn't advertise the wrong Content-Type.
    const thumbFilename = `thumb_${path.basename(req.file.filename, path.extname(req.file.filename))}.jpg`;
    await sharp(req.file.path)
      .resize(400, 300, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toFile(path.join(thumbDir, thumbFilename));

    const existingCount = await PlaceImage.count({ where: { place_id } });
    const image = await PlaceImage.create({
      place_id,
      image_url: `/uploads/${req.file.filename}`,
      thumbnail_url: `/uploads/thumbs/${thumbFilename}`,
      is_primary: existingCount === 0,
      display_order: existingCount,
    });

    res.status(201).json({ success: true, image });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to save image' });
  }
};

exports.getImages = async (req, res) => {
  const { place_id } = req.params;
  try {
    const images = await PlaceImage.findAll({ where: { place_id }, order: [['display_order', 'ASC']] });
    res.json({ success: true, images });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch images' });
  }
};

exports.setPrimary = async (req, res) => {
  const { image_id } = req.params;
  try {
    const image = await PlaceImage.findOne({
      where: { id: image_id },
      include: [{ model: OwnerPlace, as: 'place', where: { owner_id: req.user.id } }],
    });
    if (!image) return res.status(404).json({ success: false, message: 'Image not found' });
    await PlaceImage.update({ is_primary: false }, { where: { place_id: image.place_id } });
    await image.update({ is_primary: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update image' });
  }
};

exports.deleteImage = async (req, res) => {
  const { image_id } = req.params;
  try {
    const image = await PlaceImage.findOne({
      where: { id: image_id },
      include: [{ model: OwnerPlace, as: 'place', where: { owner_id: req.user.id } }],
    });
    if (!image) return res.status(404).json({ success: false, message: 'Image not found' });

    const filePath = path.join(__dirname, '../../', image.image_url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (image.thumbnail_url) {
      const thumbPath = path.join(__dirname, '../../', image.thumbnail_url);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await image.destroy();
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete image' });
  }
};
