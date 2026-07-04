const db = require('../config/database');

/**
 * Checks if a room is available for a given time slot.
 */
const checkAvailability = async (room_id, start_time, end_time) => {
    const query = `
        SELECT id FROM bookings 
        WHERE room_id = $1
        AND status IN ('approved', 'pending')
        AND start_time >= NOW()
        AND (start_time < $2 AND end_time > $3)
        LIMIT 1
    `;
    const result = await db.query(query, [room_id, end_time, start_time]);
    return result.rows.length === 0;
};

/**
 * Suggests the next 3 available slots for a room.
 */
const suggestNextSlots = async (room_id, requested_duration_ms, start_search_time) => {
    const suggestions = [];
    let current_search = new Date(start_search_time);

    while (suggestions.length < 3) {
        const potential_end = new Date(current_search.getTime() + requested_duration_ms);
        const isAvailable = await checkAvailability(room_id, current_search, potential_end);

        if (isAvailable) {
            suggestions.push({
                start_time: new Date(current_search),
                end_time: new Date(potential_end)
            });
            current_search = new Date(potential_end);
        } else {
            current_search = new Date(current_search.getTime() + 30 * 60000);
        }

        if (current_search.getTime() > start_search_time.getTime() + 24 * 60 * 60000) break;
    }
    return suggestions;
};

/**
 * Suggests alternate rooms for the same time slot.
 */
const suggestAlternateRooms = async (start_time, end_time, required_capacity) => {
    const result = await db.query(
        'SELECT * FROM rooms WHERE capacity >= $1 ORDER BY priority_level DESC',
        [required_capacity || 1]
    );

    const availableRooms = [];
    for (const room of result.rows) {
        const isAvailable = await checkAvailability(room.id, start_time, end_time);
        if (isAvailable) {
            availableRooms.push(room);
        }
        if (availableRooms.length >= 3) break;
    }
    return availableRooms;
};

module.exports = {
    checkAvailability,
    suggestNextSlots,
    suggestAlternateRooms
};
