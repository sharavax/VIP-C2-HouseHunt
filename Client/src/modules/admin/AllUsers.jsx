import { useCallback, useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { useToast } from '../common/Toast';

export default function AllUsers() {
  const { pushToast } = useToast();
  const [users, setUsers] = useState([]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data.users || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load users'), 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (userId, status) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { status });
      pushToast('User status updated', 'success');
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Unable to update user'), 'error');
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header"><div><span className="eyebrow">Directory</span><h1>All users</h1></div></section>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td><span className="badge neutral">{user.role}</span></td>
                <td><span className={`badge ${user.status}`}>{user.status}</span></td>
                <td>
                  <select value={user.status} onChange={(event) => updateStatus(user._id, event.target.value)}>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
