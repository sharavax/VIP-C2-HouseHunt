import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, MapPin, Search, ShieldCheck, Sparkles, WalletCards } from 'lucide-react';
import api, { getApiError } from '../../services/api';
import AllPropertiesCards from '../user/AllPropertiesCards';
import { useToast } from './Toast';

export default function Home() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [city, setCity] = useState('');
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get('/users/properties', { params: { limit: 6 } })
      .then(({ data }) => {
        if (active) setProperties(data.properties || []);
      })
      .catch((error) => pushToast(getApiError(error, 'Unable to load properties'), 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pushToast]);

  const stats = useMemo(
    () => [
      { label: 'Verified listings', value: properties.length || 0, icon: ShieldCheck },
      { label: 'Monthly rent range', value: 'Rs. 9k+', icon: WalletCards },
      { label: 'Owner managed', value: 'Direct', icon: Building2 },
    ],
    [properties.length]
  );

  const handleSearch = (event) => {
    event.preventDefault();
    const query = city.trim() ? `?city=${encodeURIComponent(city.trim())}` : '';
    navigate(`/properties${query}`);
  };

  return (
    <div className="page-stack">
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={16} /> Smart rental discovery</span>
          <h1>Find verified homes without chasing endless calls.</h1>
          <p>
            Browse approved rentals, compare owner-managed properties, save favorites, and send booking requests from one clean workspace.
          </p>

          <form className="search-band" onSubmit={handleSearch}>
            <MapPin size={18} />
            <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Search by city" />
            <button type="submit" className="button primary">
              <Search size={17} />
              Search
            </button>
          </form>
        </div>

        <div className="insight-panel">
          <div className="panel-header">
            <span>Today</span>
            <strong>HouseHunt index</strong>
          </div>
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div className="metric-row" key={stat.label}>
                <span><Icon size={18} /> {stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section-header">
        <div>
          <span className="eyebrow">Available now</span>
          <h2>Fresh verified rentals</h2>
        </div>
        <Link to="/properties" className="button ghost">View all</Link>
      </section>

      {loading ? (
        <div className="loading-grid">
          {Array.from({ length: 3 }).map((_, index) => <div className="skeleton-card" key={index} />)}
        </div>
      ) : (
        <div className="property-grid">
          {properties.map((property) => <AllPropertiesCards property={property} key={property._id} />)}
        </div>
      )}
    </div>
  );
}
