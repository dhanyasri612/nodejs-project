const db = require('../config/database');
const { checkAvailability, suggestNextSlots, suggestAlternateRooms } = require('../utils/bookingUtils');

// Auto-complete bookings whose end_time has passed — called on every relevant request
const autoCompleteExpiredBookings = async () => {
    await db.query(`
        UPDATE bookings 
        SET status = 'completed', updated_at = NOW()
        WHERE status = 'approved' AND end_time < NOW()
    `);
    // Also expire stale pending bookings whose start_time has passed
    await db.query(`
        UPDATE bookings 
        SET status = 'cancelled', updated_at = NOW()
        WHERE status = 'pending' AND start_time < NOW()
    `);
};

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

        // Block on approved AND pending (not completed/cancelled/rejected)
        const conflictQuery = `
            SELECT id FROM bookings 
            WHERE room_id = $1 
            AND status IN ('approved', 'pending')
            AND start_time >= NOW()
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
            [user_id, room_id, start, end, 'pending', title || '']
        );

        await client.query('COMMIT');
        res.status(201).json({ message: 'Booking request submitted! Awaiting admin approval.', booking: result.rows[0] });
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: error.message });
    } finally {
        client.release();
    }
};

exports.getUserBookings = async (req, res) => {
    try {
        await autoCompleteExpiredBookings();

        const { page = 1, limit = 10, status } = req.query;
        const offset = (page - 1) * parseInt(limit);

        const conditions = ['b.user_id = $1'];
        const params = [req.userId];

        if (status) {
            conditions.push(`b.status = $${params.length + 1}`);
            params.push(status);
        } else {
            conditions.push(`b.status != 'cancelled'`);
        }

        const where = 'WHERE ' + conditions.join(' AND ');

        const countResult = await db.query(
            `SELECT COUNT(*) as count FROM bookings b ${where}`,
            params
        );
        const total = parseInt(countResult.rows[0].count);

        const result = await db.query(
            `SELECT b.*, r.name as room_name, r.capacity as room_capacity, r.amenities
             FROM bookings b 
             JOIN rooms r ON b.room_id = r.id 
             ${where}
             ORDER BY b.start_time DESC 
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, parseInt(limit), offset]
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
        await autoCompleteExpiredBookings();

        const { page = 1, limit = 20, status } = req.query;
        const offset = (page - 1) * parseInt(limit);

        let where = '';
        const params = [];
        if (status) {
            where = 'WHERE b.status = $1';
            params.push(status);
        }

        const countResult = await db.query(
            `SELECT COUNT(*) as count FROM bookings b ${where}`, params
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
             WHERE id = $1 AND user_id = $2 AND status IN ('approved', 'pending')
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

// Admin updates booking status — approve, reject, or revert approved back to pending
exports.updateBookingStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return res.status(400).json({ message: 'Status must be approved, rejected, or pending' });
        }

        // approved → can go to rejected or back to pending
        // pending → can go to approved or rejected
        const result = await db.query(
            `UPDATE bookings SET status = $1, updated_at = NOW()
             WHERE id = $2 AND status IN ('pending', 'approved')
             RETURNING *`,
            [status, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Booking not found or cannot be changed' });
        }
        res.status(200).json({ message: `Booking ${status}`, booking: result.rows[0] });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Availability check for regular users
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
             WHERE status IN ('approved', 'pending')
             AND start_time >= NOW()
             AND (start_time < $1 AND end_time > $2)`,
            [end, start]
        );

        res.status(200).json({ booked_room_ids: result.rows.map(r => r.room_id) });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Admin stats
exports.getStats = async (req, res) => {
    try {
        await autoCompleteExpiredBookings();

        const [totalBookings, totalRooms, totalUsers, todayBookings,
               bookingsPerDay, bookingsPerRoom, bookingsByStatus] = await Promise.all([
            db.query("SELECT COUNT(*) as count FROM bookings WHERE status NOT IN ('cancelled')"),
            db.query('SELECT COUNT(*) as count FROM rooms'),
            db.query("SELECT COUNT(*) as count FROM users WHERE role = 'user'"),
            db.query("SELECT COUNT(*) as count FROM bookings WHERE status IN ('approved','completed') AND DATE(start_time) = CURRENT_DATE"),
            db.query(`
                SELECT TO_CHAR(DATE(start_time), 'Mon DD') as day, COUNT(*) as count
                FROM bookings
                WHERE start_time >= CURRENT_DATE - INTERVAL '6 days'
                AND status NOT IN ('cancelled')
                GROUP BY DATE(start_time), TO_CHAR(DATE(start_time), 'Mon DD')
                ORDER BY DATE(start_time)
            `),
            db.query(`
                SELECT r.name as room, COUNT(b.id) as count
                FROM rooms r
                LEFT JOIN bookings b ON r.id = b.room_id AND b.status NOT IN ('cancelled')
                GROUP BY r.name ORDER BY count DESC
            `),
            db.query(`
                SELECT status, COUNT(*) as count
                FROM bookings GROUP BY status ORDER BY count DESC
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
