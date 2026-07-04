import React, { useState } from 'react';
import api from '../services/api';
import { X, AlertCircle, Clock, CheckCircle, Users, AlertTriangle } from 'lucide-react';

const BookingModal = ({ room, initialStart, initialEnd, onClose, onSuccess }) => {
    const [startTime, setStartTime] = useState(initialStart || '');
    const [endTime, setEndTime] = useState(initialEnd || '');
    const [title, setTitle] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState(null);

    const handleSubmit = async (e) => {
        e?.preventDefault();
        if (!startTime || !endTime) {
            setError('Please select both start and end times');
            return;
        }
        if (new Date(startTime) >= new Date(endTime)) {
            setError('End time must be after start time');
            return;
        }
        setLoading(true);
        setError(null);
        setSuggestions(null);

        try {
            await api.post('/bookings', {
                room_id: room.id,
                start_time: new Date(startTime).toISOString(),
                end_time: new Date(endTime).toISOString(),
                required_capacity: room.capacity,
                title
            });
            onSuccess('Booking request submitted! Awaiting admin approval.');
        } catch (err) {
            if (err.response?.status === 409) {
                setSuggestions(err.response.data.suggestions);
            } else if (err.response?.status === 500 && err.response?.data?.message?.includes('concurrent')) {
                setError('Another user just booked this slot. Please try a different time.');
            } else {
                setError(err.response?.data?.message || 'Booking failed. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestion = (slot) => {
        setStartTime(new Date(slot.start_time).toISOString().slice(0, 16));
        setEndTime(new Date(slot.end_time).toISOString().slice(0, 16));
        setSuggestions(null);
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '32px', position: 'relative' }}>
                <button onClick={onClose} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <X size={24} />
                </button>

                <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '4px' }}>Book {room.name}</h2>
                <div style={{ display: 'flex', gap: '16px', color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={13} /> {room.capacity} seats
                    </span>
                    <span>Priority Level {room.priority_level}</span>
                </div>

                {error && (
                    <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid var(--error-red)', padding: '12px 16px', borderRadius: '8px', display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'flex-start' }}>
                        <AlertCircle size={18} color="var(--error-red)" style={{ flexShrink: 0, marginTop: '1px' }} />
                        <span style={{ fontSize: '14px', color: 'var(--error-red)' }}>{error}</span>
                    </div>
                )}

                {!suggestions ? (
                    <form onSubmit={handleSubmit}>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>Meeting Title (optional)</label>
                        <input
                            type="text"
                            className="input-field"
                            placeholder="e.g. Team standup"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={100}
                        />

                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>Start Time</label>
                        <input
                            type="datetime-local"
                            className="input-field"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            required
                        />

                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>End Time</label>
                        <input
                            type="datetime-local"
                            className="input-field"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            required
                        />

                        {startTime && endTime && new Date(startTime) < new Date(endTime) && (
                            <div style={{ background: 'rgba(45,212,191,0.08)', border: '1px solid rgba(45,212,191,0.2)', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: 'var(--accent-teal)' }}>
                                Duration: {Math.round((new Date(endTime) - new Date(startTime)) / 60000)} minutes
                            </div>
                        )}

                        <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%', marginTop: '8px', opacity: loading ? 0.7 : 1 }}>
                            {loading ? 'Processing...' : 'Confirm Booking'}
                        </button>
                    </form>
                ) : (
                    <div>
                        <div style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid #fbbf24', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '15px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <AlertTriangle size={18} /> Slot Unavailable
                            </h3>
                            <p style={{ fontSize: '13px', color: '#fbbf24' }}>
                                This room is already booked for that time. Pick one of these available slots:
                            </p>
                        </div>

                        {/* Alternate rooms */}
                        {suggestions.alternate_rooms?.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '10px', fontWeight: '600' }}>Alternate rooms for your time slot:</p>
                                {suggestions.alternate_rooms.map((r) => (
                                    <div key={r.id} style={{ background: 'rgba(45,212,191,0.05)', border: '1px solid rgba(45,212,191,0.2)', borderRadius: '8px', padding: '10px 14px', marginBottom: '8px', fontSize: '13px' }}>
                                        <span style={{ fontWeight: '600', color: 'var(--accent-teal)' }}>{r.name}</span>
                                        <span style={{ color: 'var(--text-secondary)', marginLeft: '8px' }}>{r.capacity} seats • Priority {r.priority_level}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Next available slots */}
                        {suggestions.next_available_slots?.length > 0 && (
                            <div>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '10px', fontWeight: '600' }}>Next available slots for this room:</p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {suggestions.next_available_slots.map((slot, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleSuggestion(slot)}
                                            className="glass-card"
                                            style={{ padding: '12px 16px', textAlign: 'left', cursor: 'pointer', border: '1px solid rgba(45,212,191,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
                                        >
                                            <div style={{ fontSize: '13px' }}>
                                                <div style={{ fontWeight: '600', marginBottom: '2px' }}>Slot {idx + 1}</div>
                                                <div style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <Clock size={12} />
                                                    {new Date(slot.start_time).toLocaleString()} → {new Date(slot.end_time).toLocaleString()}
                                                </div>
                                            </div>
                                            <CheckCircle size={18} color="var(--accent-teal)" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <button onClick={() => setSuggestions(null)} className="btn-primary"
                            style={{ width: '100%', marginTop: '20px', background: 'transparent', border: '1px solid var(--accent-teal)', color: 'var(--accent-teal)', boxShadow: 'none' }}>
                            ← Go Back
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookingModal;
