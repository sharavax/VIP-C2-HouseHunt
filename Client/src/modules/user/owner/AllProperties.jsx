import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';
import { useSocket } from '../../../context/SocketContext';

export default function OwnerAllProperties() {
  const { pushToast } = useToast();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/owner/properties');
      setProperties(data.properties || []);
    } catch (error) {
      pushToast(getApiError(error, 'Unable to load properties'), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => {
      load();
    };
    socket.on('properties:refresh', handleRefresh);
    socket.on('dashboard:refresh', handleRefresh);
    return () => {
      socket.off('properties:refresh', handleRefresh);
      socket.off('dashboard:refresh', handleRefresh);
    };
  }, [socket, load]);

  const deactivate = async (propertyId) => {
    try {
      await api.delete(`/owner/properties/${propertyId}`);
      pushToast('Property deactivated', 'success');
      load();
    } catch (error) {
      pushToast(getApiError(error, 'Unable to update property'), 'error');
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header">
        <div>
          <span className="eyebrow">Portfolio</span>
          <h1>My properties</h1>
        </div>
        <Link to="/owner/add-property" className="button primary"><PlusCircle size={17} /> Add property</Link>
      </section>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Property</th><th>City</th><th>Rent</th><th>Listing</th><th>Verification</th><th>Action</th></tr>
          </thead>
          <tbody>
            {properties.map((property) => (
              <tr key={property._id}>
                <td>{property.title}</td>
                <td>{property.address?.city}</td>
                <td>Rs. {Number(property.rent || 0).toLocaleString('en-IN')}</td>
                <td><span className={`badge ${property.status}`}>{property.status}</span></td>
                <td><span className={`badge ${property.verificationStatus}`}>{property.verificationStatus}</span></td>
                <td><button className="button small danger" type="button" onClick={() => deactivate(property._id)}>Deactivate</button></td>
              </tr>
            ))}
            {!loading && !properties.length && <tr><td colSpan="6">No properties yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
