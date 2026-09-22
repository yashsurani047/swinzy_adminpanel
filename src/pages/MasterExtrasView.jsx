import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Plus, 
  RefreshCw, 
  Trash2, 
  Image as ImageIcon, 
  Upload, 
  X, 
  Search, 
  CheckCircle2, 
  Layers, 
  Sparkles 
} from 'lucide-react';
import { apiFetch } from '../services/api';
import Pagination from '../components/ui/Pagination';

const CATEGORIES = [
  'Accompaniments & Beverages',
  'Accompaniments',
  'Beverages',
  'Breads',
  'Dairy & Curd',
  'Sweets & Desserts',
  'Salads & Starters',
  'Others'
];

export default function MasterExtrasView({ searchQuery = '', onToast }) {
  const [extras, setExtras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [localSearch, setLocalSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');

  // Form State
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Accompaniments');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [isFormExpanded, setIsFormExpanded] = useState(true);

  const fileInputRef = useRef(null);

  const fetchMasterExtras = async (showRefreshSpinner = false) => {
    if (showRefreshSpinner) setIsRefreshing(true);
    else setLoading(true);

    try {
      const res = await apiFetch('/kitchen/master-extras/');
      if (res.ok) {
        const data = await res.json();
        setExtras(data.data || []);
      } else {
        if (onToast) onToast('Failed to load master extras', 'error');
      }
    } catch (err) {
      console.error('Error fetching master extras:', err);
      if (onToast) onToast('Network error loading master extras', 'error');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMasterExtras();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        if (onToast) onToast('File size must be under 10MB', 'error');
        return;
      }
      setSelectedFile(file);
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    setItemName('');
    setCategory('Accompaniments');
    setImageUrl('');
    handleClearFile();
    setUploadStatusText('');
  };

  const uploadToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'Foodsure_Profile');

    const res = await fetch('https://api.cloudinary.com/v1_1/dl4vcgyij/image/upload', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new Error('Cloudinary upload failed');
    }

    const data = await res.json();
    return data.secure_url || data.url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) {
      if (onToast) onToast('Please enter an item name', 'error');
      return;
    }

    setIsSubmitting(true);
    setUploadStatusText('Preparing...');

    try {
      let finalImageUrl = imageUrl.trim();

      // If local file selected, upload to Cloudinary for instant HTTPS CDN link
      if (selectedFile) {
        setUploadStatusText('Uploading photo...');
        try {
          finalImageUrl = await uploadToCloudinary(selectedFile);
        } catch (cErr) {
          console.warn('Direct Cloudinary upload failed, using backend multipart upload...', cErr);
          // Fallback: Use backend multipart upload
          const formData = new FormData();
          formData.append('file', selectedFile);
          formData.append('name', itemName.trim());
          formData.append('category', category);

          setUploadStatusText('Saving item...');
          const uploadRes = await apiFetch('/kitchen/master-extras/', {
            method: 'POST',
            body: formData,
          });

          if (uploadRes.ok) {
            if (onToast) onToast(`"${itemName}" added to extras items!`, 'success');
            resetForm();
            fetchMasterExtras();
            return;
          } else {
            const errData = await uploadRes.json().catch(() => ({}));
            throw new Error(errData.message || 'Failed to save item');
          }
        }
      }

      // Save via JSON with URL (either Cloudinary CDN URL or custom URL)
      setUploadStatusText('Saving item...');
      const res = await apiFetch('/kitchen/master-extras/', {
        method: 'POST',
        body: JSON.stringify({
          name: itemName.trim(),
          category: category,
          image: finalImageUrl || null,
        }),
      });

      if (res.ok) {
        if (onToast) onToast(`"${itemName}" added to extras items!`, 'success');
        resetForm();
        fetchMasterExtras();
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to create extra item');
      }
    } catch (err) {
      console.error('Error saving extra item:', err);
      if (onToast) onToast(err.message || 'Failed to save extra item', 'error');
    } finally {
      setIsSubmitting(false);
      setUploadStatusText('');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from master extras?`)) return;

    setDeletingId(id);
    try {
      const res = await apiFetch(`/kitchen/master-extras/${id}/`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (onToast) onToast(`"${name}" deleted from master extras`, 'success');
        setExtras(prev => prev.filter(item => item.id !== id));
      } else {
        if (onToast) onToast('Failed to delete item', 'error');
      }
    } catch (err) {
      console.error('Error deleting extra item:', err);
      if (onToast) onToast('Network error while deleting item', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  // Distinct categories from existing items
  const filterCategories = useMemo(() => {
    const set = new Set(['All']);
    extras.forEach(item => {
      if (item.category) set.add(item.category);
    });
    CATEGORIES.forEach(c => set.add(c));
    return Array.from(set);
  }, [extras]);

  // Filtered extras
  const filteredExtras = useMemo(() => {
    const q = (searchQuery || localSearch).toLowerCase().trim();
    return extras.filter(item => {
      const name = (item.name || '').toLowerCase();
      const cat = (item.category || '').toLowerCase();
      const matchesQ = !q || name.includes(q) || cat.includes(q);
      const matchesCat = selectedCategoryFilter === 'All' || item.category === selectedCategoryFilter;
      return matchesQ && matchesCat;
    });
  }, [extras, searchQuery, localSearch, selectedCategoryFilter]);

  // Paginated extras
  const paginatedExtras = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredExtras.slice(start, start + pageSize);
  }, [filteredExtras, currentPage, pageSize]);

  return (
    <div className="tab-content animate-fade">
      {/* Page Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
            }}>
              <Layers size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
                Extras Items Catalog
              </h1>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
                Standard catalog of add-on extras with official photos and categories.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => fetchMasterExtras(true)}
            className="btn-secondary"
            disabled={isRefreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={16} className={isRefreshing ? 'spinner' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsFormExpanded(!isFormExpanded)}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={18} />
            <span>{isFormExpanded ? 'Hide Add Form' : 'Add New Item'}</span>
          </button>
        </div>
      </div>

      {/* TOP SECTION: ADD EXTRAS ITEM WITH PHOTO & CATEGORY */}
      {isFormExpanded && (
        <div style={{
          background: '#fff',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid var(--border-color)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
          marginBottom: '28px',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '18px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-color)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} color="var(--primary-color)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-main)' }}>
                Add New Extra Item (Photo & Category)
              </h2>
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Partners can browse and import this item with custom pricing
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '20px',
            }}>
              {/* Column 1: Item Name & Category */}
              <div>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '6px' }}>
                    Item Name <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Papad, Buttermilk (Chaas), Curd (Dahi), Gulab Jamun"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.92rem',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '6px' }}>
                    Category <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.92rem',
                      background: '#fff',
                    }}
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '6px' }}>
                    Or Enter Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (e.target.value) handleClearFile();
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>
              </div>

              {/* Column 2: Photo Upload & Preview */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '6px' }}>
                  Item Photo Upload <span style={{ color: '#dc2626' }}>*</span>
                </label>

                {previewUrl || imageUrl ? (
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    height: '170px',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: '2px solid #7c3aed',
                    background: '#f8fafc',
                    boxShadow: '0 4px 12px rgba(124, 58, 237, 0.1)',
                  }}>
                    <img
                      src={previewUrl || imageUrl}
                      alt="Item preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      background: 'rgba(0,0,0,0.7)',
                      color: '#fff',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}>
                      <CheckCircle2 size={12} color="#10b981" /> Photo Ready
                    </div>
                    <button
                      type="button"
                      onClick={handleClearFile}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                      title="Remove image"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: '2px dashed #cbd5e1',
                      borderRadius: '12px',
                      padding: '30px 20px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: '#f8fafc',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = '#7c3aed'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: '#ede9fe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px',
                      color: '#7c3aed',
                    }}>
                      <Upload size={22} />
                    </div>
                    <p style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-main)', margin: '0 0 4px' }}>
                      Click to browse & upload photo
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                      Supports PNG, JPG, JPEG, WEBP (Direct CDN hosting)
                    </p>
                  </div>
                )}

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '12px',
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-color)',
            }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
                disabled={isSubmitting}
              >
                Reset
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={isSubmitting || !itemName.trim()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 22px',
                  fontWeight: '700',
                }}
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw size={16} className="spinner" />
                    <span>{uploadStatusText || 'Saving...'}</span>
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    <span>Save Item to Extras Catalog</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATALOG SEARCH & CATEGORY FILTER BAR */}
      <div style={{
        background: '#fff',
        borderRadius: '16px',
        padding: '18px 20px',
        border: '1px solid var(--border-color)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
        marginBottom: '20px',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '14px',
        }}>
          {/* Search box */}
          <div style={{
            position: 'relative',
            flex: '1 1 280px',
            maxWidth: '400px',
          }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              placeholder="Search extra item name or category..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px 10px 38px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '0.88rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)' }}>
              Total Extras:
            </span>
            <span style={{
              background: '#f1f5f9',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '0.85rem',
              fontWeight: '700',
              color: 'var(--text-main)',
            }}>
              {filteredExtras.length} items
            </span>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '4px',
        }}>
          {filterCategories.map((cat) => {
            const isSelected = selectedCategoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: isSelected ? '700' : '500',
                  background: isSelected ? '#7c3aed' : '#f1f5f9',
                  color: isSelected ? '#fff' : 'var(--text-main)',
                  border: 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* CATALOG ITEMS GRID */}
      {loading ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 20px',
          background: '#fff',
          borderRadius: '16px',
          border: '1px solid var(--border-color)',
        }}>
          <RefreshCw size={36} className="spinner" style={{ color: '#7c3aed', marginBottom: '14px' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Loading Extras Items Catalog...</p>
        </div>
      ) : filteredExtras.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#fff',
          borderRadius: '16px',
          border: '1px solid var(--border-color)',
        }}>
          <ImageIcon size={48} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)', margin: '0 0 6px' }}>
            No extra items found
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0 0 16px' }}>
            {localSearch || selectedCategoryFilter !== 'All'
              ? 'Try clearing the search or category filter.'
              : 'Add your first master extra item using the form above.'}
          </p>
          {(localSearch || selectedCategoryFilter !== 'All') && (
            <button
              onClick={() => { setLocalSearch(''); setSelectedCategoryFilter('All'); }}
              className="btn-secondary"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '18px',
            marginBottom: '24px',
          }}>
            {paginatedExtras.map((item) => {
              const isDeleting = deletingId === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    background: '#fff',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: '1px solid var(--border-color)',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.15s, box-shadow 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)';
                  }}
                >
                  {/* Photo Container */}
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    height: '140px',
                    background: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <ImageIcon size={32} color="#cbd5e1" />
                    )}

                    {/* Category Pill on image */}
                    <div style={{
                      position: 'absolute',
                      top: '8px',
                      left: '8px',
                      background: 'rgba(0, 0, 0, 0.65)',
                      backdropFilter: 'blur(4px)',
                      color: '#fff',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '0.7rem',
                      fontWeight: '600',
                    }}>
                      {item.category || 'Extra'}
                    </div>

                    {/* Delete action button */}
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.name)}
                      disabled={isDeleting}
                      title="Delete from master extras"
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#ef4444',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      }}
                    >
                      {isDeleting ? (
                        <RefreshCw size={14} className="spinner" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </button>
                  </div>

                  {/* Item Details */}
                  <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{
                        fontSize: '0.98rem',
                        fontWeight: '700',
                        color: 'var(--text-main)',
                        margin: '0 0 6px',
                      }}>
                        {item.name}
                      </h4>
                      <span style={{
                        display: 'inline-block',
                        background: '#ede9fe',
                        color: '#7c3aed',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: '600',
                      }}>
                        ID: #{item.id}
                      </span>
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '12px',
                      paddingTop: '10px',
                      borderTop: '1px solid #f1f5f9',
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                    }}>
                      <span>Status: <strong style={{ color: '#10b981' }}>Active</strong></span>
                      <span>Catalog item</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {filteredExtras.length > pageSize && (
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(filteredExtras.length / pageSize)}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      )}
    </div>
  );
}
