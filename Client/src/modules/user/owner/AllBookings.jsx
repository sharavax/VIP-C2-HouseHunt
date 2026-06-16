import { useCallback, useEffect, useState } from 'react';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';
import { useSocket } from '../../../context/SocketContext';

export default function OwnerAllBookings() {
  const { pushToast } = useToast();
  const [bookings, setBookings] = useState([]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/owner/bookings');
      setBookings(data.bookings || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load bookings'), 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      load();
    };
    socket.on('booking:created', handleRefresh);
    socket.on('booking:updated', handleRefresh);
    socket.on('dashboard:refresh', handleRefresh);
    return () => {
      socket.off('booking:created', handleRefresh);
      socket.off('booking:updated', handleRefresh);
      socket.off('dashboard:refresh', handleRefresh);
    };
  }, [socket, load]);

  const updateStatus = async (bookingId, status) => {
    try {
      await api.patch(`/owner/bookings/${bookingId}/status`, { status });
      pushToast(`Booking ${status}`, 'success');
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Unable to update booking'), 'error');
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header">
        <div>
          <span className="eyebrow">Requests</span>
          <h1>Owner bookings</h1>
        </div>
      </section>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Property</th><th>Renter</th><th>Move-in</th><th>Rent</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.property?.title}</td>
                <td>{booking.user?.name}<small>{booking.user?.email}</small></td>
                <td>{new Date(booking.moveInDate).toLocaleDateString()}</td>
                <td>Rs. {Number(booking.monthlyRent || 0).toLocaleString('en-IN')}</td>
                <td><span className={`badge ${booking.status}`}>{booking.status}</span></td>
                <td className="action-row">
                  <button className="button small primary" type="button" disabled={booking.status !== 'pending'} onClick={() => updateStatus(booking._id, 'approved')}>Approve</button>
                  <button className="button small danger" type="button" disabled={booking.status !== 'pending'} onClick={() => updateStatus(booking._id, 'rejected')}>Reject</button>
                </td>
              </tr>
            ))}
            {!bookings.length && <tr><td colSpan="6">No booking requests.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
