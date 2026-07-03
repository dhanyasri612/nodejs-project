import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

const NotFound = () => {
    const navigate = useNavigate();
    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', padding: '20px' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '400px', padding: '48px', textAlign: 'center' }}>
                <AlertTriangle size={56} color="#fbbf24" style={{ marginBottom: '16px' }} />
                <h2 style={{ fontSize: '64px', fontWeight: '900', color: 'var(--accent-teal)', lineHeight: 1 }}>404</h2>
                <p style={{ fontSize: '18px', fontWeight: '600', margin: '12px 0 8px' }}>Page Not Found</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '32px' }}>
                    The page you're looking for doesn't exist.
                </p>
                <button className="btn-primary" onClick={() => navigate('/')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Home size={16} /> Back to Home
                </button>
            </div>
        </div>
    );
};

export default NotFound;
