const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.post('/', verifyToken, bookingController.requestBooking);
router.get('/my-bookings', verifyToken, bookingController.getUserBookings);
router.get('/all', verifyToken, isAdmin, bookingController.getAllBookings);

module.exports = router;
