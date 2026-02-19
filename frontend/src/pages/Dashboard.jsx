import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { LogOut, Layout, Calendar, Users, Star } from 'lucide-react';
import BookingModal from '../components/BookingModal';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        fetchRooms();
    }, []);

    const fetchRooms = async () => {
        try {
            const response = await api.get('/rooms');
            setRooms(response.data);
        } catch (err) {
            console.error('Failed to fetch rooms');
        }
    };

    const handleBook = (room) => {
        setSelectedRoom(room);
        setIsModalOpen(true);
    };

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <div>
                    <h1 style={{ fontSize: '32px', fontWeight: '800', background: 'linear-gradient(to right, #2dd4bf, #cbd5e1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Room Booking System
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>Welcome back, {user?.name}</p>
                </div>
                <button onClick={logout} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(244, 63, 94, 0.2)', color: '#f43f5e', boxShadow: 'none' }}>
                    <LogOut size={18} /> Logout
                </button>
            </header>

            <section>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
                    <Layout size={24} color="var(--accent-teal)" />
                    <h2 style={{ fontSize: '20px', fontWeight: '600' }}>Available Rooms</h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
                    {rooms.map(room => (
                        <div key={room.id} className="glass-card" style={{ padding: '24px', transition: 'var(--transition-smooth)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '18px', fontWeight: '700' }}>{room.name}</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-teal)' }}>
                                    <Star size={16} fill="var(--accent-teal)" />
                                    <span style={{ fontWeight: '600' }}>P{room.priority_level}</span>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '16px', color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Users size={16} /> {room.capacity} Capacity
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Calendar size={16} /> Instant Book
                                </div>
                            </div>

                            <button onClick={() => handleBook(room)} className="btn-primary" style={{ width: '100%' }}>
                                Book Now
                            </button>
                        </div>
                    ))}
                </div>
            </section>

            {isModalOpen && (
                <BookingModal
                    room={selectedRoom}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        // Optionally refresh some state
                    }}
                />
            )}
        </div>
    );
};

export default Dashboard;
