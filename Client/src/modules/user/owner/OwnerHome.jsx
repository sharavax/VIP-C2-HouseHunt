import { useEffect, useRef, useState, useCallback } from 'react';
import { Building2, CalendarClock, CheckCircle2, PlusCircle, TrendingUp, Sparkles, SlidersHorizontal, Wrench, Hammer, Phone, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';
import { useSocket } from '../../../context/SocketContext';

/* ── Rent estimation logic ────────────────────────────────── */
function calcEstimate(form) {
  let base = 10000;
  if      (form.city === 'Mumbai')    base += 15000;
  else if (form.city === 'Bengaluru') base += 8000;
  else if (form.city === 'Delhi')     base += 7000;
  else if (form.city === 'Chennai')   base += 5000;
  else if (form.city === 'Pune')      base += 4000;

  if      (form.type === 'villa')     base *= 2.2;
  else if (form.type === 'house')     base *= 1.5;
  else if (form.type === 'apartment') base *= 1.2;
  else if (form.type === 'pg')        base *= 0.6;

  base += (form.beds - 1) * 4500;
  if      (form.furnishing === 'furnished')      base += 5000;
  else if (form.furnishing === 'semi_furnished') base += 2000;

  const avg = Math.round(base / 500) * 500;
  return { average: avg, min: Math.round((avg * 0.88) / 500) * 500, max: Math.round((avg * 1.14) / 500) * 500 };
}

/* ── Slider-based AI Estimator ───────────────────────────── */
function AIEstimator() {
  const { pushToast } = useToast();
  const [form, setForm] = useState({ city: 'Bengaluru', type: 'apartment', beds: 2, furnishing: 'semi_furnished' });
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const run = (e) => {
    e.preventDefault();
    setRunning(true);
    setTimeout(() => {
      const estimate = calcEstimate(form);
      setResult(estimate);
      setRunning(false);
      pushToast('AI pricing recommendation ready!', 'success');
    }, 900);
  };

  const minRent = 5000;
  const maxRent = 120000;
  const fillPercent = result ? ((result.average - minRent) / (maxRent - minRent)) * 100 : 0;

  return (
    <form onSubmit={run} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--amber-soft), hsl(38, 92%, 88%))',
          display: 'grid', placeItems: 'center', border: '1px solid hsl(38, 60%, 80%)',
          boxShadow: '0 0 0 4px hsl(38, 80%, 95%)',
          flexShrink: 0,
        }}>
          <Sparkles size={16} color="var(--amber)" fill="var(--amber)" />
        </div>
        <div>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-heading)', letterSpacing: '-0.01em' }}>AI Rent Estimator</h3>
          <p style={{ margin: 0, fontSize: '12px' }}>Drag sliders to calibrate your market pricing.</p>
        </div>
      </div>

      {/* City */}
      <label style={{ fontSize: '13px' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <SlidersHorizontal size={13} color="var(--green)" /> City market
        </span>
        <select value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} style={{ minHeight: '38px' }}>
          {['Bengaluru', 'Mumbai', 'Delhi', 'Pune', 'Chennai', 'Hyderabad'].map(c => <option key={c}>{c}</option>)}
        </select>
      </label>

      {/* Type + Furnishing */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <label style={{ fontSize: '13px' }}>
          Property type
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} style={{ minHeight: '38px' }}>
            {[['apartment','Apartment'],['house','House'],['villa','Villa'],['pg','PG / Hostel'],['room','Room'],['studio','Studio']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label style={{ fontSize: '13px' }}>
          Furnishing
          <select value={form.furnishing} onChange={e => setForm({ ...form, furnishing: e.target.value })} style={{ minHeight: '38px' }}>
            <option value="unfurnished">Unfurnished</option>
            <option value="semi_furnished">Semi Furnished</option>
            <option value="furnished">Furnished</option>
          </select>
        </label>
      </div>

      {/* Beds slider */}
      <label style={{ fontSize: '13px' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Bedrooms</span>
          <span style={{ fontFamily: 'var(--font-heading)', color: 'var(--green)', fontWeight: 800 }}>
            {form.beds} BHK
          </span>
        </span>
        <div style={{ padding: '4px 0 2px' }}>
          <input
            type="range"
            min="1" max="5" step="1"
            value={form.beds}
            onChange={e => setForm({ ...form, beds: Number(e.target.value) })}
            style={{
              width: '100%', minHeight: 'auto', border: 'none', padding: 0,
              accentColor: 'var(--green)', cursor: 'pointer', height: '4px',
              boxShadow: 'none',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
            {['1','2','3','4','5'].map(n => <span key={n}>{n}</span>)}
          </div>
        </div>
      </label>

      <button
        type="submit"
        className="button primary full"
        style={{ minHeight: '40px', fontFamily: 'var(--font-heading)', letterSpacing: '-0.01em' }}
        disabled={running}
      >
        {running ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
            Analyzing market data...
          </span>
        ) : (
          <><Sparkles size={15} /> Estimate rent</>
        )}
      </button>

      {/* Result Spectrum */}
      {result && (
        <div style={{ display: 'grid', gap: '10px' }}>
          {/* Spectrum bar */}
          <div>
            <div style={{ position: 'relative', height: '8px', borderRadius: '99px', background: 'var(--surface-2)', overflow: 'hidden', border: '1px solid var(--line)' }}>
              <div style={{
                position: 'absolute', top: 0, left: 0,
                height: '100%',
                width: `${fillPercent}%`,
                background: 'linear-gradient(90deg, hsl(162, 60%, 55%), var(--green))',
                borderRadius: '99px',
                transition: 'width 0.8s var(--ease-out)',
                boxShadow: '0 0 8px var(--green-glow)',
              }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--muted)', marginTop: '5px' }}>
              <span>Rs. {(minRent/1000).toFixed(0)}k</span>
              <span>Rs. {(maxRent/1000).toFixed(0)}k+</span>
            </div>
          </div>

          {/* Recommendation card */}
          <div style={{
            background: 'linear-gradient(135deg, var(--green-soft), hsl(162, 60%, 97%))',
            border: '1px solid hsl(162, 50%, 84%)',
            padding: '16px',
            borderRadius: 'var(--r-md)',
            textAlign: 'center',
            boxShadow: '0 0 0 4px hsl(162, 50%, 95%)',
          }}>
            <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block' }}>
              Recommended monthly rent
            </span>
            <strong style={{
              display: 'block',
              fontSize: '28px',
              fontFamily: 'var(--font-heading)',
              color: 'var(--green)',
              fontWeight: 900,
              letterSpacing: '-0.02em',
              marginTop: '4px',
            }}>
              Rs. {result.average.toLocaleString('en-IN')}
            </strong>
            <span style={{ fontSize: '12px', color: 'var(--muted)', display: 'block', marginTop: '4px' }}>
              Market range: Rs. {result.min.toLocaleString('en-IN')} – Rs. {result.max.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </form>
  );
}

/* ── Interactive SVG Chart ───────────────────────────────── */
function RevenueChart({ chartPoints, maxRevenue }) {
  const [hovered, setHovered] = useState(null);
  const chartWidth  = 500;
  const chartHeight = 160;

  const points = chartPoints.map((p, i) => ({
    ...p,
    x: (i / (chartPoints.length - 1)) * chartWidth,
    y: chartHeight - (p.revenue / maxRevenue) * (chartHeight - 16),
  }));

  const polyline = points.map(p => `${p.x},${p.y}`).join(' ');
  const area     = `0,${chartHeight} ${polyline} ${chartWidth},${chartHeight}`;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TrendingUp size={17} color="var(--green)" />
          Monthly Revenue
        </h3>
        <span style={{ fontSize: '12px', color: 'var(--muted)', fontWeight: 600 }}>Last 6 months</span>
      </div>

      <div style={{ position: 'relative', userSelect: 'none' }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 24}`}
          style={{ width: '100%', overflow: 'visible' }}
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="hsl(162, 76%, 39%)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="hsl(162, 76%, 39%)" stopOpacity="0.01" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Dashed grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <line
              key={r}
              x1="0" y1={chartHeight * r}
              x2={chartWidth} y2={chartHeight * r}
              stroke="var(--line)" strokeWidth="1" strokeDasharray="5 5"
            />
          ))}

          {/* Area fill */}
          <polygon points={area} fill="url(#revGradient)" />

          {/* Trend line */}
          <polyline fill="none" stroke="var(--green)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={polyline} />

          {/* Glow line overlay */}
          <polyline fill="none" stroke="var(--green)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" points={polyline} opacity="0.15" filter="url(#glow)" />

          {/* Data points */}
          {points.map((p, i) => (
            <g key={i} onMouseEnter={() => setHovered(i)} style={{ cursor: 'crosshair' }}>
              {/* Invisible wide hit area */}
              <line x1={p.x} y1={0} x2={p.x} y2={chartHeight} stroke="transparent" strokeWidth="32" />

              {/* Vertical tracker on hover */}
              {hovered === i && (
                <line x1={p.x} y1={0} x2={p.x} y2={chartHeight} stroke="var(--green)" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
              )}

              {/* Point circle */}
              <circle
                cx={p.x} cy={p.y} r={hovered === i ? 7 : 5}
                fill="var(--surface)" stroke="var(--green)" strokeWidth={hovered === i ? 3 : 2}
                style={{ transition: 'r 0.15s ease, stroke-width 0.15s ease' }}
                filter={hovered === i ? 'url(#glow)' : undefined}
              />

              {/* Hover tooltip */}
              {hovered === i && (
                <g>
                  <rect
                    x={p.x - 44} y={p.y - 38}
                    width="88" height="28"
                    rx="6"
                    fill="hsl(215, 28%, 17%)"
                    opacity="0.92"
                  />
                  <text x={p.x} y={p.y - 18} textAnchor="middle" fontSize="11" fill="white" fontWeight="700" fontFamily="var(--font-heading)">
                    Rs.{(p.revenue / 1000).toFixed(0)}k
                  </text>
                </g>
              )}

              {/* Month labels */}
              <text x={p.x} y={chartHeight + 18} textAnchor="middle" fontSize="11" fill="var(--muted)" fontFamily="var(--font-body)">
                {p.month}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ── Main OwnerHome ──────────────────────────────────────── */
export default function OwnerHome() {
  const { pushToast } = useToast();
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('listings');
  const [bookings, setBookings] = useState([]);

  // Maintenance states
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicketForDispatch, setSelectedTicketForDispatch] = useState(null);
  const [dispatchForm, setDispatchForm] = useState({ technicianName: '', technicianPhone: '', scheduledDate: '' });
  const [dispatching, setDispatching] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        api.get('/owner/dashboard'),
        api.get('/owner/bookings').catch(() => ({ data: { bookings: [] } })),
      ]);
      setStats(statsRes.data.stats);
      setBookings(bookingsRes.data.bookings || []);
    } catch (err) {
      pushToast(getApiError(err, 'Unable to load owner stats'), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  const fetchTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const { data } = await api.get('/owner/maintenance');
      setTickets(data.tickets || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    fetchTickets();
  }, [loadStats, fetchTickets]);

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      loadStats();
      fetchTickets();
    };
    socket.on('maintenance:created', handleRefresh);
    socket.on('maintenance:updated', handleRefresh);
    socket.on('booking:created', handleRefresh);
    socket.on('booking:updated', handleRefresh);
    socket.on('dashboard:refresh', handleRefresh);
    return () => {
      socket.off('maintenance:created', handleRefresh);
      socket.off('maintenance:updated', handleRefresh);
      socket.off('booking:created', handleRefresh);
      socket.off('booking:updated', handleRefresh);
      socket.off('dashboard:refresh', handleRefresh);
    };
  }, [socket, loadStats, fetchTickets]);

  const updateBookingStatus = async (bookingId, status) => {
    try {
      await api.patch(`/owner/bookings/${bookingId}/status`, { status });
      pushToast(`Booking ${status}`, 'success');
      loadStats();
    } catch (err) {
      pushToast(getApiError(err, 'Unable to update booking'), 'error');
    }
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTicketForDispatch) return;
    setDispatching(true);
    try {
      await api.patch(`/owner/maintenance/${selectedTicketForDispatch._id}/dispatch`, dispatchForm);
      pushToast('Technician dispatched successfully!', 'success');
      setSelectedTicketForDispatch(null);
      setDispatchForm({ technicianName: '', technicianPhone: '', scheduledDate: '' });
      fetchTickets();
    } catch (err) {
      pushToast(getApiError(err, 'Dispatch failed'), 'error');
    } finally {
      setDispatching(false);
    }
  };

  const tiles = [
    { label: 'Total Properties', value: stats?.totalProperties ?? '—', icon: Building2,    color: 'var(--green)' },
    { label: 'Active Listings',  value: stats?.activeProperties ?? '—', icon: CheckCircle2, color: 'var(--green)' },
    { label: 'Pending Bookings', value: stats?.pendingBookings  ?? '—', icon: CalendarClock, color: 'var(--amber)' },
  ];

  const chartPoints = [
    { month: 'Jan', revenue: 25000 },
    { month: 'Feb', revenue: 29000 },
    { month: 'Mar', revenue: 38000 },
    { month: 'Apr', revenue: 44000 },
    { month: 'May', revenue: 52000 },
    { month: 'Jun', revenue: 64000 },
  ];

  return (
    <div className="page-stack">
      {/* Header */}
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">Owner Dashboard</span>
          <h1>Manage your listings</h1>
        </div>
        <Link to="/owner/add-property" className="button primary">
          <PlusCircle size={17} /> Add property
        </Link>
      </section>

      {/* Tabs Header */}
      <div className="tabs-header" style={{ display: 'flex', gap: '20px', borderBottom: '1px solid var(--line)', marginBottom: '24px', paddingBottom: '8px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold',
            color: activeTab === 'listings' ? 'var(--green)' : 'var(--muted)',
            borderBottom: activeTab === 'listings' ? '2.5px solid var(--green)' : 'none',
            paddingBottom: '8px', marginBottom: '-10px', outline: 'none'
          }}
        >
          Overview & Analytics
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('maintenance')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold',
            color: activeTab === 'maintenance' ? 'var(--green)' : 'var(--muted)',
            borderBottom: activeTab === 'maintenance' ? '2.5px solid var(--green)' : 'none',
            paddingBottom: '8px', marginBottom: '-10px', outline: 'none', display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          <Wrench size={15} /> Maintenance Desk
        </button>
      </div>

      {/* ── SubTab 1: Listings & Analytics ───────────────────── */}
      {activeTab === 'listings' && (
        <>
          {/* Stat Tiles */}
          <div className="stats-grid">
            {tiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <div className="stat-tile" key={tile.label}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 'var(--r-sm)',
                    background: tile.color === 'var(--amber)' ? 'var(--amber-soft)' : 'var(--green-soft)',
                    display: 'grid', placeItems: 'center',
                  }}>
                    <Icon size={18} color={tile.color} />
                  </div>
                  <span style={{ color: tile.color }}>{loading ? '—' : tile.value}</span>
                  <small>{tile.label}</small>
                </div>
              );
            })}
          </div>

          {/* Chart + Estimator */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.75fr', gap: '24px', alignItems: 'start' }}>
            <RevenueChart chartPoints={chartPoints} maxRevenue={80000} />
            <AIEstimator />
          </div>

          {/* Quick Actions */}
          <section className="quick-actions">
            <Link to="/owner/properties">🏘 Review your properties</Link>
            <Link to="/owner/bookings">📋 Respond to booking requests</Link>
          </section>

          <section className="section-header" style={{ marginTop: '24px' }}>
            <div>
              <span className="eyebrow">Requests</span>
              <h2>Recent booking requests</h2>
            </div>
          </section>

          <div className="table-wrap" style={{ marginTop: '12px' }}>
            <table>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Renter</th>
                  <th>Move-in</th>
                  <th>Rent</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <div>
                        <strong>{booking.property?.title || 'Property'}</strong>
                        {booking.signatureName && (
                          <small style={{ display: 'block', color: 'var(--green)', fontWeight: 'bold' }}>
                            ✍️ Signed: {booking.signatureName}
                          </small>
                        )}
                        {booking.documentName && (
                          <small style={{ display: 'block', color: 'var(--muted)' }}>
                            📄 Doc: {booking.documentName}
                          </small>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{booking.user?.name}</strong>
                        <small style={{ display: 'block', color: 'var(--muted)' }}>{booking.user?.email}</small>
                      </div>
                    </td>
                    <td>{new Date(booking.moveInDate).toLocaleDateString()}</td>
                    <td>Rs. {Number(booking.monthlyRent || 0).toLocaleString('en-IN')}</td>
                    <td><span className={`badge ${booking.status}`}>{booking.status}</span></td>
                    <td className="action-row">
                      {booking.status === 'pending' ? (
                        <>
                          <button
                            className="button small primary"
                            type="button"
                            onClick={() => updateBookingStatus(booking._id, 'approved')}
                          >
                            Approve
                          </button>
                          <button
                            className="button small danger"
                            type="button"
                            onClick={() => updateBookingStatus(booking._id, 'rejected')}
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!bookings.length && (
                  <tr>
                    <td colSpan="6">No booking requests found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── SubTab 2: Maintenance Desk ───────────────────────── */}
      {activeTab === 'maintenance' && (
        <div>
          <h2>Renter Maintenance Tickets</h2>
          <p className="muted" style={{ margin: '4px 0 16px', fontSize: '13px' }}>Dispatch qualified service technicians to resolve housing service requests.</p>
          
          {loadingTickets ? (
            <div className="empty-state">Loading tickets...</div>
          ) : tickets.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Property</th><th>Renter</th><th>Issue</th><th>Category</th><th>Status</th><th>Technician Schedule</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t._id}>
                      <td><strong>{t.property?.title}</strong></td>
                      <td>
                        <div>
                          <strong>{t.user?.name}</strong>
                          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>{t.user?.phone}</p>
                        </div>
                      </td>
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
                            <div><strong style={{ color: 'var(--green-2)' }}>{t.technicianName}</strong></div>
                            <small className="muted">{t.technicianPhone}</small>
                            {t.scheduledDate && <div style={{ fontSize: '11px', marginTop: '2px', color: 'var(--muted)' }}>🗓 {new Date(t.scheduledDate).toLocaleDateString()}</div>}
                          </div>
                        ) : (
                          <span className="muted">Not assigned</span>
                        )}
                      </td>
                      <td>
                        {t.status === 'raised' ? (
                          <button
                            type="button"
                            className="button small primary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            onClick={() => setSelectedTicketForDispatch(t)}
                          >
                            <Hammer size={12} /> Dispatch
                          </button>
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
              <h3>No maintenance requests found.</h3>
              <p className="muted">Renter support requests will appear here once submitted.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Dispatch Technician Modal ────────────────────────── */}
      {selectedTicketForDispatch && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'grid', placeItems: 'center', zIndex: 100,
          backdropFilter: 'blur(4px)'
        }}>
          <form onSubmit={handleDispatchSubmit} className="panel" style={{ width: '400px', display: 'grid', gap: '14px', background: '#fff', border: '1px solid var(--line)', borderRadius: '8px' }}>
            <h3 style={{ margin: 0, fontSize: '18px' }}>Dispatch Service Technician</h3>
            <div style={{ background: 'var(--surface-2)', padding: '10px', borderRadius: '8px', fontSize: '13px' }}>
              <p style={{ margin: '0 0 4px' }}>Property: <strong>{selectedTicketForDispatch.property?.title}</strong></p>
              <p style={{ margin: 0 }}>Issue: <strong>{selectedTicketForDispatch.title}</strong></p>
            </div>

            <label>
              Technician Name
              <input
                value={dispatchForm.technicianName}
                onChange={e => setDispatchForm({ ...dispatchForm, technicianName: e.target.value })}
                placeholder="Ramesh (Plumber)"
                required
              />
            </label>

            <label>
              Technician Phone
              <input
                value={dispatchForm.technicianPhone}
                onChange={e => setDispatchForm({ ...dispatchForm, technicianPhone: e.target.value })}
                placeholder="+91 98765 43210"
                required
              />
            </label>

            <label>
              Scheduled Date
              <input
                type="date"
                value={dispatchForm.scheduledDate}
                onChange={e => setDispatchForm({ ...dispatchForm, scheduledDate: e.target.value })}
                required
              />
            </label>

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button type="button" className="button ghost full" onClick={() => setSelectedTicketForDispatch(null)} disabled={dispatching}>Cancel</button>
              <button type="submit" className="button primary full" disabled={dispatching} style={{ background: 'var(--green)' }}>
                {dispatching ? 'Scheduling...' : 'Dispatch Now'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
