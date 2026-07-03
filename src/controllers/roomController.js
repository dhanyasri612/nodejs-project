const db = require('../config/database');

exports.createRoom = async (req, res) => {
    try {
        const { name, capacity, priority_level, amenities } = req.body;
        if (!name || !capacity) {
            return res.status(400).json({ message: 'Name and capacity are required' });
        }
        if (parseInt(capacity) < 1) {
            return res.status(400).json({ message: 'Capacity must be at least 1' });
        }
        const result = await db.query(
            'INSERT INTO rooms (name, capacity, priority_level, amenities) VALUES ($1, $2, $3, $4) RETURNING *',
            [name.trim(), parseInt(capacity), parseInt(priority_level) || 1, amenities || '']
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).json({ message: 'A room with this name already exists' });
        }
        res.status(500).json({ message: error.message });
    }
};

exports.getAllRooms = async (req, res) => {
    try {
        const { search, min_capacity } = req.query;
        let query = 'SELECT * FROM rooms';
        const params = [];
        const conditions = [];

        if (search) {
            conditions.push(`name ILIKE $${params.length + 1}`);
            params.push(`%${search}%`);
        }
        if (min_capacity) {
            conditions.push(`capacity >= $${params.length + 1}`);
            params.push(parseInt(min_capacity));
        }
        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }
        query += ' ORDER BY priority_level DESC';

        const result = await db.query(query, params);
        res.status(200).json(result.rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateRoom = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, capacity, priority_level, amenities } = req.body;
        if (!name || !capacity) {
            return res.status(400).json({ message: 'Name and capacity are required' });
        }
        const result = await db.query(
            'UPDATE rooms SET name = $1, capacity = $2, priority_level = $3, amenities = $4, updated_at = NOW() WHERE id = $5 RETURNING *',
            [name.trim(), parseInt(capacity), parseInt(priority_level) || 1, amenities || '', id]
        );
        if (result.rows.length === 0) return res.status(404).json({ message: 'Room not found' });
        res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).json({ message: 'A room with this name already exists' });
        }
        res.status(500).json({ message: error.message });
    }
};

exports.deleteRoom = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM rooms WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Room not found' });
        res.status(200).json({ message: 'Room deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
