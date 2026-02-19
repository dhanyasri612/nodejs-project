const db = require('./src/config/database');
const bcrypt = require('bcryptjs');

async function seed() {
    try {
        // Create Admin
        const adminPassword = await bcrypt.hash('admin123', 8);
        await db.pool.execute(`
      INSERT IGNORE INTO users (name, email, password, role) 
      VALUES (?, ?, ?, ?)`,
            ['Admin User', 'admin@example.com', adminPassword, 'admin']
        );

        // Create User
        const userPassword = await bcrypt.hash('user123', 8);
        await db.pool.execute(`
      INSERT IGNORE INTO users (name, email, password, role) 
      VALUES (?, ?, ?, ?)`,
            ['Normal User', 'user@example.com', userPassword, 'user']
        );

        // Create Rooms
        const rooms = [
            ['Conference Room A', 10, 5],
            ['Meeting Room B', 5, 3],
            ['Huddle Room C', 4, 1]
        ];

        for (const [name, capacity, priority] of rooms) {
            await db.pool.execute(`
        INSERT IGNORE INTO rooms (name, capacity, priority_level) 
        VALUES (?, ?, ?)`,
                [name, capacity, priority]
            );
        }

        console.log('MySQL Seeding completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
}

seed();
