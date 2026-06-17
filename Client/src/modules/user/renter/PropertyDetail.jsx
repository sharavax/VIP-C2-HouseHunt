import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Bath, BedDouble, CalendarPlus, Heart, MapPin, Send, Star, WalletCards, MessageSquare, Lock, Sparkles, Compass, Info, TrendingUp } from 'lucide-react';
import api, { getApiError, resolveAssetUrl } from '../../../services/api';
import { useToast } from '../../common/Toast';
import { useAuth } from '../../../context/AuthContext';

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [property, setProperty] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [booking, setBooking] = useState({ moveInDate: '', occupants: 1, message: '', documentName: '', signedAgreement: false, signatureName: '' });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [currentScene, setCurrentScene] = useState('living');
  const [activeTooltip, setActiveTooltip] = useState(null);

  // Insights states
  const [insights, setInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  useEffect(() => {
    if (activeTab === 'insights' && property?.address?.city && !insights) {
      setLoadingInsights(true);
      api.get(`/users/market-insights/${property.address.city}`)
        .then(res => {
          if (res.data?.success) {
            setInsights(res.data.insights);
          }
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingInsights(false));
    }
  }, [activeTab, property, insights]);

  const tourScenes = {
    living: {
      title: 'Living Room',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
      hotspots: [
        { id: 'l1', left: '35%', top: '55%', text: 'Plush Velvet Sectional Sofa - Seating for up to 8 guests.' },
        { id: 'l2', left: '75%', top: '40%', text: 'Walk through to Bedroom', isDoor: true, nextScene: 'bedroom' }
      ]
    },
    bedroom: {
      title: 'Master Bedroom',
      image: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80',
      hotspots: [
        { id: 'b1', left: '48%', top: '50%', text: 'King-sized posturepedic mattress.' },
        { id: 'b2', left: '15%', top: '60%', text: 'Custom ambient lights.' },
        { id: 'b3', left: '85%', top: '45%', text: 'Walk through to Kitchen', isDoor: true, nextScene: 'kitchen' }
      ]
    },
    kitchen: {
      title: 'Modern Kitchen',
      image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
      hotspots: [
        { id: 'k1', left: '30%', top: '48%', text: 'Premium granite counter space.' },
        { id: 'k2', left: '60%', top: '35%', text: 'Double door energy-star refrigerator.' },
        { id: 'k3', left: '80%', top: '50%', text: 'Back to Living Room', isDoor: true, nextScene: 'living' }
      ]
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [propertyRes, reviewRes] = await Promise.all([
        api.get(`/users/properties/${id}`),
        api.get(`/users/properties/${id}/reviews`).catch(() => ({ data: { reviews: [] } })),
      ]);
      setProperty(propertyRes.data.property);
      setReviews(reviewRes.data.reviews || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load property'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const createBooking = async (event) => {
    event.preventDefault();
    try {
      await api.post(`/users/properties/${id}/bookings`, booking);
      pushToast('Booking request sent', 'success');
      setBooking({ moveInDate: '', occupants: 1, message: '', documentName: '', signedAgreement: false, signatureName: '' });
    } catch (error) {
      pushToast(getApiError(error, 'Unable to send booking request'), 'error');
    }
  };

  const saveFavorite = async () => {
    try {
      await api.post(`/users/favorites/${id}`);
      pushToast('Saved to favorites', 'success');
    } catch (error) {
      pushToast(getApiError(error, 'Unable to save favorite'), 'error');
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    try {
      await api.post(`/users/properties/${id}/reviews`, review);
      pushToast('Review added', 'success');
      setReview({ rating: 5, comment: '' });
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Unable to add review'), 'error');
    }
  };

  useEffect(() => {
    if (!window.L || !property?.address?.location?.coordinates || activeTab !== 'details') return;
    const container = document.getElementById('map-viewer');
    if (!container || container._leaflet_id) return;

    const [lng, lat] = property.address.location.coordinates;
    const map = window.L.map('map-viewer').setView([lat, lng], 14);
    
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    window.L.marker([lat, lng]).addTo(map)
      .bindPopup(property.title || 'Property Location')
      .openPopup();

    return () => {
      map.remove();
    };
  }, [property, activeTab]);

  if (loading) return <div className="skeleton-page" />;
  if (!property) return <div className="empty-state">Property not found.</div>;

  const cover = property.images?.find((image) => image.isCover) || property.images?.[0];

  return (
    <div className="page-stack detail-page">
      <section className="detail-hero">
        <div className="detail-media">
          {cover?.url ? <img src={resolveAssetUrl(cover.url)} alt={property.title} /> : <div className="property-placeholder large">{property.propertyType}</div>}
        </div>
        <div className="detail-summary">
          <span className="eyebrow">{property.propertyType}</span>
          <h1>{property.title}</h1>
          <p className="muted"><MapPin size={15} /> {property.address?.line1}, {property.address?.city}, {property.address?.state}</p>
          <div className="detail-price"><WalletCards size={20} /> Rs. {Number(property.rent || 0).toLocaleString('en-IN')} / month</div>
          <div className="property-meta expanded">
            <span><BedDouble size={16} /> {property.bedrooms} bedrooms</span>
            <span><Bath size={16} /> {property.bathrooms} bathrooms</span>
            <span><Star size={16} /> {property.furnishingStatus?.replace('_', ' ')}</span>
            {property.ratingCount > 0 && (
              <span style={{ color: 'var(--amber)', fontWeight: 'bold' }}>
                <Star size={16} fill="var(--amber)" /> {property.ratingAverage} ({property.ratingCount} reviews)
              </span>
            )}
          </div>
           {user?.role === 'user' && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button type="button" className="button ghost" onClick={saveFavorite}>
                <Heart size={17} />
                Save
              </button>
              <button
                type="button"
                className="button primary"
                onClick={() => navigate(`/chat?userId=${property.owner?._id || property.owner}&propertyId=${property._id}`)}
              >
                <MessageSquare size={17} />
                Chat with Owner
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="split-grid">
        <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="tabs-header" style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--line)', marginBottom: '20px', paddingBottom: '8px' }}>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold',
                color: activeTab === 'details' ? 'var(--green)' : 'var(--muted)',
                borderBottom: activeTab === 'details' ? '2px solid var(--green)' : 'none',
                paddingBottom: '8px', marginBottom: '-10px', outline: 'none'
              }}
              onClick={() => setActiveTab('details')}
            >
              Details & Location
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'tour' ? 'active' : ''}`}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold',
                color: activeTab === 'tour' ? 'var(--green)' : 'var(--muted)',
                borderBottom: activeTab === 'tour' ? '2px solid var(--green)' : 'none',
                paddingBottom: '8px', marginBottom: '-10px', display: 'flex', alignItems: 'center', gap: '6px', outline: 'none'
              }}
              onClick={() => setActiveTab('tour')}
            >
              <Compass size={16} />
              Virtual 360° Tour
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'insights' ? 'active' : ''}`}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold',
                color: activeTab === 'insights' ? 'var(--green)' : 'var(--muted)',
                borderBottom: activeTab === 'insights' ? '2px solid var(--green)' : 'none',
                paddingBottom: '8px', marginBottom: '-10px', display: 'flex', alignItems: 'center', gap: '6px', outline: 'none'
              }}
              onClick={() => setActiveTab('insights')}
            >
              <TrendingUp size={16} />
              Market & Area Insights
            </button>
          </div>

          {activeTab === 'details' && (
            <>
              <h2>Property details</h2>
              <p>{property.description}</p>
              <div className="chip-list">
                {(property.amenities || []).map((amenity) => <span key={amenity}>{amenity}</span>)}
              </div>
              <div style={{ marginTop: '20px' }}>
                <h3 style={{ marginBottom: '10px' }}>Location Map</h3>
                <div id="map-viewer" style={{ height: '300px', borderRadius: '8px', border: '1px solid var(--line)', zIndex: 1 }}></div>
              </div>
            </>
          )}

          {activeTab === 'tour' && (
            <div className="tour-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontWeight: 'bold', fontSize: '15px' }}>📍 Area: {tourScenes[currentScene].title}</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {Object.entries(tourScenes).map(([key, value]) => (
                    <button
                      key={key}
                      type="button"
                      className={`button small ${currentScene === key ? 'primary' : 'ghost'}`}
                      style={{ minHeight: '30px', padding: '4px 10px' }}
                      onClick={() => {
                        setCurrentScene(key);
                        setActiveTooltip(null);
                      }}
                    >
                      {value.title}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="tour-container">
                <img src={tourScenes[currentScene].image} className="tour-image" alt={tourScenes[currentScene].title} />
                {tourScenes[currentScene].hotspots.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className="hotspot"
                    style={{ left: h.left, top: h.top, border: 'none', padding: 0 }}
                    onClick={() => {
                      if (h.isDoor) {
                        setCurrentScene(h.nextScene);
                        setActiveTooltip(null);
                      } else {
                        setActiveTooltip(h.id === activeTooltip ? null : h.id);
                      }
                    }}
                    title={h.text}
                  >
                    <span className="hotspot-tooltip" style={{ opacity: activeTooltip === h.id ? 1 : undefined, pointerEvents: activeTooltip === h.id ? 'auto' : undefined }}>
                      {h.text}
                    </span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '10px', fontSize: '12px', color: 'var(--muted)' }}>
                <Info size={14} style={{ color: 'var(--green)' }} />
                <span>Click pulsing hot-spots (or use buttons) to tour master areas.</span>
              </div>
            </div>
          )}

          {activeTab === 'insights' && (
            <div>
              {loadingInsights ? (
                <div className="skeleton-page" style={{ minHeight: '180px' }} />
              ) : insights ? (
                <div style={{ display: 'grid', gap: '20px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '17px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <TrendingUp size={18} color="var(--green)" /> Area Value appreciation
                    </h3>
                    <p className="muted" style={{ margin: '0 0 12px', fontSize: '12.5px' }}>Avg property price per sq.ft. in {property.address?.city} (Last 5 Years)</p>
                    
                    <div style={{ border: '1px solid var(--line)', padding: '16px', borderRadius: '8px', background: 'var(--surface-2)' }}>
                      <svg viewBox="0 0 420 140" style={{ width: '100%', overflow: 'visible' }}>
                        <polyline
                          fill="none" stroke="var(--green)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                          points={
                            (insights.pricePoints || [5000, 5500, 6000, 6500, 7000]).map((val, idx, arr) => {
                              const x = 20 + (idx / (arr.length - 1)) * 380;
                              const maxV = Math.max(...arr);
                              const minV = Math.min(...arr);
                              const y = 110 - ((val - minV) / (maxV - minV || 1)) * 80;
                              return `${x},${y}`;
                            }).join(' ')
                          }
                        />
                        {(insights.pricePoints || [5000, 5500, 6000, 6500, 7000]).map((val, idx, arr) => {
                          const x = 20 + (idx / (arr.length - 1)) * 380;
                          const maxV = Math.max(...arr);
                          const minV = Math.min(...arr);
                          const y = 110 - ((val - minV) / (maxV - minV || 1)) * 80;
                          const years = ['2022', '2023', '2024', '2025', '2026'];
                          return (
                            <g key={idx}>
                              <circle cx={x} cy={y} r="5" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.5" />
                              <text x={x} y={y - 10} textAnchor="middle" fontSize="10" fill="var(--text)" fontWeight="bold">₹{val}</text>
                              <text x={x} y={130} textAnchor="middle" fontSize="10.5" fill="var(--muted)">{years[idx]}</text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                    <div>
                      <h4 style={{ margin: '0 0 10px', fontSize: '15px' }}>📍 Local Neighbourhood Infrastructure</h4>
                      <div style={{ display: 'grid', gap: '10px' }}>
                        <div style={{ background: 'var(--surface-2)', padding: '12px', borderRadius: '8px', border: '1px solid var(--line)' }}>
                          <small style={{ textTransform: 'uppercase', color: 'var(--muted)', fontSize: '10px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Top Rated Schools</small>
                          {insights.schools?.map(s => <div key={s} style={{ fontSize: '13px', margin: '4px 0' }}>🎓 {s}</div>)}
                        </div>
                        <div style={{ background: 'var(--surface-2)', padding: '12px', borderRadius: '8px', border: '1px solid var(--line)' }}>
                          <small style={{ textTransform: 'uppercase', color: 'var(--muted)', fontSize: '10px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Transit & Highways</small>
                          {insights.transport?.map(t => <div key={t} style={{ fontSize: '13px', margin: '4px 0' }}>🚇 {t}</div>)}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 style={{ margin: '0 0 10px', fontSize: '15px' }}>📊 Growth & Investment Index</h4>
                      <div style={{ display: 'grid', gap: '10px' }}>
                        <div style={{ background: 'var(--green-soft)', padding: '14px', borderRadius: '8px', border: '1px solid hsl(162, 50%, 80%)' }}>
                          <small style={{ textTransform: 'uppercase', color: 'var(--green-2)', fontSize: '10.5px', fontWeight: 'bold', display: 'block' }}>Annual Growth (YoY)</small>
                          <strong style={{ fontSize: '20px', color: 'var(--green)', display: 'block', marginTop: '2px', fontFamily: 'var(--font-heading)' }}>{insights.appreciationRate}</strong>
                          <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--muted)', lineHeight: '1.4' }}>{insights.investmentPotential}</p>
                        </div>
                        <div style={{ background: 'var(--surface-2)', padding: '12px', borderRadius: '8px', border: '1px solid var(--line)', fontSize: '13px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}><span className="muted">Rent Rates:</span><strong style={{ color: 'var(--green)' }}>↗ {insights.rentTrend}</strong></div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2.5px 0' }}><span className="muted">Safety Rating:</span><strong>{insights.safetyRating}</strong></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="empty-state">Unable to load insights for this area.</div>
              )}
            </div>
          )}
        </div>

        {user?.role === 'user' && (
          <form className="panel" onSubmit={createBooking}>
            <h2>Request booking</h2>
            <label>
              Move-in date
              <input type="date" value={booking.moveInDate} onChange={(event) => setBooking({ ...booking, moveInDate: event.target.value })} required />
            </label>
            <label>
              Occupants
              <input type="number" min="1" value={booking.occupants} onChange={(event) => setBooking({ ...booking, occupants: event.target.value })} />
            </label>
            <label>
              Message
              <textarea value={booking.message} onChange={(event) => setBooking({ ...booking, message: event.target.value })} rows="3" />
            </label>

            <label style={{ display: 'block', marginTop: '10px' }}>
              Upload ID Proof / Documents
              <input type="file" onChange={(e) => setBooking({ ...booking, documentName: e.target.files[0]?.name || '' })} style={{ padding: '6px', fontSize: '12px' }} />
              {booking.documentName && <small style={{ color: 'var(--green)', fontWeight: 'bold', display: 'block', marginTop: '4px' }}>✓ Loaded: {booking.documentName}</small>}
            </label>

            <label style={{ display: 'block', marginTop: '12px' }}>
              Digital Lease Agreement
              <div style={{ height: '90px', overflowY: 'auto', border: '1px solid var(--line)', padding: '8px', borderRadius: 'var(--r-sm)', fontSize: '11px', background: 'var(--surface-2)', color: 'var(--muted)', lineHeight: '1.4', marginBottom: '8px' }}>
                <strong>HOUSEHUNT STANDARD LEASE AGREEMENT</strong><br/>
                1. Parties: Landlord and Tenant agree to lease the premises for the monthly rent and security deposit specified.<br/>
                2. Gated Community Rules: Tenant agrees to follow all housing society and safety rules.<br/>
                3. Digital Signatures: Checking the box below and typing your name constitutes a legally binding agreement under the HouseHunt platform.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: '6px 0' }}>
                <input type="checkbox" checked={booking.signedAgreement} onChange={(e) => setBooking({ ...booking, signedAgreement: e.target.checked })} required style={{ width: 'auto', minHeight: 'auto' }} />
                <span style={{ fontSize: '12.5px' }}>I accept the standard digital lease agreement</span>
              </div>
            </label>

            {booking.signedAgreement && (
              <label style={{ display: 'block', marginTop: '8px' }}>
                Type Full Name to Sign
                <input value={booking.signatureName} onChange={(e) => setBooking({ ...booking, signatureName: e.target.value })} placeholder="Ravi Kumar" required />
              </label>
            )}

            <button type="submit" className="button primary full" style={{ marginTop: '12px' }}><CalendarPlus size={17} /> Send request</button>
          </form>
        )}
      </section>

      <section className="split-grid">
        {user?.role === 'user' && (
          <form className="panel" onSubmit={submitReview}>
            <h2>Add review</h2>
            <label>
              Rating
              <div style={{ display: 'flex', gap: '6px', margin: '8px 0' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    onClick={() => setReview({ ...review, rating: star })}
                  >
                    <Star
                      size={28}
                      color="var(--amber)"
                      fill={star <= review.rating ? 'var(--amber)' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </label>
            <label>
              Comment
              <textarea value={review.comment} onChange={(event) => setReview({ ...review, comment: event.target.value })} rows="3" />
            </label>
            <button type="submit" className="button ghost full"><Send size={16} /> Post review</button>
          </form>
        )}

        <div className="panel">
          <h2>Reviews</h2>
          <div className="review-list">
            {reviews.map((item) => (
              <div className="review-item" key={item._id}>
                <strong>{item.user?.name || 'Renter'}</strong>
                <span>{item.rating}/5</span>
                <p>{item.comment || 'No comment added.'}</p>
              </div>
            ))}
            {!reviews.length && <p className="muted">No reviews yet.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
