import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Heart, Home, Search, CreditCard, Sparkles, AlertCircle, Wrench, Settings, Hammer, Calendar, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';
import AllPropertiesCards from '../AllPropertiesCards';
import { useSocket } from '../../../context/SocketContext';

export default function RenterHome() {
  const { pushToast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState('overview');

  // Overview states
  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookingForPayment, setSelectedBookingForPayment] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ cardNo: '', expiry: '', cvc: '', name: '' });

  // Preferences states
  const [preferences, setPreferences] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('househunt.preferences')) || { city: '', minRent: '', maxRent: '', furnishingStatus: '' };
    } catch {
      return { city: '', minRent: '', maxRent: '', furnishingStatus: '' };
    }
  });
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // Maintenance states
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [newTicket, setNewTicket] = useState({ bookingId: '', category: 'plumbing', title: '', description: '' });
  const [submittingTicket, setSubmittingTicket] = useState(false);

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

  const fetchRecommendations = useCallback(async () => {
    if (!preferences.city && !preferences.maxRent) {
      setRecommendations([]);
      return;
    }
    setLoadingRecommendations(true);
    try {
      const { data } = await api.get('/users/properties', {
        params: {
          city: preferences.city || undefined,
          minRent: preferences.minRent || undefined,
          maxRent: preferences.maxRent || undefined,
          furnishingStatus: preferences.furnishingStatus || undefined,
        }
      });
      setRecommendations(data.properties || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRecommendations(false);
    }
  }, [preferences]);

  const fetchTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const { data } = await api.get('/users/maintenance/my');
      setTickets(data.tickets || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    load();
    fetchTickets();
  }, [load, fetchTickets]);

  useEffect(() => {
    localStorage.setItem('househunt.preferences', JSON.stringify(preferences));
    fetchRecommendations();
  }, [preferences, fetchRecommendations]);

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      load();
      fetchTickets();
    };
    socket.on('booking:updated', handleRefresh);
    socket.on('favorite:updated', handleRefresh);
    socket.on('maintenance:updated', handleRefresh);
    socket.on('dashboard:refresh', handleRefresh);
    return () => {
      socket.off('booking:updated', handleRefresh);
      socket.off('favorite:updated', handleRefresh);
      socket.off('maintenance:updated', handleRefresh);
      socket.off('dashboard:refresh', handleRefresh);
    };
  }, [socket, load, fetchTickets]);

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

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    if (!newTicket.bookingId) {
      pushToast('Please select a stay', 'error');
      return;
    }
    setSubmittingTicket(true);
    try {
      await api.post('/users/maintenance', newTicket);
      pushToast('Maintenance request raised successfully!', 'success');
      setShowNewTicketModal(false);
      setNewTicket({ bookingId: '', category: 'plumbing', title: '', description: '' });
      fetchTickets();
    } catch (err) {
      pushToast(getApiError(err, 'Failed to file ticket'), 'error');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const activeStays = bookings.filter(b => b.status === 'completed' || b.paymentStatus === 'paid');
  const maintenanceStays = bookings.filter(b => b.status !== 'cancelled');

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">Renter dashboard</span>
          <h1>Your rental command center</h1>
        </div>
        <Link to="/properties" className="button primary"><Search size={17} /> Browse homes</Link>
      </section>

      {/* Tabs Header */}
      <div className="tabs-header" style={{ display: 'flex', gap: '20px', borderBottom: '1px solid var(--line)', marginBottom: '24px', paddingBottom: '8px' }}>
        <button
          type="button"
          onClick={() => setActiveSubTab('overview')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold',
            color: activeSubTab === 'overview' ? 'var(--green)' : 'var(--muted)',
            borderBottom: activeSubTab === 'overview' ? '2.5px solid var(--green)' : 'none',
            paddingBottom: '8px', marginBottom: '-10px', outline: 'none'
          }}
        >
          Overview & Bookings
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('preferences')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold',
            color: activeSubTab === 'preferences' ? 'var(--green)' : 'var(--muted)',
            borderBottom: activeSubTab === 'preferences' ? '2.5px solid var(--green)' : 'none',
            paddingBottom: '8px', marginBottom: '-10px', outline: 'none', display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          <Settings size={15} /> Preferences & Picks
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('maintenance')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold',
            color: activeSubTab === 'maintenance' ? 'var(--green)' : 'var(--muted)',
            borderBottom: activeSubTab === 'maintenance' ? '2.5px solid var(--green)' : 'none',
            paddingBottom: '8px', marginBottom: '-10px', outline: 'none', display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          <Wrench size={15} /> Maintenance Helpdesk
        </button>
      </div>

      {/* ── SubTab 1: Overview ──────────────────────────────── */}
      {activeSubTab === 'overview' && (
        <>
          <div className="stats-grid">
            <div className="stat-tile"><CalendarCheck size={22} /><span>{bookings.length}</span><small>Booking requests</small></div>
            <div className="stat-tile"><Heart size={22} /><span>{favorites.length}</span><small>Saved homes</small></div>
            <div className="stat-tile"><Home size={22} /><span>{activeStays.length}</span><small>Approved stays</small></div>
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

          <section className="section-header" style={{ marginTop: '24px' }}>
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
                    <td>
                      <div>
                        <strong>{booking.property?.title || 'Property'}</strong>
                        {booking.signatureName && <small style={{ display: 'block', color: 'var(--green)' }}>✍️ Signed by {booking.signatureName}</small>}
                      </div>
                    </td>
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
                          style={{ background: 'var(--amber)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => setSelectedBookingForPayment(booking)}
                        >
                          <CreditCard size={13} /> Pay Deposit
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
        </>
      )}

      {/* ── SubTab 2: Preferences & Picks ─────────────────────── */}
      {activeSubTab === 'preferences' && (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          {/* Left Form */}
          <form className="panel" style={{ display: 'grid', gap: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={18} color="var(--green)" /> Preferences
            </h3>
            <label style={{ fontSize: '13px' }}>
              City Location
              <input
                value={preferences.city}
                onChange={e => setPreferences({ ...preferences, city: e.target.value })}
                placeholder="Electronic City, Bengaluru"
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label style={{ fontSize: '13px' }}>
                Min Rent
                <input
                  type="number"
                  value={preferences.minRent}
                  onChange={e => setPreferences({ ...preferences, minRent: e.target.value })}
                  placeholder="10000"
                />
              </label>
              <label style={{ fontSize: '13px' }}>
                Max Rent
                <input
                  type="number"
                  value={preferences.maxRent}
                  onChange={e => setPreferences({ ...preferences, maxRent: e.target.value })}
                  placeholder="18000"
                />
              </label>
            </div>
            <label style={{ fontSize: '13px' }}>
              Furnishing
              <select
                value={preferences.furnishingStatus}
                onChange={e => setPreferences({ ...preferences, furnishingStatus: e.target.value })}
              >
                <option value="">Any</option>
                <option value="unfurnished">Unfurnished</option>
                <option value="semi_furnished">Semi Furnished</option>
                <option value="furnished">Furnished</option>
              </select>
            </label>
            <p className="muted" style={{ fontSize: '12px', margin: 0 }}>
              Adjust preferences to dynamically match active property listings in real-time.
            </p>
          </form>

          {/* Right Results */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0 }}>Smart Picks Matching Your Preferences</h3>
              {loadingRecommendations && <small className="muted">Matching...</small>}
            </div>

            {recommendations.length ? (
              <div className="property-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {recommendations.map(prop => (
                  <AllPropertiesCards property={prop} key={prop._id} compact />
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '48px 16px' }}>
                <Sparkles size={32} style={{ color: 'var(--amber)', margin: '0 auto 12px', display: 'block' }} />
                No matching recommendations found. Update your preferences to see listings.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── SubTab 3: Maintenance Helpdesk ────────────────────── */}
      {activeSubTab === 'maintenance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: 0 }}>Post-Move Support Desk</h2>
              <p className="muted" style={{ fontSize: '13px', margin: '4px 0 0' }}>Report household plumbing, electrical, or utility issues directly to your landlord.</p>
            </div>
            <button
              type="button"
              className="button primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={() => setShowNewTicketModal(true)}
            >
              <PlusCircle size={15} /> Raise Issue
            </button>
          </div>

          {loadingTickets ? (
            <div className="empty-state">Loading tickets...</div>
          ) : tickets.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Property</th><th>Issue</th><th>Category</th><th>Status</th><th>Technician Schedule</th></tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t._id}>
                      <td><strong>{t.property?.title}</strong></td>
                      <td>
                        <div>
                          <strong>{t.title}</strong>
                          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--muted)' }}>{t.description}</p>
                        </div>
                      </td>
                      <td><span className="badge neutral" style={{ textTransform: 'capitalize' }}>{t.category}</span></td>
                      <td><span className={`badge ${t.status === 'resolved' ? 'success' : t.status === 'assigned' ? 'warning' : 'pending'}`}>{t.status}</span></td>
                      <td>
                        {t.status === 'assigned' ? (
                          <div style={{ fontSize: '12.5px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--green-2)' }}>
                              <Hammer size={12} /> <strong>{t.technicianName}</strong>
                            </div>
                            <small className="muted">{t.technicianPhone}</small>
                            {t.scheduledDate && (
                              <div style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px', color: 'var(--muted)' }}>
                                <Calendar size={11} /> {new Date(t.scheduledDate).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '60px 16px' }}>
              <Wrench size={40} style={{ opacity: 0.3, margin: '0 auto 12px', display: 'block' }} />
              <h3>No maintenance requests filed.</h3>
              {maintenanceStays.length === 0 && <p className="muted">You must have an active booking to raise maintenance support requests.</p>}
            </div>
          )}
        </div>
      )}

      {/* ── Payment Modal ────────────────────────────────────── */}
      {selectedBookingForPayment && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'grid', placeItems: 'center', zIndex: 100,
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

      {/* ── Raise Maintenance Ticket Modal ────────────────────── */}
      {showNewTicketModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'grid', placeItems: 'center', zIndex: 100,
          backdropFilter: 'blur(4px)'
        }}>
          <form onSubmit={handleTicketSubmit} className="panel" style={{ width: '420px', display: 'grid', gap: '14px', background: '#fff', border: '1px solid var(--line)', borderRadius: '8px' }}>
            <h3 style={{ margin: 0, fontSize: '18px' }}>File Maintenance Request</h3>
            
            <label>
              Select Stay
              {maintenanceStays.length > 0 ? (
                <select
                  value={newTicket.bookingId}
                  onChange={e => setNewTicket({ ...newTicket, bookingId: e.target.value })}
                  required
                >
                  <option value="">-- Choose property --</option>
                  {maintenanceStays.map(s => (
                    <option key={s._id} value={s._id}>{s.property?.title}</option>
                  ))}
                </select>
              ) : (
                <div style={{ padding: '8px', border: '1px solid var(--amber)', borderRadius: '4px', background: 'var(--amber-soft)', color: 'var(--amber)', fontSize: '12.5px', marginTop: '4px' }}>
                  ⚠️ You must have at least one booking request to raise a maintenance ticket.
                </div>
              )}
            </label>

            <label>
              Category
              <select
                value={newTicket.category}
                onChange={e => setNewTicket({ ...newTicket, category: e.target.value })}
                required
              >
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical / Wiring</option>
                <option value="cleaning">Cleaning / Pest Control</option>
                <option value="appliance">Appliance Maintenance</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label>
              Issue Title
              <input
                value={newTicket.title}
                onChange={e => setNewTicket({ ...newTicket, title: e.target.value })}
                placeholder="Leaking sink pipe"
                required
              />
            </label>

            <label>
              Describe the Problem
              <textarea
                value={newTicket.description}
                onChange={e => setNewTicket({ ...newTicket, description: e.target.value })}
                placeholder="Water is dripping continuously from the pipe under the kitchen sink..."
                rows="4"
                required
              />
            </label>

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button type="button" className="button ghost full" onClick={() => setShowNewTicketModal(false)} disabled={submittingTicket}>Cancel</button>
              <button type="submit" className="button primary full" disabled={submittingTicket} style={{ background: 'var(--green)' }}>
                {submittingTicket ? 'Submitting...' : 'File Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
