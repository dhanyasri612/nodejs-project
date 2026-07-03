const db = require('../config/database');
const { checkAvailability, suggestNextSlots, suggestAlternateRooms } = require('../utils/bookingUtils');

exports.requestBooking = async (req, res) => {
    const client = await db.pool.connect();
    try {
        const { room_id, start_time, end_time, required_capacity, title } = req.body;
        const user_id = req.userId;

        const start = new Date(start_time);
        const end = new Date(end_time);

        if (start >= end) {
            return res.status(400).json({ message: 'Invalid time range: end must be after start' });
        }
        if (start < new Date()) {
            return res.status(400).json({ message: 'Cannot book a time slot in the past' });
        }

        await client.query('BEGIN');

        const conflictQuery = `
            SELECT id FROM bookings 
            WHERE room_id = $1 
            AND status = 'approved'
            AND (start_time < $2 AND end_time > $3)
            FOR UPDATE
        `;
        const conflicts = await client.query(conflictQuery, [room_id, end, start]);

        if (conflicts.rows.length > 0) {
            await client.query('ROLLBACK');
            const nextSlots = await suggestNextSlots(room_id, end - start, new Date());
            const altRooms = await suggestAlternateRooms(start, end, required_capacity);
            return res.status(409).json({
                message: 'Conflict detected. Room is already booked for this slot.',
                suggestions: { next_available_slots: nextSlots, alternate_rooms: altRooms }
            });
        }

        const result = await client.query(
            'INSERT INTO bookings (user_id, room_id, start_time, end_time, status, title) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [user_id, room_id, start, end, 'approved', title || '']
        );

        await client.query('COMMIT');
        res.status(201).json({ message: 'Booking successful', booking: result.rows[0] });
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: error.message });
    } finally {
        client.release();
    }
};

exports.getUserBookings = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * parseInt(limit);

        const countResult = await db.query(
            "SELECT COUNT(*) as count FROM bookings WHERE user_id = $1 AND status != 'cancelled'",
            [req.userId]
        );
        const total = parseInt(countResult.rows[0].count);

        const result = await db.query(
            `SELECT b.*, r.name as room_name, r.capacity as room_capacity, r.amenities
             FROM bookings b 
             JOIN rooms r ON b.room_id = r.id 
             WHERE b.user_id = $1 AND b.status != 'cancelled'
             ORDER BY b.start_time DESC 
             LIMIT $2 OFFSET $3`,
            [req.userId, parseInt(limit), offset]
        );

        res.status(200).json({
            total,
            pages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            bookings: result.rows
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAllBookings = async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;
        const offset = (page - 1) * parseInt(limit);

        let where = '';
        const params = [];
        if (status) {
            where = 'WHERE b.status = $1';
            params.push(status);
        }

        const countResult = await db.query(
            `SELECT COUNT(*) as count FROM bookings b ${where}`,
            params
        );
        const total = parseInt(countResult.rows[0].count);

        const queryParams = [...params, parseInt(limit), offset];
        const limitIdx = params.length + 1;
        const offsetIdx = params.length + 2;

        const result = await db.query(
            `SELECT b.*, r.name as room_name, u.name as user_name, u.email as user_email
             FROM bookings b 
             JOIN rooms r ON b.room_id = r.id 
             JOIN users u ON b.user_id = u.id
             ${where}
             ORDER BY b.created_at DESC
             LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
            queryParams
        );

        res.status(200).json({
            total,
            pages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            bookings: result.rows
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// User cancels their own booking
exports.cancelBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query(
            `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
             WHERE id = $1 AND user_id = $2 AND status = 'approved'
             RETURNING *`,
            [id, req.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Booking not found or cannot be cancelled' });
        }
        res.status(200).json({ message: 'Booking cancelled successfully', booking: result.rows[0] });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Admin approves or rejects a booking
exports.updateBookingStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Status must be approved or rejected' });
        }

        const result = await db.query(
            `UPDATE bookings SET status = $1, updated_at = NOW()
             WHERE id = $2 AND status = 'pending'
             RETURNING *`,
            [status, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Booking not found or already processed' });
        }
        res.status(200).json({ message: `Booking ${status}`, booking: result.rows[0] });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Public availability check — used by regular users to check room availability
exports.checkRoomAvailability = async (req, res) => {
    try {
        const { start_time, end_time } = req.query;
        if (!start_time || !end_time) {
            return res.status(400).json({ message: 'start_time and end_time are required' });
        }
        const start = new Date(start_time);
        const end = new Date(end_time);

        const result = await db.query(
            `SELECT DISTINCT room_id FROM bookings
             WHERE status = 'approved'
             AND (start_time < $1 AND end_time > $2)`,
            [end, start]
        );

        const bookedRoomIds = result.rows.map(r => r.room_id);
        res.status(200).json({ booked_room_ids: bookedRoomIds });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Admin stats
exports.getStats = async (req, res) => {
    try {
        const [totalBookings, totalRooms, totalUsers, todayBookings,
               bookingsPerDay, bookingsPerRoom, bookingsByStatus] = await Promise.all([
            db.query("SELECT COUNT(*) as count FROM bookings WHERE status != 'cancelled'"),
            db.query('SELECT COUNT(*) as count FROM rooms'),
            db.query("SELECT COUNT(*) as count FROM users WHERE role = 'user'"),
            db.query(
                "SELECT COUNT(*) as count FROM bookings WHERE status = 'approved' AND DATE(start_time) = CURRENT_DATE"
            ),
            // Bookings per day — last 7 days
            db.query(`
                SELECT TO_CHAR(DATE(start_time), 'Mon DD') as day,
                       COUNT(*) as count
                FROM bookings
                WHERE start_time >= CURRENT_DATE - INTERVAL '6 days'
                AND status != 'cancelled'
                GROUP BY DATE(start_time), TO_CHAR(DATE(start_time), 'Mon DD')
                ORDER BY DATE(start_time)
            `),
            // Bookings per room
            db.query(`
                SELECT r.name as room, COUNT(b.id) as count
                FROM rooms r
                LEFT JOIN bookings b ON r.id = b.room_id AND b.status != 'cancelled'
                GROUP BY r.name
                ORDER BY count DESC
            `),
            // Bookings by status
            db.query(`
                SELECT status, COUNT(*) as count
                FROM bookings
                GROUP BY status
                ORDER BY count DESC
            `)
        ]);

        res.status(200).json({
            total_bookings: parseInt(totalBookings.rows[0].count),
            total_rooms: parseInt(totalRooms.rows[0].count),
            total_users: parseInt(totalUsers.rows[0].count),
            today_bookings: parseInt(todayBookings.rows[0].count),
            bookings_per_day: bookingsPerDay.rows.map(r => ({ day: r.day, count: parseInt(r.count) })),
            bookings_per_room: bookingsPerRoom.rows.map(r => ({ room: r.room, count: parseInt(r.count) })),
            bookings_by_status: bookingsByStatus.rows.map(r => ({ status: r.status, count: parseInt(r.count) }))
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
