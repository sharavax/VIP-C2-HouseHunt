import { Bath, BedDouble, Heart, MapPin, ShieldCheck, Star, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveAssetUrl } from '../../services/api';

const formatMoney = (amount) => `Rs. ${Number(amount || 0).toLocaleString('en-IN')}`;

export default function AllPropertiesCards({ property, onFavorite, compact = false }) {
  const cover = property?.images?.find((image) => image.isCover) || property?.images?.[0];

  return (
    <article className={`property-card ${compact ? 'compact' : ''}`}>
      <Link to={`/properties/${property._id}`} className="property-media">
        {cover?.url ? (
          <img src={resolveAssetUrl(cover.url)} alt={property.title} />
        ) : (
          <div className="property-placeholder">
            <span>{property.propertyType || 'home'}</span>
          </div>
        )}
        <span className="status-chip"><ShieldCheck size={14} /> {property.verificationStatus || 'listed'}</span>
      </Link>

      <div className="property-body">
        <div className="property-title-row">
          <div>
            <Link to={`/properties/${property._id}`} className="property-title">{property.title}</Link>
            <p className="muted"><MapPin size={14} /> {property.address?.city || 'City'}, {property.address?.state || 'State'}</p>
          </div>
          {onFavorite && (
            <button type="button" className="icon-button" onClick={() => onFavorite(property)} aria-label="Save property">
              <Heart size={18} />
            </button>
          )}
        </div>

        <div className="property-meta">
          <span><BedDouble size={15} /> {property.bedrooms || 0} bed</span>
          <span><Bath size={15} /> {property.bathrooms || 0} bath</span>
          {property.ratingCount > 0 ? (
            <span style={{ color: 'var(--amber)', fontWeight: 'bold' }}>
              <Star size={15} fill="var(--amber)" /> {property.ratingAverage} ({property.ratingCount})
            </span>
          ) : (
            <span><Star size={15} /> No reviews</span>
          )}
        </div>

        <div className="property-footer">
          <strong><WalletCards size={16} /> {formatMoney(property.rent)}</strong>
          <Link to={`/properties/${property._id}`} className="button small ghost">Details</Link>
        </div>
      </div>
    </article>
  );
}
