const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));

router.get('/dashboard', ctrl.getDashboard);
router.get('/settings', ctrl.getSettings);
router.put('/settings', ctrl.updateSetting);
router.get('/users', ctrl.getUsers);
router.put('/users/:id/active', ctrl.setUserActive);
router.put('/users/:id/role', ctrl.setUserRole);
router.post('/designers', ctrl.createDesigner);

module.exports = router;
