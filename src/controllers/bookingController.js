const db = require('../config/database');
const { checkAvailability, suggestNextSlots, suggestAlternateRooms } = require('../utils/bookingUtils');

exports.requestBooking = async (req, res) => {
    const connection = await db.pool.getConnection();
    try {
        const { room_id, start_time, end_time, required_capacity } = req.body;
        const user_id = req.userId;

        const start = new Date(start_time);
        const end = new Date(end_time);

        if (start >= end) {
            return res.status(400).json({ message: 'Invalid time range' });
        }

        await connection.beginTransaction();

        // Interval Overlap Check inside Transaction
        const conflictQuery = `
      SELECT id FROM bookings 
      WHERE room_id = ? 
      AND status = 'approved'
      AND (start_time < ? AND end_time > ?)
      FOR UPDATE
    `;
        const [conflicts] = await connection.execute(conflictQuery, [room_id, end, start]);

        if (conflicts.length > 0) {
            await connection.rollback();

            const nextSlots = await suggestNextSlots(room_id, end - start, new Date());
            const altRooms = await suggestAlternateRooms(start, end, required_capacity);

            return res.status(409).json({
                message: 'Conflict detected. Room is already booked for this slot.',
                suggestions: {
                    next_available_slots: nextSlots,
                    alternate_rooms: altRooms
                }
            });
        }

        // Create booking
        const [result] = await connection.execute(
            'INSERT INTO bookings (user_id, room_id, start_time, end_time, status) VALUES (?, ?, ?, ?, ?)',
            [user_id, room_id, start, end, 'approved']
        );

        const [newBooking] = await connection.execute('SELECT * FROM bookings WHERE id = ?', [result.insertId]);

        await connection.commit();
        res.status(201).json({ message: 'Booking successful', booking: newBooking[0] });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ message: error.message });
    } finally {
        connection.release();
    }
};

exports.getUserBookings = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * parseInt(limit);

        const [countRows] = await db.pool.execute('SELECT COUNT(*) as count FROM bookings WHERE user_id = ?', [req.userId]);
        const total = countRows[0].count;

        const [rows] = await db.pool.execute(
            `SELECT b.*, r.name as room_name, r.capacity as room_capacity 
       FROM bookings b 
       JOIN rooms r ON b.room_id = r.id 
       WHERE b.user_id = ? 
       ORDER BY b.start_time DESC 
       LIMIT ? OFFSET ?`,
            [req.userId.toString(), limit.toString(), offset.toString()]
        );

        res.status(200).json({
            total,
            pages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            bookings: rows
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAllBookings = async (req, res) => {
    try {
        const [rows] = await db.pool.execute(
            'SELECT b.*, r.name as room_name, u.name as user_name FROM bookings b JOIN rooms r ON b.room_id = r.id JOIN users u ON b.user_id = u.id'
        );
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
