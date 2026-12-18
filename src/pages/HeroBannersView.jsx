import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
  Image as ImageIcon,
  Video as VideoIcon,
  Clapperboard,
  Sparkles,
  CheckCircle2,
  Eye,
  EyeOff,
  Edit3,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Search
} from 'lucide-react';
import { apiFetch } from '../services/api';

const CLOUDINARY_TARGETS = [
  { cloudName: 'dl4vcgyij', uploadPreset: 'Foodsure_Profile' },
  { cloudName: 'dj7gx0tyr', uploadPreset: 'tiffinzy_unsigned' },
];

function deriveCloudinaryPoster(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return '';
  }
  const withTransform = url.replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto/');
  return withTransform.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, '.jpg$1');
}

function looksLikeVideo(url) {
  if (!url) return false;
  const clean = url.split('?')[0].toLowerCase();
  return (
    clean.includes('/video/upload/') ||
    clean.endsWith('.mp4') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.m3u8')
  );
}

export default function HeroBannersView({ vendors = [], searchQuery = '', onToast }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'tiffin' | 'dining'
  const [isFormExpanded, setIsFormExpanded] = useState(true);

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [mediaType, setMediaType] = useState('image'); // 'image' | 'video'
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedThumbFile, setSelectedThumbFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState('');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [mode, setMode] = useState('all');
  const [actionType, setActionType] = useState('none');
  const [actionValue, setActionValue] = useState('');
  const [headerTheme, setHeaderTheme] = useState('auto');
  const [sortOrder, setSortOrder] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(6);
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [busyId, setBusyId] = useState(null);

  const fileInputRef = useRef(null);
  const thumbInputRef = useRef(null);

  const fetchBanners = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    else setLoading(true);

    try {
      const res = await apiFetch('/hero-banners/?all=1');
      if (res.ok) {
        const data = await res.json();
        setBanners(data.banners || data.data || []);
      } else if (res.status === 404) {
        onToast?.(
          'Backend /api/hero-banners/ not deployed yet (HTTP 404). Deploy Swinzy_backend to swinzy-backend.vercel.app.',
          'error'
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        onToast?.(
          errData.error || errData.detail || `Failed to load hero banners (HTTP ${res.status})`,
          'error'
        );
      }
    } catch (err) {
      console.error('Error fetching hero banners:', err);
      onToast?.('Network error loading hero banners', 'error');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [onToast]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const clearMediaSelection = () => {
    setSelectedFile(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearThumbSelection = () => {
    setSelectedThumbFile(null);
    if (thumbPreviewUrl && thumbPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(thumbPreviewUrl);
    }
    setThumbPreviewUrl('');
    if (thumbInputRef.current) thumbInputRef.current.value = '';
  };

  const resetForm = () => {
    setEditingId(null);
    setMediaType('image');
    setMediaUrl('');
    setThumbnailUrl('');
    clearMediaSelection();
    clearThumbSelection();
    setTitle('');
    setSubtitle('');
    setMode('all');
    setActionType('none');
    setActionValue('');
    setHeaderTheme('auto');
    setSortOrder(banners.length);
    setDurationSeconds(6);
    setIsActive(true);
    setUploadStatusText('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideoFile = file.type.startsWith('video/') || looksLikeVideo(file.name);
    const maxBytes = isVideoFile ? 50 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      onToast?.(
        isVideoFile ? 'Video must be under 50MB' : 'Image must be under 15MB',
        'error'
      );
      return;
    }

    clearMediaSelection();
    setSelectedFile(file);
    setMediaType(isVideoFile ? 'video' : 'image');
    setPreviewUrl(URL.createObjectURL(file));
    if (isVideoFile && durationSeconds === 6) {
      setDurationSeconds(10);
    }
  };

  const handleThumbChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      onToast?.('Thumbnail image must be under 10MB', 'error');
      return;
    }
    clearThumbSelection();
    setSelectedThumbFile(file);
    setThumbPreviewUrl(URL.createObjectURL(file));
  };

  const uploadToCloudinary = async (file, resourceType) => {
    let lastError = null;
    for (const target of CLOUDINARY_TARGETS) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', target.uploadPreset);
      formData.append('folder', 'hero_banners');

      try {
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${target.cloudName}/${resourceType}/upload`,
          { method: 'POST', body: formData }
        );
        if (res.ok) {
          const data = await res.json();
          const url = data.secure_url || data.url;
          if (url) return url;
        } else {
          const errBody = await res.json().catch(() => ({}));
          lastError = errBody?.error?.message || `HTTP ${res.status}`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }
    throw new Error(lastError || 'Cloudinary upload failed');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile && !mediaUrl.trim()) {
      onToast?.('Please upload a photo/video or paste a Cloudinary URL', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalMediaUrl = mediaUrl.trim();
      let finalType = mediaType;

      if (selectedFile) {
        finalType =
          selectedFile.type.startsWith('video/') || looksLikeVideo(selectedFile.name)
            ? 'video'
            : 'image';
        setUploadStatusText(
          finalType === 'video'
            ? 'Uploading video to Cloudinary...'
            : 'Uploading photo to Cloudinary...'
        );
        finalMediaUrl = await uploadToCloudinary(selectedFile, finalType);
      } else if (looksLikeVideo(finalMediaUrl)) {
        finalType = 'video';
      }

      let finalThumbUrl = thumbnailUrl.trim();
      if (selectedThumbFile) {
        setUploadStatusText('Uploading poster thumbnail to Cloudinary...');
        finalThumbUrl = await uploadToCloudinary(selectedThumbFile, 'image');
      } else if (finalType === 'video' && !finalThumbUrl) {
        finalThumbUrl = deriveCloudinaryPoster(finalMediaUrl);
      }

      setUploadStatusText(editingId ? 'Updating banner...' : 'Saving to backend...');

      const payload = {
        media_type: finalType,
        media_url: finalMediaUrl,
        thumbnail_url: finalThumbUrl || null,
        title: title.trim() || null,
        subtitle: subtitle.trim() || null,
        badge_text: null,
        cta_text: null,
        mode,
        action_type: actionType,
        action_value: actionType === 'vendor' ? actionValue.trim() || null : null,
        header_theme: headerTheme,
        sort_order: Number(sortOrder) || 0,
        duration_seconds: Math.max(2, Math.min(60, Number(durationSeconds) || 6)),
        is_active: isActive,
      };

      const endpoint = editingId ? `/hero-banners/${editingId}/` : '/hero-banners/';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 404) {
          throw new Error(
            'Backend route /api/hero-banners/ returned 404. Push & deploy Swinzy_backend to swinzy-backend.vercel.app first.'
          );
        }
        throw new Error(
          errData.error ||
            errData.detail ||
            errData.message ||
            `Failed to save hero banner (HTTP ${res.status})`
        );
      }

      onToast?.(
        editingId
          ? 'Hero banner updated! Live on customer Home screen.'
          : 'Hero banner published to customer Home screen!',
        'success'
      );
      resetForm();
      await fetchBanners(true);
    } catch (err) {
      console.error('Hero banner save error:', err);
      onToast?.(err.message || 'Failed to save hero banner', 'error');
    } finally {
      setIsSubmitting(false);
      setUploadStatusText('');
    }
  };

  const handleEdit = (banner) => {
    setEditingId(banner.id);
    setMediaType(banner.media_type || 'image');
    setMediaUrl(banner.media_url || '');
    setThumbnailUrl(banner.thumbnail_url || '');
    clearMediaSelection();
    clearThumbSelection();
    setTitle(banner.title || '');
    setSubtitle(banner.subtitle || '');
    setMode(banner.mode || 'all');
    setActionType(banner.action_type || 'none');
    setActionValue(banner.action_value || '');
    setHeaderTheme(banner.header_theme || 'auto');
    setSortOrder(banner.sort_order ?? 0);
    setDurationSeconds(banner.duration_seconds ?? 6);
    setIsActive(banner.is_active !== false);
    setIsFormExpanded(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActive = async (banner) => {
    setBusyId(banner.id);
    try {
      const res = await apiFetch(`/hero-banners/${banner.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !banner.is_active }),
      });
      if (res.ok) {
        setBanners((prev) =>
          prev.map((b) => (b.id === banner.id ? { ...b, is_active: !b.is_active } : b))
        );
        onToast?.(
          !banner.is_active ? 'Banner activated on Home screen' : 'Banner paused',
          'success'
        );
      } else {
        onToast?.('Failed to update status', 'error');
      }
    } catch {
      onToast?.('Network error updating status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustOrder = async (banner, delta) => {
    const nextOrder = (Number(banner.sort_order) || 0) + delta;
    setBusyId(banner.id);
    try {
      const res = await apiFetch(`/hero-banners/${banner.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ sort_order: nextOrder }),
      });
      if (res.ok) {
        await fetchBanners(true);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (banner) => {
    if (!window.confirm(`Delete "${banner.title || `Banner #${banner.id}`}" from Home hero?`)) {
      return;
    }
    setBusyId(banner.id);
    try {
      const res = await apiFetch(`/hero-banners/${banner.id}/`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setBanners((prev) => prev.filter((b) => b.id !== banner.id));
        if (editingId === banner.id) resetForm();
        onToast?.('Hero banner deleted', 'success');
      } else {
        onToast?.('Failed to delete hero banner', 'error');
      }
    } catch {
      onToast?.('Network error deleting banner', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const filteredBanners = useMemo(() => {
    const q = (searchQuery || '').toLowerCase().trim();
    return banners.filter((b) => {
      const matchesMode = modeFilter === 'all' || b.mode === modeFilter || b.mode === 'all';
      const matchesSearch =
        !q ||
        (b.title || '').toLowerCase().includes(q) ||
        (b.subtitle || '').toLowerCase().includes(q) ||
        (b.badge_text || '').toLowerCase().includes(q);
      return matchesMode && matchesSearch;
    });
  }, [banners, modeFilter, searchQuery]);

  const activePreviewSrc = previewUrl || mediaUrl.trim();
  const isPreviewVideo =
    mediaType === 'video' || looksLikeVideo(activePreviewSrc);

  return (
    <div className="tab-content animate-fade">
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #e11d48, #7c3aed)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(225, 29, 72, 0.28)',
            }}
          >
            <Clapperboard size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
              Home Hero Media (Photos & Videos)
            </h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
              Upload to Cloudinary and control the Zomato-style top carousel shown on the customer app Home screen.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => fetchBanners(true)}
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
            <span>{isFormExpanded ? 'Hide Upload Form' : 'Upload Hero Media'}</span>
          </button>
        </div>
      </div>

      {/* Upload / Edit Form + Live Customer Phone Preview */}
      {isFormExpanded && (
        <div
          style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '24px',
            border: '1px solid var(--border-color)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '18px',
              paddingBottom: '12px',
              borderBottom: '1px solid var(--border-color)',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} color="var(--primary-color)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-main)' }}>
                {editingId ? `Edit Hero Slide #${editingId}` : 'Upload New Hero Photo or Video (Cloudinary)'}
              </h2>
            </div>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: '22px',
                alignItems: 'start',
              }}
            >
              {/* Column 1: Media Upload & Cloudinary */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '8px' }}>
                  Media Type
                </label>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
                  {[
                    { id: 'image', label: 'Photo Banner', icon: ImageIcon },
                    { id: 'video', label: 'Video Reel (.mp4)', icon: VideoIcon },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = mediaType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMediaType(opt.id)}
                        style={{
                          flex: 1,
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: active ? '2px solid #4f46e5' : '1px solid var(--border-color)',
                          background: active ? '#eef2ff' : '#fff',
                          color: active ? '#4338ca' : 'var(--text-main)',
                          fontWeight: '700',
                          fontSize: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        <Icon size={16} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '6px' }}>
                  Upload Photo or Video File to Cloudinary
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: '12px',
                    padding: '18px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: '#f8fafc',
                    marginBottom: '12px',
                  }}
                >
                  <Upload size={22} color="#4f46e5" style={{ marginBottom: '6px' }} />
                  <div style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-main)' }}>
                    {selectedFile
                      ? selectedFile.name
                      : 'Click to pick Photo (JPG/PNG/WEBP) or Video (MP4/MOV)'}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Direct Cloudinary CDN upload (Photos up to 15MB, Videos up to 50MB)
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/quicktime,video/webm"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </div>

                {selectedFile && (
                  <button
                    type="button"
                    onClick={clearMediaSelection}
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginBottom: '12px' }}
                  >
                    <X size={13} /> Clear selected file
                  </button>
                )}

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                    Or Paste Cloudinary / Media HTTPS URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://res.cloudinary.com/.../hero_banners/..."
                    value={mediaUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaUrl(val);
                      if (looksLikeVideo(val)) setMediaType('video');
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.86rem',
                    }}
                  />
                </div>

                {mediaType === 'video' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                      Optional Video Poster Thumbnail (auto-generated from Cloudinary if blank)
                    </label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="url"
                        placeholder="Optional poster image URL"
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.84rem',
                        }}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => thumbInputRef.current?.click()}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        Upload Thumb
                      </button>
                      <input
                        ref={thumbInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleThumbChange}
                        style={{ display: 'none' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Column 2: Copy, Mode, Tap Action & Priority */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                      App Mode Target
                    </label>
                    <select
                      value={mode}
                      onChange={(e) => setMode(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.86rem',
                        background: '#fff',
                      }}
                    >
                      <option value="all">Both (Tiffin + Dining)</option>
                      <option value="tiffin">Tiffin Only</option>
                      <option value="dining">Dining Only</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                      Top Address Text Color
                    </label>
                    <select
                      value={headerTheme}
                      onChange={(e) => setHeaderTheme(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.86rem',
                        background: '#fff',
                      }}
                    >
                      <option value="auto">Auto (From Photo/Thumb)</option>
                      <option value="dark">White Text (Dark Media)</option>
                      <option value="light">Dark Text (Bright Media)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                    Optional Headline Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ITEMS AT 50% OFF"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.86rem',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                    Subtitle
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Fresh homestyle meals delivered hot"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.86rem',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                      Tap Action
                    </label>
                    <select
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.86rem',
                        background: '#fff',
                      }}
                    >
                      <option value="none">Display Only</option>
                      <option value="vendor">Open Kitchen / Restaurant</option>
                      <option value="search">Open Search Screen</option>
                    </select>
                  </div>

                  {actionType === 'vendor' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                        Target Kitchen
                      </label>
                      <select
                        value={actionValue}
                        onChange={(e) => setActionValue(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.86rem',
                          background: '#fff',
                        }}
                      >
                        <option value="">-- Select Kitchen --</option>
                        {vendors.map((v) => (
                          <option key={v.id} value={String(v.id)}>
                            {v.restaurant_name || v.name} (#{v.id})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                          Sort #
                        </label>
                        <input
                          type="number"
                          value={sortOrder}
                          onChange={(e) => setSortOrder(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '10px',
                            border: '1px solid var(--border-color)',
                            fontSize: '0.86rem',
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                          Sec
                        </label>
                        <input
                          type="number"
                          min="2"
                          max="60"
                          value={durationSeconds}
                          onChange={(e) => setDurationSeconds(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '10px',
                            border: '1px solid var(--border-color)',
                            fontSize: '0.86rem',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {actionType === 'vendor' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                        Sort Order (0 = First)
                      </label>
                      <input
                        type="number"
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.86rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '4px' }}>
                        Slide Duration (sec)
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="60"
                        value={durationSeconds}
                        onChange={(e) => setDurationSeconds(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.86rem',
                        }}
                      />
                    </div>
                  </div>
                )}

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.86rem', fontWeight: '600' }}>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active (Show immediately in customer app)</span>
                </label>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    height: '44px',
                    justifyContent: 'center',
                    fontSize: '0.92rem',
                    marginTop: '4px',
                  }}
                >
                  <CheckCircle2 size={18} />
                  <span>
                    {isSubmitting
                      ? uploadStatusText || 'Publishing...'
                      : editingId
                        ? 'Save Changes to Hero Slide'
                        : 'Publish to Home Hero Carousel'}
                  </span>
                </button>
              </div>

              {/* Column 3: Live Zomato-Style Customer App Preview */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '8px' }}>
                  Live Home Hero Preview
                </label>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '330px',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, #111827, #374151)',
                    border: '1px solid #cbd5e1',
                    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.14)',
                  }}
                >
                  {activePreviewSrc ? (
                    isPreviewVideo ? (
                      <video
                        key={activePreviewSrc}
                        src={activePreviewSrc}
                        poster={thumbPreviewUrl || thumbnailUrl || undefined}
                        muted
                        loop
                        autoPlay
                        playsInline
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <img
                        src={activePreviewSrc}
                        alt="Hero preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#cbd5e1',
                        padding: '20px',
                        textAlign: 'center',
                      }}
                    >
                      <Clapperboard size={34} style={{ marginBottom: '10px', opacity: 0.7 }} />
                      <div style={{ fontSize: '0.88rem', fontWeight: '700' }}>
                        Upload a photo or video to preview
                      </div>
                    </div>
                  )}

                  {/* Simulated Transparent Top Nav Bar */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      padding: '12px',
                      background:
                        headerTheme === 'light'
                          ? 'linear-gradient(to bottom, rgba(255,255,255,0.45), transparent)'
                          : 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        color: headerTheme === 'light' ? '#111827' : '#ffffff',
                        marginBottom: '10px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.68rem', fontWeight: '700', opacity: 0.9 }}>
                          Delivery Location ▾
                        </div>
                        <div style={{ fontSize: '0.84rem', fontWeight: '800' }}>
                          Kalpana House, Rajkot
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: '800',
                          padding: '4px 10px',
                          borderRadius: '14px',
                          background: mode === 'dining' ? '#e11d48' : '#16a34a',
                          color: '#fff',
                        }}
                      >
                        {mode === 'dining' ? 'Dining' : 'Tiffin'}
                      </span>
                    </div>
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '11px',
                        padding: '8px 10px',
                        fontSize: '0.76rem',
                        color: '#1f2937',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
                      }}
                    >
                      <Search size={13} color="#117a37" />
                      <span>Search 'Punjabi Tiffin'...</span>
                    </div>
                  </div>

                  {/* Bottom Optional Title & Subtitle Overlay */}
                  {(title || subtitle) && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        padding: '28px 14px 18px',
                        background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                        color: '#fff',
                      }}
                    >
                      {title && (
                        <div style={{ fontSize: '1.08rem', fontWeight: '900', lineHeight: 1.15 }}>
                          {title}
                        </div>
                      )}
                      {subtitle && (
                        <div style={{ fontSize: '0.75rem', opacity: 0.9, marginTop: '4px' }}>
                          {subtitle}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Published Hero Slides List */}
      <div className="card-section" style={{ padding: '20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-main)' }}>
              Active & Scheduled Hero Slides ({filteredBanners.length})
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Slides play in ascending Sort Order on the customer Home screen. If none are active, the app falls back to kitchen specials.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {[
              { id: 'all', label: 'All Modes' },
              { id: 'tiffin', label: 'Tiffin' },
              { id: 'dining', label: 'Dining' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setModeFilter(tab.id)}
                className={modeFilter === tab.id ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading hero banners...
          </div>
        ) : filteredBanners.length === 0 ? (
          <div style={{ padding: '44px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No hero banners uploaded yet. Use the form above to upload your first Cloudinary photo or video.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '18px',
            }}
          >
            {filteredBanners.map((banner) => {
              const isVid = banner.media_type === 'video' || looksLikeVideo(banner.media_url);
              const isBusy = busyId === banner.id;
              return (
                <div
                  key={banner.id}
                  style={{
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)',
                    overflow: 'hidden',
                    background: '#fff',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.05)',
                    opacity: banner.is_active ? 1 : 0.72,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', height: '185px', background: '#0f172a' }}>
                    {isVid ? (
                      <video
                        src={banner.media_url}
                        poster={banner.thumbnail_url || undefined}
                        muted
                        loop
                        autoPlay
                        playsInline
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <img
                        src={banner.media_url}
                        alt={banner.title || `Banner ${banner.id}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}

                    <div
                      style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        display: 'flex',
                        gap: '6px',
                      }}
                    >
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '8px',
                          fontSize: '0.7rem',
                          fontWeight: '800',
                          background:
                            banner.mode === 'dining'
                              ? '#e11d48'
                              : banner.mode === 'tiffin'
                                ? '#16a34a'
                                : '#2563eb',
                          color: '#fff',
                          textTransform: 'uppercase',
                        }}
                      >
                        {banner.mode}
                      </span>
                    </div>

                    <div
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '10px',
                        padding: '3px 8px',
                        borderRadius: '8px',
                        fontSize: '0.7rem',
                        fontWeight: '800',
                        background: banner.is_active ? '#dcfce7' : '#fee2e2',
                        color: banner.is_active ? '#166534' : '#991b1b',
                      }}
                    >
                      {banner.is_active ? 'LIVE' : 'PAUSED'}
                    </div>
                  </div>

                  <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--text-main)' }}>
                        {banner.title || `Hero Slide #${banner.id}`}
                      </strong>
                      <span style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                        Order: {banner.sort_order}
                      </span>
                    </div>

                    {banner.subtitle && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {banner.subtitle}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', fontSize: '0.72rem', color: '#475569' }}>
                      <span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '6px' }}>
                        {banner.duration_seconds}s
                      </span>
                    </div>

                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          title="Move earlier"
                          onClick={() => handleAdjustOrder(banner, -1)}
                          style={{ padding: '6px 8px' }}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          title="Move later"
                          onClick={() => handleAdjustOrder(banner, 1)}
                          style={{ padding: '6px 8px' }}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <a
                          href={banner.media_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary"
                          title="Open Cloudinary URL"
                          style={{ padding: '6px 8px', display: 'inline-flex', alignItems: 'center' }}
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(banner)}
                          style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                        >
                          {banner.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                          <span>{banner.is_active ? 'Pause' : 'Live'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          onClick={() => handleEdit(banner)}
                          style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          onClick={() => handleDelete(banner)}
                          style={{
                            padding: '6px 10px',
                            color: '#ef4444',
                            borderColor: '#fca5a5',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
