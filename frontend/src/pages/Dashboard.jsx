import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
    LogOut, Layout, Calendar, Users, Star, Plus, Edit2, Trash2,
    Clock, CheckCircle, XCircle, Search,
    BarChart2, TrendingUp, RefreshCw
} from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import BookingModal from '../components/BookingModal';
import { Toast, useToast } from '../components/Toast';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
    const map = {
        approved:  { bg: 'rgba(16,185,129,0.15)',  color: '#10b981', icon: <CheckCircle size={13}/> },
        pending:   { bg: 'rgba(251,191,36,0.15)',   color: '#fbbf24', icon: <Clock size={13}/> },
        rejected:  { bg: 'rgba(244,63,94,0.15)',    color: '#f43f5e', icon: <XCircle size={13}/> },
        cancelled: { bg: 'rgba(148,163,184,0.15)',  color: '#94a3b8', icon: <XCircle size={13}/> },
        completed: { bg: 'rgba(139,92,246,0.15)',   color: '#8b5cf6', icon: <CheckCircle size={13}/> },
    };
    const s = map[status] || map.pending;
    return (
        <span style={{ background: s.bg, color: s.color, padding: '4px 10px', borderRadius: '20px',
            fontSize: '12px', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            {s.icon} {status}
        </span>
    );
};

const AmenityTag = ({ label }) => (
    <span style={{ background: 'rgba(45,212,191,0.08)', border: '1px solid rgba(45,212,191,0.2)',
        color: 'var(--accent-teal)', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>
        {label}
    </span>
);

const tabStyle = (active) => ({
    padding: '8px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontWeight: '600', fontSize: '14px', transition: 'var(--transition-smooth)',
    background: active ? 'var(--accent-teal)' : 'transparent',
    color: active ? 'var(--bg-deep)' : 'var(--text-secondary)',
    boxShadow: active ? '0 0 15px var(--accent-teal-glow)' : 'none',
});

// ─── Room Form (Admin) ────────────────────────────────────────────────────────
const AMENITY_OPTIONS = ['Projector', 'Whiteboard', 'Video Call', 'AC', 'TV Screen', 'Coffee', 'Wheelchair'];

const RoomForm = ({ initial, onSave, onCancel, toast }) => {
    const [name, setName] = useState(initial?.name || '');
    const [capacity, setCapacity] = useState(initial?.capacity || '');
    const [priority, setPriority] = useState(initial?.priority_level || 1);
    const [amenities, setAmenities] = useState(
        initial?.amenities ? initial.amenities.split(',').map(a => a.trim()).filter(Boolean) : []
    );
    const [loading, setLoading] = useState(false);

    const toggleAmenity = (a) =>
        setAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const payload = { name, capacity: parseInt(capacity), priority_level: parseInt(priority), amenities: amenities.join(', ') };
            if (initial) await api.put(`/rooms/${initial.id}`, payload);
            else await api.post('/rooms', payload);
            toast(initial ? 'Room updated successfully' : 'Room created successfully', 'success');
            onSave();
        } catch (err) {
            toast(err.response?.data?.message || 'Failed to save room', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <input className="input-field" style={{ marginBottom: 0 }} placeholder="Room name"
                value={name} onChange={e => setName(e.target.value)} required />
            <input className="input-field" style={{ marginBottom: 0 }} type="number" min="1"
                placeholder="Capacity (seats)" value={capacity} onChange={e => setCapacity(e.target.value)} required />
            <div>
                <label style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                    Priority Level: {priority}
                </label>
                <input type="range" min="1" max="10" value={priority} onChange={e => setPriority(e.target.value)}
                    style={{ width: '100%', accentColor: 'var(--accent-teal)' }} />
            </div>
            <div>
                <label style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Amenities</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {AMENITY_OPTIONS.map(a => (
                        <button key={a} type="button" onClick={() => toggleAmenity(a)}
                            style={{ padding: '5px 12px', borderRadius: '20px', border: `1px solid ${amenities.includes(a) ? 'var(--accent-teal)' : 'rgba(255,255,255,0.15)'}`,
                                background: amenities.includes(a) ? 'rgba(45,212,191,0.15)' : 'transparent',
                                color: amenities.includes(a) ? 'var(--accent-teal)' : 'var(--text-secondary)',
                                cursor: 'pointer', fontSize: '12px', fontWeight: '500' }}>
                            {a}
                        </button>
                    ))}
                </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '10px' }} disabled={loading}>
                    {loading ? 'Saving...' : (initial ? 'Update Room' : 'Create Room')}
                </button>
                <button type="button" onClick={onCancel} className="btn-primary"
                    style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'var(--text-secondary)', boxShadow: 'none' }}>
                    Cancel
                </button>
            </div>
        </form>
    );
};

