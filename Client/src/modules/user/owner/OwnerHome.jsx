import { useEffect, useState } from 'react';
import { Building2, CalendarClock, CheckCircle2, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';

export default function OwnerHome() {
  const { pushToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/owner/dashboard')
      .then(({ data }) => setStats(data.stats))
      .catch((error) => pushToast(getApiError(error, 'Unable to load owner dashboard'), 'error'))
      .finally(() => setLoading(false));
  }, [pushToast]);

  const tiles = [
    { label: 'Properties', value: stats?.totalProperties || 0, icon: Building2 },
    { label: 'Active', value: stats?.activeProperties || 0, icon: CheckCircle2 },
    { label: 'Pending bookings', value: stats?.pendingBookings || 0, icon: CalendarClock },
  ];

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">Owner dashboard</span>
          <h1>Manage listings and booking requests.</h1>
        </div>
        <Link to="/owner/add-property" className="button primary"><PlusCircle size={17} /> Add property</Link>
      </section>

      <div className="stats-grid">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return <div className="stat-tile" key={tile.label}><Icon size={22} /><span>{loading ? '-' : tile.value}</span><small>{tile.label}</small></div>;
        })}
      </div>

      <section className="quick-actions">
        <Link to="/owner/properties">Review your properties</Link>
        <Link to="/owner/bookings">Respond to booking requests</Link>
      </section>
    </div>
  );
}
