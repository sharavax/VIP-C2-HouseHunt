import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Search, Map, List, Lock, Sparkles } from 'lucide-react';
import api, { getApiError } from '../../../services/api';
import AllPropertiesCards from '../AllPropertiesCards';
import { useToast } from '../../common/Toast';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';

export default function AllProperties() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mapSplit, setMapSplit] = useState(false);
  const [filters, setFilters] = useState({
    city: new URLSearchParams(window.location.search).get('city') || '',
    propertyType: '',
    minRent: '',
    maxRent: '',
    bedrooms: '',
    furnishingStatus: '',
  });
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  const AVAILABLE_AMENITIES = ['Wi-Fi', 'Parking', 'Power Backup', 'Gym', 'Pool', 'AC', 'Security', 'Clubhouse'];

  const query = useMemo(() => {
    const q = { ...filters };
    if (selectedAmenities.length > 0) {
      q.amenities = selectedAmenities.join(',');
    }
    return Object.fromEntries(Object.entries(q).filter(([, value]) => value !== ''));
  }, [filters, selectedAmenities]);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users/properties', { params: query });
      setProperties(data.properties || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load properties'), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast, query]);

  const socket = useSocket();

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      fetchProperties();
    };
    socket.on('properties:refresh', handleRefresh);
    socket.on('review:created', handleRefresh);
    return () => {
      socket.off('properties:refresh', handleRefresh);
      socket.off('review:created', handleRefresh);
    };
  }, [socket, fetchProperties]);

  useEffect(() => {
    if (!window.L || !mapSplit) return;
    const container = document.getElementById('marketplace-map');
    if (!container) return;

    // Find first property with coordinates to center the map
    const defaultCenter = [12.9716, 77.5946]; // Bengaluru
    let center = defaultCenter;
    const validProps = properties.filter(p => p.address?.location?.coordinates?.length === 2);
    if (validProps.length > 0) {
      const [lng, lat] = validProps[0].address.location.coordinates;
      center = [lat, lng];
    }

    const map = window.L.map('marketplace-map').setView(center, 12);

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    const markersGroup = [];
    validProps.forEach(property => {
      const [lng, lat] = property.address.location.coordinates;
      const marker = window.L.marker([lat, lng]).addTo(map);
      const popupHtml = `
        <div style="font-family: inherit; font-size: 13px; padding: 4px; min-width: 150px;">
          <strong style="display:block; margin-bottom: 2px;">${property.title}</strong>
          <span style="color: var(--green); font-weight: bold; display:block; margin-bottom: 6px;">Rs. ${Number(property.rent).toLocaleString('en-IN')}/month</span>
          <a href="/properties/${property._id}" style="color: var(--blue); font-weight: 800; text-decoration: none; font-size: 11px;">View Property &rarr;</a>
        </div>
      `;
      marker.bindPopup(popupHtml);
      markersGroup.push(marker);
    });

    if (markersGroup.length > 1) {
      const group = new window.L.featureGroup(markersGroup);
      map.fitBounds(group.getBounds().pad(0.1));
    }

    return () => {
      map.remove();
    };
  }, [mapSplit, properties]);

  const handleSubmit = (event) => {
    event.preventDefault();
    fetchProperties();
  };

  const handleFavorite = async (property) => {
    if (!user) {
      pushToast('Login as renter to save favorites', 'info');
      return;
    }

    try {
      await api.post(`/users/favorites/${property._id}`);
      pushToast('Saved to favorites', 'success');
    } catch (error) {
      pushToast(getApiError(error, 'Unable to save favorite'), 'error');
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header align-end">
        <div>
          <span className="eyebrow"><Filter size={15} /> Rental marketplace</span>
          <h1>Available properties</h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`button ${!mapSplit ? 'primary' : 'ghost'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setMapSplit(false)}
          >
            <List size={16} />
            List View
          </button>
          <button
            type="button"
            className={`button ${mapSplit ? 'primary' : 'ghost'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setMapSplit(true)}
          >
            <Map size={16} />
            Map Split View
          </button>
        </div>
      </section>

      <form className="panel filter-bar-container" onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px', padding: '20px' }}>
        <div className="filter-bar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr)) auto auto', gap: '12px', alignItems: 'end' }}>
          <label>
            City
            <input value={filters.city} onChange={(event) => setFilters({ ...filters, city: event.target.value })} placeholder="Bengaluru" />
          </label>
          <label>
            Type
            <select value={filters.propertyType} onChange={(event) => setFilters({ ...filters, propertyType: event.target.value })}>
              <option value="">Any</option>
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="room">Room</option>
              <option value="pg">PG</option>
              <option value="villa">Villa</option>
              <option value="studio">Studio</option>
            </select>
          </label>
          <label>
            Min rent
            <input type="number" value={filters.minRent} onChange={(event) => setFilters({ ...filters, minRent: event.target.value })} placeholder="Min" />
          </label>
          <label>
            Max rent
            <input type="number" value={filters.maxRent} onChange={(event) => setFilters({ ...filters, maxRent: event.target.value })} placeholder="Max" />
          </label>
          <button type="button" className={`button ghost ${showAdvanced ? 'active' : ''}`} onClick={() => setShowAdvanced(!showAdvanced)}>
            <Filter size={16} />
            Filters
          </button>
          <button type="submit" className="button primary">
            <Search size={16} />
            Search
          </button>
        </div>

        {showAdvanced && (
          <div className="advanced-filters-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
            <div style={{ display: 'grid', gap: '12px' }}>
              <label>
                Bedrooms
                <select value={filters.bedrooms} onChange={(event) => setFilters({ ...filters, bedrooms: event.target.value })}>
                  <option value="">Any</option>
                  <option value="1">1+ BHK</option>
                  <option value="2">2+ BHK</option>
                  <option value="3">3+ BHK</option>
                  <option value="4">4+ BHK</option>
                </select>
              </label>

              <label>
                Furnishing
                <select value={filters.furnishingStatus} onChange={(event) => setFilters({ ...filters, furnishingStatus: event.target.value })}>
                  <option value="">Any</option>
                  <option value="unfurnished">Unfurnished</option>
                  <option value="semi_furnished">Semi furnished</option>
                  <option value="furnished">Furnished</option>
                </select>
              </label>
            </div>

            <div>
              <span style={{ fontWeight: '750', display: 'block', marginBottom: '8px' }}>Amenities</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {AVAILABLE_AMENITIES.map((amenity) => {
                  const checked = selectedAmenities.includes(amenity);
                  return (
                    <label key={amenity} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        style={{ width: 'auto', minHeight: 'auto' }}
                        onChange={() => {
                          if (checked) {
                            setSelectedAmenities(selectedAmenities.filter((a) => a !== amenity));
                          } else {
                            setSelectedAmenities([...selectedAmenities, amenity]);
                          }
                        }}
                      />
                      <span>{amenity}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </form>

      {mapSplit ? (
        <div className="split-view-container">
          <div className="left-column">
            {loading ? (
              <div className="loading-grid">
                {Array.from({ length: 4 }).map((_, index) => <div className="skeleton-card" key={index} />)}
              </div>
            ) : properties.length ? (
              <div className="property-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
                {properties.map((property) => (
                  <AllPropertiesCards key={property._id} property={property} onFavorite={user?.role === 'user' ? handleFavorite : undefined} />
                ))}
              </div>
            ) : (
              <div className="empty-state">No matching properties found.</div>
            )}
          </div>
          <div className="right-column" style={{ position: 'sticky', top: '90px', height: 'calc(100vh - 220px)', minHeight: '450px' }}>
            <div id="marketplace-map" style={{ height: '100%', width: '100%', borderRadius: '8px', border: '1px solid var(--line)', zIndex: 1 }}></div>
          </div>
        </div>
      ) : (
        loading ? (
          <div className="loading-grid">
            {Array.from({ length: 6 }).map((_, index) => <div className="skeleton-card" key={index} />)}
          </div>
        ) : properties.length ? (
          <div className="property-grid">
            {properties.map((property) => (
              <AllPropertiesCards key={property._id} property={property} onFavorite={user?.role === 'user' ? handleFavorite : undefined} />
            ))}
          </div>
        ) : (
          <div className="empty-state">No matching properties found.</div>
        )
      )}
    </div>
  );
}
