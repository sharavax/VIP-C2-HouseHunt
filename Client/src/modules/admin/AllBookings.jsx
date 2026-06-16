import { useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { useToast } from '../common/Toast';

export default function AllBookings() {
  const { pushToast } = useToast();
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    api
      .get('/admin/bookings')
      .then(({ data }) => setBookings(data.bookings || []))
      .catch((error) => pushToast(getApiError(error, 'Unable to load bookings'), 'error'));
  }, [pushToast]);

  return (
    <div className="page-stack">
      <section className="section-header"><div><span className="eyebrow">Bookings</span><h1>All bookings</h1></div></section>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Property</th><th>Renter</th><th>Owner</th><th>Move-in</th><th>Rent</th><th>Status</th></tr></thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.property?.title}</td>
                <td>{booking.user?.name}</td>
                <td>{booking.owner?.name}</td>
                <td>{new Date(booking.moveInDate).toLocaleDateString()}</td>
                <td>Rs. {Number(booking.monthlyRent || 0).toLocaleString('en-IN')}</td>
                <td><span className={`badge ${booking.status}`}>{booking.status}</span></td>
              </tr>
            ))}
            {!bookings.length && <tr><td colSpan="6">No bookings found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
