const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.post('/', verifyToken, bookingController.requestBooking);
router.get('/my-bookings', verifyToken, bookingController.getUserBookings);
router.get('/availability', verifyToken, bookingController.checkRoomAvailability);
router.get('/stats', verifyToken, isAdmin, bookingController.getStats);
router.get('/all', verifyToken, isAdmin, bookingController.getAllBookings);
router.patch('/:id/cancel', verifyToken, bookingController.cancelBooking);
router.patch('/:id/status', verifyToken, isAdmin, bookingController.updateBookingStatus);

module.exports = router;
