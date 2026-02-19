const db = require('../config/database');

exports.createRoom = async (req, res) => {
    try {
        const { name, capacity, priority_level } = req.body;
        const [result] = await db.pool.execute(
            'INSERT INTO rooms (name, capacity, priority_level) VALUES (?, ?, ?)',
            [name, capacity, priority_level]
        );

        const [newRoom] = await db.pool.execute('SELECT * FROM rooms WHERE id = ?', [result.insertId]);
        res.status(201).json(newRoom[0]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getAllRooms = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM rooms ORDER BY priority_level DESC');
        res.status(200).json(result.rows);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateRoom = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, capacity, priority_level } = req.body;
        const [result] = await db.pool.execute(
            'UPDATE rooms SET name = ?, capacity = ?, priority_level = ?, updated_at = NOW() WHERE id = ?',
            [name, capacity, priority_level, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Room not found' });

        const [updatedRoom] = await db.pool.execute('SELECT * FROM rooms WHERE id = ?', [id]);
        res.status(200).json(updatedRoom[0]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteRoom = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.pool.execute('DELETE FROM rooms WHERE id = ?', [id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Room not found' });
        res.status(200).json({ message: 'Room deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
