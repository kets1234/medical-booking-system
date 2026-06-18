const express = require('express');
const controller = require('../controllers/scheduleController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/available', controller.available);
router.route('/').get(controller.list).post(protect, allowRoles('admin'), controller.create);
router
  .route('/:id')
  .get(controller.getById)
  .put(protect, allowRoles('admin'), controller.update)
  .delete(protect, allowRoles('admin'), controller.remove);

module.exports = router;