// ─── Stats Cards ──────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, color }) => (
    <div className="glass-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ background: `${color}20`, padding: '12px', borderRadius: '12px' }}>
            {React.cloneElement(icon, { size: 22, color })}
        </div>
        <div>
            <div style={{ fontSize: '26px', fontWeight: '800', color }}>{value}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>{label}</div>
        </div>
    </div>
);

// ─── Admin Panel ──────────────────────────────────────────────────────────────
const AdminPanel = ({ rooms, onRefresh, toast }) => {
    const [showForm, setShowForm] = useState(false);
    const [editRoom, setEditRoom] = useState(null);
    const [allBookings, setAllBookings] = useState([]);
    const [bookingPage, setBookingPage] = useState(1);
    const [bookingTotal, setBookingTotal] = useState(0);
    const [statusFilter, setStatusFilter] = useState('');
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');

    // Fetch stats whenever overview tab is active
    useEffect(() => {
        if (activeTab === 'overview') fetchStats();
    }, [activeTab]);

    // Fetch bookings whenever bookings tab is active, page or filter changes
    useEffect(() => {
        if (activeTab === 'bookings') fetchAllBookings();
    }, [activeTab, bookingPage, statusFilter]);

    const fetchStats = async () => {
        setStatsLoading(true);
        try {
            const r = await api.get('/bookings/stats');
            setStats(r.data);
        } catch (err) {
            toast(err.response?.data?.message || 'Failed to load stats', 'error');
        } finally {
            setStatsLoading(false);
        }
    };

    const fetchAllBookings = async () => {
        try {
            const params = new URLSearchParams({ page: bookingPage, limit: 15 });
            if (statusFilter) params.append('status', statusFilter);
            const r = await api.get(`/bookings/all?${params}`);
            setAllBookings(r.data.bookings);
            setBookingTotal(r.data.total);
        } catch (err) {
            toast(err.response?.data?.message || 'Failed to load bookings', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this room? All its bookings will be removed.')) return;
        try { await api.delete(`/rooms/${id}`); toast('Room deleted', 'success'); onRefresh(); }
        catch (err) { toast(err.response?.data?.message || 'Delete failed', 'error'); }
    };

    const handleBookingStatus = async (id, status) => {
        try {
            await api.patch(`/bookings/${id}/status`, { status });
            toast(`Booking ${status}`, 'success');
            fetchAllBookings();
        } catch (err) { toast(err.response?.data?.message || 'Action failed', 'error'); }
    };

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                {['overview', 'rooms', 'bookings'].map(tab => (
                    <button key={tab} style={tabStyle(activeTab === tab)} onClick={() => {
                        setActiveTab(tab);
                        if (tab !== 'bookings') { setBookingPage(1); setStatusFilter(''); }
                    }}>
                        {tab === 'overview' ? '📊 Overview' : tab === 'rooms' ? '🏠 Rooms' : '📅 Bookings'}
                    </button>
                ))}
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
                <div className="fade-in">
                    {statsLoading ? (
                        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                            Loading stats...
                        </div>
                    ) : stats ? (
                        <>
                            {/* Stat Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                                <StatCard icon={<Calendar />} label="Total Bookings" value={stats.total_bookings} color="#2dd4bf" />
                                <StatCard icon={<Layout />} label="Total Rooms" value={stats.total_rooms} color="#a78bfa" />
                                <StatCard icon={<Users />} label="Registered Users" value={stats.total_users} color="#fb923c" />
                                <StatCard icon={<TrendingUp />} label="Today's Bookings" value={stats.today_bookings} color="#10b981" />
                            </div>

                            {/* Charts row 1: Area chart + Pie chart */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>

                                {/* Bookings last 7 days */}
                                <div className="glass-card" style={{ padding: '20px' }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <BarChart2 size={15} color="var(--accent-teal)" /> Bookings — Last 7 Days
                                    </h3>
                                    {stats.bookings_per_day.length > 0 ? (
                                        <ResponsiveContainer width="100%" height={200}>
                                            <AreaChart data={stats.bookings_per_day} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                                <defs>
                                                    <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3} />
                                                        <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                                                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9', fontSize: '13px' }} />
                                                <Area type="monotone" dataKey="count" name="Bookings" stroke="#2dd4bf" strokeWidth={2} fill="url(#tealGrad)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                                            No bookings in the last 7 days
                                        </div>
                                    )}
                                </div>

                                {/* Bookings by status pie */}
                                <div className="glass-card" style={{ padding: '20px' }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <CheckCircle size={15} color="var(--accent-teal)" /> Bookings by Status
                                    </h3>
                                    {stats.bookings_by_status.length > 0 ? (
                                        <ResponsiveContainer width="100%" height={200}>
                                            <PieChart>
                                                <Pie data={stats.bookings_by_status} dataKey="count" nameKey="status"
                                                    cx="50%" cy="50%" outerRadius={75} innerRadius={40}
                                                    paddingAngle={3} label={({ status, percent }) => `${status} ${(percent * 100).toFixed(0)}%`}
                                                    labelLine={false}>
                                                    {stats.bookings_by_status.map((entry) => {
                                                        const colors = { approved: '#10b981', pending: '#fbbf24', rejected: '#f43f5e', cancelled: '#94a3b8', completed: '#8b5cf6' };
                                                        return <Cell key={entry.status} fill={colors[entry.status] || '#2dd4bf'} />;
                                                    })}
                                                </Pie>
                                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9', fontSize: '13px' }} />
                                                <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{v}</span>} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                                            No booking data
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Chart row 2: Bar chart bookings per room */}
                            <div className="glass-card" style={{ padding: '20px', marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Layout size={15} color="var(--accent-teal)" /> Bookings per Room
                                </h3>
                                {stats.bookings_per_room.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={200}>
                                        <BarChart data={stats.bookings_per_room} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.9} />
                                                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0.7} />
                                                </linearGradient>
                                            </defs>
                                            <XAxis dataKey="room" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                                            <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9', fontSize: '13px' }} />
                                            <Bar dataKey="count" name="Bookings" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                                        No room data
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <button onClick={fetchStats} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <RefreshCw size={13} /> Refresh
                                </button>
                            </div>
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                            No data available.
                        </div>
                    )}
                </div>
            )}

            {/* Rooms Tab */}
            {activeTab === 'rooms' && (
                <div className="fade-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ fontSize: '18px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Layout size={18} color="var(--accent-teal)" /> Manage Rooms ({rooms.length})
                        </h2>
                        {!showForm && !editRoom && (
                            <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px' }}
                                onClick={() => setShowForm(true)}>
                                <Plus size={16} /> Add Room
                            </button>
                        )}
                    </div>
                    {(showForm || editRoom) && (
                        <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '16px' }}>
                                {editRoom ? `Edit: ${editRoom.name}` : 'New Room'}
                            </h3>
                            <RoomForm initial={editRoom} toast={toast}
                                onSave={() => { setShowForm(false); setEditRoom(null); onRefresh(); }}
                                onCancel={() => { setShowForm(false); setEditRoom(null); }} />
                        </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {rooms.map(room => (
                            <div key={room.id} className="glass-card" style={{ padding: '16px 20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                                    <div>
                                        <span style={{ fontWeight: '600', fontSize: '16px' }}>{room.name}</span>
                                        <div style={{ display: 'flex', gap: '16px', marginTop: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={13}/> {room.capacity} seats</span>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Star size={13} fill="var(--accent-teal)" color="var(--accent-teal)"/> P{room.priority_level}</span>
                                        </div>
                                        {room.amenities && (
                                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                                                {room.amenities.split(',').map(a => a.trim()).filter(Boolean).map(a => <AmenityTag key={a} label={a} />)}
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button onClick={() => { setEditRoom(room); setShowForm(false); }}
                                            style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid var(--accent-teal)', color: 'var(--accent-teal)', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
                                            <Edit2 size={14}/> Edit
                                        </button>
                                        <button onClick={() => handleDelete(room.id)}
                                            style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid var(--error-red)', color: 'var(--error-red)', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
                                            <Trash2 size={14}/> Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {rooms.length === 0 && <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '40px' }}>No rooms yet.</p>}
                    </div>
                </div>
            )}

            {/* Bookings Tab */}
            {activeTab === 'bookings' && (
                <div className="fade-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                        <h2 style={{ fontSize: '18px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Calendar size={18} color="var(--accent-teal)"/> All Bookings ({bookingTotal})
                        </h2>
                        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setBookingPage(1); }}
                            style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 12px', color: 'white', fontSize: '13px' }}>
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="completed">Completed</option>
                            <option value="rejected">Rejected</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {allBookings.map(b => (
                            <div key={b.id} className="glass-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                                <div>
                                    <div style={{ fontWeight: '600' }}>{b.room_name}
                                        {b.title && <span style={{ fontWeight: '400', color: 'var(--text-secondary)', fontSize: '13px' }}> — {b.title}</span>}
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>{b.user_name} ({b.user_email})</div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                        <Clock size={12}/> {new Date(b.start_time).toLocaleString()} → {new Date(b.end_time).toLocaleString()}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <StatusBadge status={b.status} />
                                    {b.status === 'pending' && (
                                        <>
                                            <button onClick={() => handleBookingStatus(b.id, 'approved')}
                                                style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid #10b981', color: '#10b981', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                ✓ Approve
                                            </button>
                                            <button onClick={() => handleBookingStatus(b.id, 'rejected')}
                                                style={{ background: 'rgba(244,63,94,0.15)', border: '1px solid var(--error-red)', color: 'var(--error-red)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                ✗ Reject
                                            </button>
                                        </>
                                    )}
                                    {b.status === 'approved' && (
                                        <>
                                            <button onClick={() => handleBookingStatus(b.id, 'rejected')}
                                                style={{ background: 'rgba(244,63,94,0.15)', border: '1px solid var(--error-red)', color: 'var(--error-red)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                ✗ Reject
                                            </button>
                                            <button onClick={() => handleBookingStatus(b.id, 'pending')}
                                                style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid #fbbf24', color: '#fbbf24', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                ↩ Revert
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                        {allBookings.length === 0 && <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '40px' }}>No bookings found.</p>}
                    </div>
                    {/* Pagination */}
                    {bookingTotal > 15 && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
                            <button disabled={bookingPage === 1} onClick={() => setBookingPage(p => p - 1)}
                                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-secondary)', cursor: bookingPage === 1 ? 'not-allowed' : 'pointer' }}>
                                ← Prev
                            </button>
                            <span style={{ padding: '8px 16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                                Page {bookingPage} of {Math.ceil(bookingTotal / 15)}
                            </span>
                            <button disabled={bookingPage >= Math.ceil(bookingTotal / 15)} onClick={() => setBookingPage(p => p + 1)}
                                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-secondary)', cursor: bookingPage >= Math.ceil(bookingTotal / 15) ? 'not-allowed' : 'pointer' }}>
                                Next →
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// ─── User Panel ───────────────────────────────────────────────────────────────
const UserPanel = ({ rooms, onRefresh, toast }) => {
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [myBookings, setMyBookings] = useState([]);
    const [activeTab, setActiveTab] = useState('rooms');
    const [filterStart, setFilterStart] = useState('');
    const [filterEnd, setFilterEnd] = useState('');
    const [bookedRoomIds, setBookedRoomIds] = useState(new Set());
    const [search, setSearch] = useState('');
    const [minCapacity, setMinCapacity] = useState('');

    const fetchMyBookings = useCallback(async () => {
        try {
            const r = await api.get('/bookings/my-bookings');
            setMyBookings(r.data.bookings || []);
        } catch {}
    }, []);

    useEffect(() => { fetchMyBookings(); }, [fetchMyBookings]);

    useEffect(() => {
        if (!filterStart || !filterEnd) { setBookedRoomIds(new Set()); return; }
        const check = async () => {
            try {
                const r = await api.get(`/bookings/availability?start_time=${encodeURIComponent(new Date(filterStart).toISOString())}&end_time=${encodeURIComponent(new Date(filterEnd).toISOString())}`);
                setBookedRoomIds(new Set(r.data.booked_room_ids));
            } catch {}
        };
        check();
    }, [filterStart, filterEnd]);

    const handleCancel = async (id) => {
        if (!window.confirm('Cancel this booking?')) return;
        try {
            await api.patch(`/bookings/${id}/cancel`);
            toast('Booking cancelled', 'success');
            fetchMyBookings();
            onRefresh();
        } catch (err) { toast(err.response?.data?.message || 'Cancel failed', 'error'); }
    };

    const filteredRooms = rooms.filter(r => {
        if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false;
        if (minCapacity && r.capacity < parseInt(minCapacity)) return false;
        return true;
    });

    return (
        <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
                <button style={tabStyle(activeTab === 'rooms')} onClick={() => setActiveTab('rooms')}>Book a Room</button>
                <button style={tabStyle(activeTab === 'mybookings')} onClick={() => { setActiveTab('mybookings'); fetchMyBookings(); }}>
                    My Bookings {myBookings.length > 0 && <span style={{ background: 'rgba(45,212,191,0.3)', borderRadius: '10px', padding: '0 6px', marginLeft: '4px', fontSize: '11px' }}>{myBookings.length}</span>}
                </button>
            </div>

            {activeTab === 'rooms' && (
                <div className="fade-in">
                    {/* Search & Filter bar */}
                    <div className="glass-card" style={{ padding: '16px 20px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div style={{ flex: 2, minWidth: '160px' }}>
                            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Search Rooms</label>
                            <div style={{ position: 'relative' }}>
                                <Search size={15} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-secondary)' }} />
                                <input className="input-field" style={{ marginBottom: 0, paddingLeft: '32px' }}
                                    placeholder="Room name..." value={search} onChange={e => setSearch(e.target.value)} />
                            </div>
                        </div>
                        <div style={{ flex: 1, minWidth: '120px' }}>
                            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Min Seats</label>
                            <input className="input-field" style={{ marginBottom: 0 }} type="number" min="1"
                                placeholder="e.g. 5" value={minCapacity} onChange={e => setMinCapacity(e.target.value)} />
                        </div>
                        <div style={{ flex: 2, minWidth: '160px' }}>
                            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Check From</label>
                            <input type="datetime-local" className="input-field" style={{ marginBottom: 0 }}
                                value={filterStart} onChange={e => setFilterStart(e.target.value)} />
                        </div>
                        <div style={{ flex: 2, minWidth: '160px' }}>
                            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Check To</label>
                            <input type="datetime-local" className="input-field" style={{ marginBottom: 0 }}
                                value={filterEnd} onChange={e => setFilterEnd(e.target.value)} />
                        </div>
                        {(filterStart || filterEnd || search || minCapacity) && (
                            <button onClick={() => { setFilterStart(''); setFilterEnd(''); setSearch(''); setMinCapacity(''); }}
                                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-secondary)', padding: '10px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap' }}>
                                Clear All
                            </button>
                        )}
                    </div>

                    {filterStart && filterEnd && (
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                            Showing availability: {new Date(filterStart).toLocaleString()} → {new Date(filterEnd).toLocaleString()}
                        </p>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '20px' }}>
                        {filteredRooms.map(room => {
                            const isBooked = bookedRoomIds.has(room.id);
                            const amenityList = room.amenities ? room.amenities.split(',').map(a => a.trim()).filter(Boolean) : [];
                            return (
                                <div key={room.id} className="glass-card" style={{ padding: '22px', opacity: isBooked ? 0.6 : 1, transition: 'var(--transition-smooth)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <h3 style={{ fontSize: '17px', fontWeight: '700' }}>{room.name}</h3>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--accent-teal)', fontSize: '13px', fontWeight: '600' }}>
                                            <Star size={14} fill="var(--accent-teal)"/> P{room.priority_level}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '14px', color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '12px' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={13}/> {room.capacity} seats</span>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={13}/> Instant Book</span>
                                    </div>
                                    {amenityList.length > 0 && (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '14px' }}>
                                            {amenityList.map(a => <AmenityTag key={a} label={a} />)}
                                        </div>
                                    )}
                                    {isBooked ? (
                                        <div style={{ background: 'rgba(244,63,94,0.12)', border: '1px solid var(--error-red)', borderRadius: '8px', padding: '9px', textAlign: 'center', color: 'var(--error-red)', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                                            <XCircle size={15}/> Booked for this slot
                                        </div>
                                    ) : (
                                        <button onClick={() => { setSelectedRoom(room); setIsModalOpen(true); }} className="btn-primary" style={{ width: '100%' }}>
                                            Book Now
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                        {filteredRooms.length === 0 && (
                            <p style={{ color: 'var(--text-secondary)', gridColumn: '1/-1', textAlign: 'center', padding: '40px' }}>
                                No rooms match your search.
                            </p>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'mybookings' && (
                <div className="fade-in">
                    <h2 style={{ fontSize: '18px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                        <Calendar size={18} color="var(--accent-teal)"/> My Bookings
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {myBookings.map(b => {
                            const isPast = new Date(b.end_time) < new Date();
                            return (
                                <div key={b.id} className="glass-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                                    <div>
                                        <div style={{ fontWeight: '600', fontSize: '15px' }}>{b.room_name}
                                            {b.title && <span style={{ fontWeight: '400', color: 'var(--text-secondary)', fontSize: '13px' }}> — {b.title}</span>}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Users size={12}/> {b.room_capacity} seats
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Clock size={12}/>
                                            {new Date(b.start_time).toLocaleString()} → {new Date(b.end_time).toLocaleString()}
                                        </div>
                                        {/* Status hint message */}
                                        {b.status === 'pending' && (
                                            <div style={{ marginTop: '6px', fontSize: '12px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Clock size={12}/> Waiting for admin approval
                                            </div>
                                        )}
                                        {b.status === 'rejected' && (
                                            <div style={{ marginTop: '6px', fontSize: '12px', color: '#f43f5e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <XCircle size={12}/> Your request was rejected by admin
                                            </div>
                                        )}
                                        {b.status === 'approved' && !isPast && (
                                            <div style={{ marginTop: '6px', fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <CheckCircle size={12}/> Confirmed — enjoy your meeting!
                                            </div>
                                        )}
                                        {b.status === 'completed' && (
                                            <div style={{ marginTop: '6px', fontSize: '12px', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <CheckCircle size={12}/> Session completed
                                            </div>
                                        )}
                                        {isPast && b.status === 'approved' && (
                                            <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Clock size={12}/> Completed
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <StatusBadge status={b.status} />
                                        {b.status === 'approved' && !isPast && (
                                            <button onClick={() => handleCancel(b.id)}
                                                style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.4)', color: 'var(--error-red)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                Cancel
                                            </button>
                                        )}
                                        {b.status === 'pending' && (
                                            <button onClick={() => handleCancel(b.id)}
                                                style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.4)', color: 'var(--error-red)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>
                                                Withdraw
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {myBookings.length === 0 && (
                            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '40px' }}>No bookings yet.</p>
                        )}
                    </div>
                </div>
            )}

            {isModalOpen && (
                <BookingModal
                    room={selectedRoom}
                    initialStart={filterStart}
                    initialEnd={filterEnd}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={(msg) => {
                        setIsModalOpen(false);
                        toast(msg || 'Room booked successfully!', 'success');
                        fetchMyBookings();
                        onRefresh();
                    }}
                />
            )}
        </div>
    );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Dashboard = () => {
    const { user, logout } = useAuth();
    const [rooms, setRooms] = useState([]);
    const { toasts, addToast, removeToast } = useToast();

    const fetchRooms = useCallback(async () => {
        try {
            const r = await api.get('/rooms');
            setRooms(r.data);
        } catch {}
    }, []);

    useEffect(() => { fetchRooms(); }, [fetchRooms]);

    const isAdmin = user?.role === 'admin';

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '36px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '800', background: 'linear-gradient(to right, #2dd4bf, #cbd5e1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Room Booking System
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' }}>
                        Welcome, {user?.name}
                        <span style={{ marginLeft: '8px', background: isAdmin ? 'rgba(45,212,191,0.15)' : 'rgba(148,163,184,0.15)', color: isAdmin ? 'var(--accent-teal)' : 'var(--text-secondary)', padding: '2px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' }}>
                            {user?.role}
                        </span>
                    </p>
                </div>
                <button onClick={logout} className="btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(244,63,94,0.12)', color: 'var(--error-red)', boxShadow: 'none', border: '1px solid rgba(244,63,94,0.3)' }}>
                    <LogOut size={15}/> Logout
                </button>
            </header>

            {isAdmin
                ? <AdminPanel rooms={rooms} onRefresh={fetchRooms} toast={addToast} />
                : <UserPanel rooms={rooms} onRefresh={fetchRooms} toast={addToast} />
            }

            <Toast toasts={toasts} removeToast={removeToast} />
        </div>
    );
};

export default Dashboard;
