const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));

router.get('/overview', ctrl.getOverview);

module.exports = router;
