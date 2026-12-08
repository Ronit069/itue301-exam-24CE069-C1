const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '—';
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return String(dateInput);
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = dt.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="card">
      <div className="appt-header">
        <div>
          <strong>{appointmentNo}</strong>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span className="badge" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <div className="appt-details">
        <div>
          <strong>Doctor:</strong> {doctorName}
        </div>
        <div>
          <strong>Date:</strong> {formatDateDDMMYYYY(date)}
        </div>
        <div>
          <strong>Time Slot:</strong> {timeSlot}
        </div>
        <div>
          <strong>Visit Type:</strong> {visitType}
        </div>
        <div>
          <strong>Fee:</strong> ₹{fee}
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn-cancel"
          onClick={() => onCancel && onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
