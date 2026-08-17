const router = require('express').Router();
const ctrl = require('../controllers/notificationTemplateController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));

router.get('/', ctrl.getAll);
router.put('/:id', ctrl.update);

module.exports = router;
