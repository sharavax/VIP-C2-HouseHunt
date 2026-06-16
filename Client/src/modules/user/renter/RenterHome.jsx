import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Heart, Home, Search, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';
import AllPropertiesCards from '../AllPropertiesCards';
import { useSocket } from '../../../context/SocketContext';

export default function RenterHome() {
  const { pushToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookingForPayment, setSelectedBookingForPayment] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ cardNo: '', expiry: '', cvc: '', name: '' });

  const load = useCallback(async () => {
    try {
      const [bookingRes, favoriteRes] = await Promise.all([
        api.get('/users/bookings/my'),
        api.get('/users/favorites/my'),
      ]);
      setBookings(bookingRes.data.bookings || []);
      setFavorites(favoriteRes.data.favorites || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load renter dashboard'), 'error');
    } finally {
      setLoading(false);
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
    socket.on('booking:updated', handleRefresh);
    socket.on('favorite:updated', handleRefresh);
    socket.on('dashboard:refresh', handleRefresh);
    return () => {
      socket.off('booking:updated', handleRefresh);
      socket.off('favorite:updated', handleRefresh);
      socket.off('dashboard:refresh', handleRefresh);
    };
  }, [socket, load]);

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!selectedBookingForPayment) return;
    setPaying(true);
    try {
      await api.post(`/users/bookings/${selectedBookingForPayment._id}/pay`);
      pushToast('Payment successful! Your stay is now confirmed.', 'success');
      setSelectedBookingForPayment(null);
      setPaymentForm({ cardNo: '', expiry: '', cvc: '', name: '' });
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Payment failed'), 'error');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">Renter dashboard</span>
          <h1>Your rental command center</h1>
        </div>
        <Link to="/properties" className="button primary"><Search size={17} /> Browse homes</Link>
      </section>

      <div className="stats-grid">
        <div className="stat-tile"><CalendarCheck size={22} /><span>{bookings.length}</span><small>Booking requests</small></div>
        <div className="stat-tile"><Heart size={22} /><span>{favorites.length}</span><small>Saved homes</small></div>
        <div className="stat-tile"><Home size={22} /><span>{bookings.filter((booking) => booking.status === 'completed' || booking.paymentStatus === 'paid').length}</span><small>Approved stays</small></div>
      </div>

      <section className="section-header">
        <div>
          <span className="eyebrow">Saved</span>
          <h2>Favorite properties</h2>
        </div>
        <Link to="/properties" className="button ghost">Explore more</Link>
      </section>

      {loading ? (
        <div className="skeleton-card" />
      ) : favorites.length ? (
        <div className="property-grid">
          {favorites.slice(0, 3).map((property) => <AllPropertiesCards property={property} key={property._id} compact />)}
        </div>
      ) : (
        <div className="empty-state">Saved properties will appear here.</div>
      )}

      <section className="section-header">
        <div>
          <span className="eyebrow">Requests</span>
          <h2>Recent bookings</h2>
        </div>
      </section>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Property</th><th>Move-in</th><th>Rent</th><th>Status</th><th>Payment</th><th>Action</th></tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.property?.title || 'Property'}</td>
                <td>{new Date(booking.moveInDate).toLocaleDateString()}</td>
                <td>Rs. {Number(booking.monthlyRent || 0).toLocaleString('en-IN')}</td>
                <td><span className={`badge ${booking.status}`}>{booking.status}</span></td>
                <td>
                  <span className={`badge ${booking.paymentStatus === 'paid' ? 'success' : 'pending'}`}>
                    {booking.paymentStatus || 'pending'}
                  </span>
                </td>
                <td>
                  {booking.status === 'approved' && booking.paymentStatus !== 'paid' ? (
                    <button
                      type="button"
                      className="button small primary"
                      style={{ background: 'var(--amber)' }}
                      onClick={() => setSelectedBookingForPayment(booking)}
                    >
                      <CreditCard size={14} /> Pay Deposit
                    </button>
                  ) : (
                    <span>-</span>
                  )}
                </td>
              </tr>
            ))}
            {!bookings.length && <tr><td colSpan="6">No booking requests yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {selectedBookingForPayment && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'grid',
          placeItems: 'center',
          zIndex: 100,
          backdropFilter: 'blur(4px)'
        }}>
          <form onSubmit={handlePaySubmit} className="panel" style={{ width: '400px', display: 'grid', gap: '16px', background: '#fff', border: '1px solid var(--line)', borderRadius: '8px' }}>
            <h2 style={{ margin: 0 }}>Payment Checkout</h2>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '13px' }}>Property: <strong>{selectedBookingForPayment.property?.title}</strong></p>
              <p style={{ margin: '0 0 4px', fontSize: '13px' }}>Rent: <strong>Rs. {selectedBookingForPayment.monthlyRent.toLocaleString('en-IN')}/mo</strong></p>
              <p style={{ margin: '0 0 12px', fontSize: '13px' }}>Deposit: <strong>Rs. {(selectedBookingForPayment.securityDeposit || 0).toLocaleString('en-IN')}</strong></p>
              <div style={{ background: 'var(--green-soft)', padding: '10px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span>Total Due:</span>
                <span>Rs. {(selectedBookingForPayment.monthlyRent + (selectedBookingForPayment.securityDeposit || 0)).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <label>
              Cardholder Name
              <input value={paymentForm.name} onChange={e => setPaymentForm({...paymentForm, name: e.target.value})} placeholder="John Doe" required />
            </label>
            <label>
              Card Number
              <input value={paymentForm.cardNo} onChange={e => setPaymentForm({...paymentForm, cardNo: e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim()})} maxLength="19" placeholder="1234 5678 1234 5678" required />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <label>
                Expiry Date
                <input value={paymentForm.expiry} onChange={e => setPaymentForm({...paymentForm, expiry: e.target.value})} placeholder="MM/YY" maxLength="5" required />
              </label>
              <label>
                CVV
                <input type="password" value={paymentForm.cvc} onChange={e => setPaymentForm({...paymentForm, cvc: e.target.value})} placeholder="123" maxLength="3" required />
              </label>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button type="button" className="button ghost full" onClick={() => setSelectedBookingForPayment(null)} disabled={paying}>Cancel</button>
              <button type="submit" className="button primary full" disabled={paying} style={{ background: 'var(--green)' }}>
                {paying ? 'Processing...' : 'Pay Now'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
