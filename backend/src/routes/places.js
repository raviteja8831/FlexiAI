const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/placeController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

// Admin routes first — '/admin' and '/admin/pending' would otherwise collide with '/:id'
router.get('/admin/pending', requireRole('admin'), ctrl.adminGetPending);
router.get('/admin', requireRole('admin'), ctrl.adminGetAll);
router.put('/:id/approve', requireRole('admin'), ctrl.adminApprove);
router.put('/:id/reject', requireRole('admin'), [body('reason').optional().trim()], ctrl.adminReject);

router.get('/mine', requireRole('owner'), ctrl.getMine);
router.get('/search', requireRole('customer'), ctrl.search);
router.get('/:id', ctrl.getOne);
router.post('/', requireRole('owner'), [
  body('flexie_type_id').isInt(),
  body('title').trim().notEmpty(),
], ctrl.create);
router.put('/:id', requireRole('owner'), ctrl.update);
router.put('/:id/submit', requireRole('owner'), ctrl.submit);
router.delete('/:id', requireRole('owner'), ctrl.remove);

module.exports = router;
