import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    fetch(`${API_URL}/api/v1/doctors`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load doctors');
        setDoctors(data.doctors || []);
      })
      .catch((err) => setError(err.message || 'Failed to load doctors'));
  }, [role]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      setDoctors((prev) => prev.map((d) => (d._id === data.doctor._id ? data.doctor : d)));
      setMessage(`Updated availability for ${data.doctor.name}`);
    } catch (err) {
      setError(err.message || 'Update failed');
    }
  };

  return (
    <div className="container">
      <h2>Doctor Panel</h2>

      <div className="card">
        <h3>Patient Visit Status Updates</h3>
        <p>
          Placeholder for consultation queue status transitions:{' '}
          <strong>booked → checked-in → in-consultation → completed</strong>.
        </p>
        <p style={{ fontSize: '0.9rem', color: '#4b5563' }}>
          Use <code>PATCH /api/v1/appointments/:id/status</code> with a doctor JWT to advance patient
          appointments through the clinic workflow.
        </p>
      </div>

      <div className="card">
        <h3>Doctor Availability Management</h3>
        {error && <div className="alert-error">{error}</div>}
        {message && <div className="alert-success">{message}</div>}
        {doctors.map((doc) => (
          <div
            key={doc._id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderBottom: '1px solid #f3f4f6',
            }}
          >
            <div>
              <strong>{doc.name}</strong> ({doc.specialization}) —{' '}
              {doc.isAvailable ? 'Available' : 'Unavailable'}
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => handleToggleAvailability(doc._id)}
            >
              Toggle Availability
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
