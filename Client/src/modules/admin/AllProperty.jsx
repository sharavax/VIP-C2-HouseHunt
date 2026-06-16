import { useCallback, useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { useToast } from '../common/Toast';

export default function AllProperty() {
  const { pushToast } = useToast();
  const [properties, setProperties] = useState([]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/properties');
      setProperties(data.properties || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load properties'), 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async (propertyId, verificationStatus) => {
    try {
      await api.patch(`/admin/properties/${propertyId}/verify`, { verificationStatus });
      pushToast(`Property ${verificationStatus}`, 'success');
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Unable to verify property'), 'error');
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header"><div><span className="eyebrow">Inventory</span><h1>All properties</h1></div></section>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Property</th><th>Owner</th><th>City</th><th>Rent</th><th>Status</th><th>Verification</th><th>Actions</th></tr></thead>
          <tbody>
            {properties.map((property) => (
              <tr key={property._id}>
                <td>{property.title}</td>
                <td>{property.owner?.name || 'Owner'}</td>
                <td>{property.address?.city}</td>
                <td>Rs. {Number(property.rent || 0).toLocaleString('en-IN')}</td>
                <td><span className={`badge ${property.status}`}>{property.status}</span></td>
                <td><span className={`badge ${property.verificationStatus}`}>{property.verificationStatus}</span></td>
                <td className="action-row">
                  <button className="button small primary" type="button" onClick={() => verify(property._id, 'approved')}>Approve</button>
                  <button className="button small danger" type="button" onClick={() => verify(property._id, 'rejected')}>Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
