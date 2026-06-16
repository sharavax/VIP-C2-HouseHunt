import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ImagePlus } from 'lucide-react';
import api, { getApiError } from '../../../services/api';
import { useToast } from '../../common/Toast';

const initialForm = {
  title: '',
  description: '',
  propertyType: 'apartment',
  rent: '',
  securityDeposit: '',
  maintenanceCharge: '',
  bedrooms: 1,
  bathrooms: 1,
  areaSqFt: '',
  furnishingStatus: 'semi_furnished',
  line1: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  amenities: '',
  rules: '',
};

export default function AddProperty() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 }); // Bengaluru default

  useEffect(() => {
    if (!window.L) return;
    const container = document.getElementById('map-picker');
    if (!container || container._leaflet_id) return;

    const map = window.L.map('map-picker').setView([coords.lat, coords.lng], 13);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    let marker = window.L.marker([coords.lat, coords.lng], { draggable: true }).addTo(map);

    const updateCoords = (lat, lng) => {
      marker.setLatLng([lat, lng]);
      setCoords({ lat, lng });
    };

    map.on('click', (e) => {
      updateCoords(e.latlng.lat, e.latlng.lng);
    });

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setCoords({ lat: pos.lat, lng: pos.lng });
    });

    return () => {
      map.remove();
    };
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    const payload = new FormData();
    const address = {
      line1: form.line1,
      landmark: form.landmark,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      country: 'India',
      location: {
        type: 'Point',
        coordinates: [coords.lng, coords.lat] // [lng, lat]
      }
    };

    Object.entries({
      title: form.title,
      description: form.description,
      propertyType: form.propertyType,
      rent: form.rent,
      securityDeposit: form.securityDeposit || 0,
      maintenanceCharge: form.maintenanceCharge || 0,
      bedrooms: form.bedrooms,
      bathrooms: form.bathrooms,
      areaSqFt: form.areaSqFt || 0,
      furnishingStatus: form.furnishingStatus,
      address: JSON.stringify(address),
      amenities: JSON.stringify(form.amenities.split(',').map((item) => item.trim()).filter(Boolean)),
      rules: JSON.stringify(form.rules.split(',').map((item) => item.trim()).filter(Boolean)),
    }).forEach(([key, value]) => payload.append(key, value));

    images.forEach((file) => payload.append('images', file));

    try {
      await api.post('/owner/properties', payload);
      pushToast('Property submitted for verification', 'success');
      navigate('/owner/properties');
    } catch (error) {
      pushToast(getApiError(error, 'Unable to add property'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="section-header">
        <div>
          <span className="eyebrow"><Building2 size={15} /> New listing</span>
          <h1>Add property</h1>
        </div>
      </section>

      <form className="panel form-panel" onSubmit={handleSubmit}>
        <div className="form-grid two">
          <label>Title<input value={form.title} onChange={(event) => update('title', event.target.value)} required /></label>
          <label>Property type
            <select value={form.propertyType} onChange={(event) => update('propertyType', event.target.value)}>
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="room">Room</option>
              <option value="pg">PG</option>
              <option value="villa">Villa</option>
              <option value="studio">Studio</option>
            </select>
          </label>
          <label className="span-two">Description<textarea value={form.description} onChange={(event) => update('description', event.target.value)} required rows="4" /></label>
          <label>Rent<input type="number" value={form.rent} onChange={(event) => update('rent', event.target.value)} required /></label>
          <label>Security deposit<input type="number" value={form.securityDeposit} onChange={(event) => update('securityDeposit', event.target.value)} /></label>
          <label>Maintenance<input type="number" value={form.maintenanceCharge} onChange={(event) => update('maintenanceCharge', event.target.value)} /></label>
          <label>Area sq.ft.<input type="number" value={form.areaSqFt} onChange={(event) => update('areaSqFt', event.target.value)} /></label>
          <label>Bedrooms<input type="number" min="0" value={form.bedrooms} onChange={(event) => update('bedrooms', event.target.value)} /></label>
          <label>Bathrooms<input type="number" min="0" value={form.bathrooms} onChange={(event) => update('bathrooms', event.target.value)} /></label>
          <label>Furnishing
            <select value={form.furnishingStatus} onChange={(event) => update('furnishingStatus', event.target.value)}>
              <option value="furnished">Furnished</option>
              <option value="semi_furnished">Semi furnished</option>
              <option value="unfurnished">Unfurnished</option>
            </select>
          </label>
          <label>Address line<input value={form.line1} onChange={(event) => update('line1', event.target.value)} required /></label>
          <label>Landmark<input value={form.landmark} onChange={(event) => update('landmark', event.target.value)} /></label>
          <label>City<input value={form.city} onChange={(event) => update('city', event.target.value)} required /></label>
          <label>State<input value={form.state} onChange={(event) => update('state', event.target.value)} required /></label>
          <label>Pincode<input value={form.pincode} onChange={(event) => update('pincode', event.target.value)} required /></label>
          <div className="span-two">
            <span style={{ fontWeight: '750', display: 'block', marginBottom: '8px' }}>Location Pin (Click or drag marker to set coordinates)</span>
            <div id="map-picker" style={{ height: '300px', borderRadius: '8px', border: '1px solid var(--line)', zIndex: 1 }}></div>
            <small style={{ color: 'var(--muted)', marginTop: '4px', display: 'block' }}>Latitude: {coords.lat.toFixed(5)}, Longitude: {coords.lng.toFixed(5)}</small>
          </div>
          <label className="span-two">Amenities<input value={form.amenities} onChange={(event) => update('amenities', event.target.value)} placeholder="Wi-Fi, Parking, Power Backup" /></label>
          <label className="span-two">Rules<input value={form.rules} onChange={(event) => update('rules', event.target.value)} placeholder="No smoking, Visitors allowed" /></label>
          <label className="span-two upload-zone">
            <ImagePlus size={18} />
            <span>{images.length ? `${images.length} image selected` : 'Upload property images'}</span>
            <input type="file" multiple accept="image/*" onChange={(event) => setImages(Array.from(event.target.files || []))} />
          </label>
        </div>
        <button className="button primary" type="submit" disabled={submitting}>{submitting ? 'Submitting' : 'Submit property'}</button>
      </form>
    </div>
  );
}
