import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookedNo, setBookedNo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load doctors');
        if (active) {
          const list = data.doctors || [];
          setDoctors(list);
          if (list.length > 0) {
            const firstAvailable = list.find((d) => d.isAvailable) || list[0];
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not fetch doctors');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render rather than storing it in separate state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Booking failed');
      }

      setBookedNo(data.appointment?.appointmentNo || 'Booked');
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Book Appointment</h2>
        <p className="page-subtitle">
          Select an available doctor, date, time slot, and visit mode (20% off video consultations).
        </p>

        {loadingDoctors && <p>Loading doctors...</p>}
        {error && <div className="alert-error">{error}</div>}
        {bookedNo && (
          <div className="alert-success">
            Appointment confirmed! Appointment No: <strong>{bookedNo}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {ALLOWED_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="visitType">Visit Type</label>
            <select
              id="visitType"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
              required
            >
              <option value="in-person">in-person</option>
              <option value="video">video (20% off)</option>
            </select>
          </div>

          <div className="fee-box">
            Payable fee: ₹{payableFee !== null ? payableFee : '___'}
          </div>

          <button type="submit" className="btn-primary" disabled={submitting || !doctorId}>
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  );
}
