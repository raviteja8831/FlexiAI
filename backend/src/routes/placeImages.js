const router = require('express').Router();
const ctrl = require('../controllers/placeImageController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/place/:place_id', ctrl.getImages);
router.post('/place/:place_id', requireRole('owner'), ctrl.upload.single('image'), ctrl.uploadImage);
router.put('/:image_id/primary', requireRole('owner'), ctrl.setPrimary);
router.delete('/:image_id', requireRole('owner'), ctrl.deleteImage);

module.exports = router;
