const router = require('express').Router();
const ctrl = require('../controllers/locationController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/countries', ctrl.getCountries);
router.get('/states', ctrl.getStates);
router.get('/cities', ctrl.getCities);
router.get('/areas', ctrl.getAreas);
router.post('/cities', ctrl.createCity);
router.post('/areas', ctrl.createArea);
router.put('/cities/:id/verify', requireRole('admin'), ctrl.verifyCity);
router.put('/areas/:id/verify', requireRole('admin'), ctrl.verifyArea);

module.exports = router;
