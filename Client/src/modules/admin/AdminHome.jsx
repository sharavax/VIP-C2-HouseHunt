import { useEffect, useState } from 'react';
import { Building2, CalendarClock, ShieldCheck, UsersRound } from 'lucide-react';
import api, { getApiError } from '../../services/api';
import { useToast } from '../common/Toast';

export default function AdminHome() {
  const { pushToast } = useToast();
  const [dashboard, setDashboard] = useState({ stats: {}, recentUsers: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data }) => setDashboard(data))
      .catch((error) => pushToast(getApiError(error, 'Unable to load admin dashboard'), 'error'))
      .finally(() => setLoading(false));
  }, [pushToast]);

  const tiles = [
    { label: 'Users', value: dashboard.stats?.users || 0, icon: UsersRound },
    { label: 'Properties', value: dashboard.stats?.properties || 0, icon: Building2 },
    { label: 'Bookings', value: dashboard.stats?.bookings || 0, icon: CalendarClock },
    { label: 'Pending reviews', value: dashboard.stats?.pendingProperties || 0, icon: ShieldCheck },
  ];

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">Admin dashboard</span>
          <h1>Platform overview</h1>
        </div>
      </section>

      <div className="stats-grid">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return <div className="stat-tile" key={tile.label}><Icon size={22} /><span>{loading ? '-' : tile.value}</span><small>{tile.label}</small></div>;
        })}
      </div>

      <section className="section-header">
        <div>
          <span className="eyebrow">Recent activity</span>
          <h2>New users</h2>
        </div>
      </section>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>
            {(dashboard.recentUsers || []).map((user) => (
              <tr key={user._id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td><span className="badge neutral">{user.role}</span></td>
                <td><span className={`badge ${user.status}`}>{user.status}</span></td>
              </tr>
            ))}
            {!dashboard.recentUsers?.length && <tr><td colSpan="4">No recent users.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
