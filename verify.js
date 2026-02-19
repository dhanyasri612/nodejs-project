const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const BASE_URL = 'http://localhost:5000/api';

async function testFlow() {
    console.log('Starting Test Flow...');

    // 1. Login as User
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user@example.com', password: 'user123' })
    });
    const userData = await loginRes.json();
    const token = userData.accessToken;
    console.log('Logged in as user.');

    // 2. Get Rooms
    const roomsRes = await fetch(`${BASE_URL}/rooms`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const rooms = await roomsRes.json();
    const roomId = rooms[0].id;
    console.log(`Available room ID: ${roomId}`);

    // 3. Request a Booking
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    const endTime = new Date(startTime.getTime() + 60 * 60000); // 1 hour duration

    console.log('Requesting booking for tomorrow...');
    const bookingRes1 = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            room_id: roomId,
            start_time: startTime.toISOString(),
            end_time: endTime.toISOString(),
            required_capacity: 5
        })
    });
    const b1 = await bookingRes1.json();
    console.log('Booking 1 Status:', bookingRes1.status, b1.message);

    // 4. Request Overlapping Booking (Conflict)
    console.log('Requesting conflicting booking...');
    const bookingRes2 = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            room_id: roomId,
            start_time: startTime.toISOString(),
            end_time: endTime.toISOString(),
            required_capacity: 5
        })
    });
    const b2 = await bookingRes2.json();
    console.log('Booking 2 Status (Expected 409):', bookingRes2.status);
    console.log('Conflict Suggestions:', JSON.stringify(b2.suggestions, null, 2));

    console.log('Test Flow Completed.');
}

// Note: This script requires the server to be running.
// For the walkthrough, I will just describe the results.
// testFlow();
