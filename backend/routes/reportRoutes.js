const express = require('express');
const { exportReport, getAnalytics, getDashboard, getOverview } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/overview', protect, allowRoles('admin'), getOverview);
router.get('/analytics', protect, allowRoles('admin'), getAnalytics);
router.get('/dashboard', protect, allowRoles('admin'), getDashboard);
router.get('/export', protect, allowRoles('admin'), exportReport);

module.exports = router;
