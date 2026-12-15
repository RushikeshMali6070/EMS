const express = require('express');
const {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
  getAllRegistrations,
} = require('../controllers/registrationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/my', protect, getMyRegistrations);
router.post('/:eventId/register', protect, registerForEvent);
router.patch('/:id/cancel', protect, cancelRegistration);
router.get('/', protect, authorizeRoles('admin'), getAllRegistrations);

module.exports = router;
