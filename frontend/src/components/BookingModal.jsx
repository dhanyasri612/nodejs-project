import React, { useState } from 'react';
import api from '../services/api';
import { X, AlertCircle, Clock, CheckCircle } from 'lucide-react';

const BookingModal = ({ room, onClose, onSuccess }) => {
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState(null);

    const handleSubmit = async (e) => {
        e?.preventDefault();
        setLoading(true);
        setError(null);
        setSuggestions(null);

        try {
            await api.post('/bookings', {
                room_id: room.id,
                start_time: new Date(startTime).toISOString(),
                end_time: new Date(endTime).toISOString(),
                required_capacity: room.capacity
            });
            onSuccess();
        } catch (err) {
            if (err.response?.status === 409) {
                setSuggestions(err.response.data.suggestions);
            } else {
                setError(err.response?.data?.message || 'Booking failed');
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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '32px', position: 'relative' }}>
                <button onClick={onClose} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <X size={24} />
                </button>

                <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px' }}>Book {room.name}</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Priority Level {room.priority_level} • {room.capacity} seats</p>

                {error && (
                    <div style={{ background: 'rgba(244, 63, 94, 0.1)', border: '1px solid var(--error-red)', padding: '12px', borderRadius: '8px', display: 'flex', gap: '10px', marginBottom: '20px' }}>
                        <AlertCircle size={20} color="var(--error-red)" />
                        <span style={{ fontSize: '14px', color: 'var(--error-red)' }}>{error}</span>
                    </div>
                )}

                {!suggestions ? (
                    <form onSubmit={handleSubmit}>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--frosted-silver)' }}>Start Time</label>
                        <input
                            type="datetime-local"
                            className="input-field"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            required
                        />

                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--frosted-silver)' }}>End Time</label>
                        <input
                            type="datetime-local"
                            className="input-field"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            required
                        />

                        <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                            {loading ? 'Processing...' : 'Confirm Booking'}
                        </button>
                    </form>
                ) : (
                    <div>
                        <div style={{ background: 'rgba(251, 191, 36, 0.1)', border: '1px solid #fbbf24', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '16px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <Clock size={20} /> Slot Conflict
                            </h3>
                            <p style={{ fontSize: '14px', color: '#fbbf24' }}>This room is unavailable. Try these suggestions:</p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {suggestions.next_available_slots.map((slot, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => handleSuggestion(slot)}
                                    className="glass-card"
                                    style={{ padding: '12px', textAlign: 'left', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                                >
                                    <div style={{ fontSize: '13px' }}>
                                        <div style={{ fontWeight: '600' }}>Suggestion {idx + 1}</div>
                                        <div style={{ color: 'var(--text-secondary)' }}>
                                            {new Date(slot.start_time).toLocaleTimeString()} - {new Date(slot.end_time).toLocaleTimeString()}
                                        </div>
                                    </div>
                                    <CheckCircle size={18} color="var(--accent-teal)" />
                                </button>
                            ))}
                        </div>

                        <button onClick={() => setSuggestions(null)} className="btn-primary" style={{ width: '100%', marginTop: '24px', background: 'transparent', border: '1px solid var(--accent-teal)', color: 'var(--accent-teal)' }}>
                            Go Back
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookingModal;
