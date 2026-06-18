const express = require('express');
const controller = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', protect, controller.list);
router.post('/push-token', protect, controller.registerPushToken);
router.post('/reminders/run', protect, allowRoles('admin'), controller.runReminders);
router.patch('/:id/read', protect, controller.markRead);

module.exports = router;
