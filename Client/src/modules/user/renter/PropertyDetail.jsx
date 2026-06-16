import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Bath, BedDouble, CalendarPlus, Heart, MapPin, Send, Star, WalletCards, MessageSquare } from 'lucide-react';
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
  const [booking, setBooking] = useState({ moveInDate: '', occupants: 1, message: '' });
  const [loading, setLoading] = useState(true);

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
      setBooking({ moveInDate: '', occupants: 1, message: '' });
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
    if (!window.L || !property?.address?.location?.coordinates) return;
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
  }, [property]);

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
        <div className="panel">
          <h2>Property details</h2>
          <p>{property.description}</p>
          <div className="chip-list">
            {(property.amenities || []).map((amenity) => <span key={amenity}>{amenity}</span>)}
          </div>
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ marginBottom: '10px' }}>Location Map</h3>
            <div id="map-viewer" style={{ height: '300px', borderRadius: '8px', border: '1px solid var(--line)', zIndex: 1 }}></div>
          </div>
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
              <textarea value={booking.message} onChange={(event) => setBooking({ ...booking, message: event.target.value })} rows="4" />
            </label>
            <button type="submit" className="button primary full"><CalendarPlus size={17} /> Send request</button>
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
