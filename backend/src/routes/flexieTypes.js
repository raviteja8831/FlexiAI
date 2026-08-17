const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/flexieTypeController');
const { authenticate, requireRole } = require('../middleware/auth');

// Public read (still passes through `authenticate` optionally would be nicer, but keeping
// consistent with AgriAI's all-routes-authenticated convention for simplicity in v1)
router.use(authenticate);

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getOne);
router.post('/', requireRole('admin'), [
  body('name').trim().notEmpty(),
], ctrl.create);
router.put('/:id', requireRole('admin'), ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;
