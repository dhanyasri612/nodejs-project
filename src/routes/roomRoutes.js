const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.get('/', verifyToken, roomController.getAllRooms);
router.post('/', verifyToken, isAdmin, roomController.createRoom);
router.put('/:id', verifyToken, isAdmin, roomController.updateRoom);
router.delete('/:id', verifyToken, isAdmin, roomController.deleteRoom);

module.exports = router;
