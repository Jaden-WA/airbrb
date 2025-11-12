import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Button, Select, message, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { apiCall } from './api/api';
import styles from './styles/listingedit.module.css';

export default function ListingEdit() {
  const { id } = useParams();
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const [images, setImages] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [urlText, setUrlText] = useState('');

  const appendImages = (arr) => {
    const cleaned = arr.map((s) => String(s).trim()).filter(Boolean);
    setImages((prev) => {
      const set = new Set(prev);
      cleaned.forEach((u) => set.add(u));
      const next = Array.from(set);
      if (currentIdx >= next.length) setCurrentIdx(0);
      return next;
    });
  };

  const handleGalleryUpload = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      appendImages([reader.result]);
      message.success(`Added image: ${file.name}`);
    };
    reader.readAsDataURL(file);
    return false;
  };

  const addUrls = () => {
    const parts = urlText.split(/[\n,]/g).map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) return message.info('Paste 1+ URLs (comma/newline separated).');
    appendImages(parts);
    setUrlText('');
    message.success(`Added ${parts.length} image(s)`);
  };

  const removeAt = (idx) => {
    setImages((prev) => {
      const next = prev.slice();
      next.splice(idx, 1);
      if (currentIdx >= next.length) setCurrentIdx(Math.max(0, next.length - 1));
      return next;
    });
  };

  const makeCover = (idx) => {
    setImages((prev) => {
      if (idx === 0) return prev;
      const next = prev.slice();
      const [picked] = next.splice(idx, 1);
      next.unshift(picked); 
      setCurrentIdx(0);
      return next;
    });
    message.success('Set as cover');
  };

  const goPrev = () => images.length && setCurrentIdx((currentIdx - 1 + images.length) % images.length);
  const goNext = () => images.length && setCurrentIdx((currentIdx + 1) % images.length);

  const safeParseBedrooms = (t) => {
    try { const v = JSON.parse(t || '[]'); return Array.isArray(v) ? v : []; }
    catch { return []; }
  };
  const parseAmenities = (t) =>
    (t || '').split(',').map(s => s.trim()).filter(Boolean);

  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem('token');
    async function load() {
      try {
        const res = await apiCall(`listings/${id}`, 'GET', null, token);
        const data = res?.listing || res;
        if (!data) throw new Error('Listing not found');

        const md = data.metadata || {};
        form.setFieldsValue({
          title: data.title || '',
          address: data.address || '',
          price: data.price || 0,
          youtube: md.youtube || '',
          type: md.type || '',
          bathrooms: md.bathrooms ?? 0,
          beds: md.beds ?? 0,
          bedrooms: JSON.stringify(md.bedrooms || []),
          amenities: (md.amenities || []).join(', '),
        });

        const allImages = [data.thumbnail, ...(Array.isArray(md.images) ? md.images : [])].filter(Boolean);
        if (!cancelled) {
          setImages(allImages);
          setCurrentIdx(0);
        }
      } catch (e) {
        message.error(e.message || 'Failed to load listing');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, form]);
  const onSave = async (values) => {
    const token = localStorage.getItem('token');
    if (!token) {
      message.warning('Please login first');
      navigate('/login');
      return;
    }

    if (images.length === 0) {
      message.error('Please upload at least one photo.');
      return;
    }
    const oldAvailability = form.getFieldValue('availability') || [];

    const payload = {
      title: (values.title || '').trim(),
      address: (values.address || '').trim(),
      price: Number(values.price) || 0,
      thumbnail: images[0], 
      availability: oldAvailability.length
        ? oldAvailability
        : [
            {
              start: new Date().toISOString(),
              end: new Date(new Date().getFullYear() + 3, 11, 31).toISOString(),
            },
          ],
      metadata: {
        type: values.type || '',
        bathrooms: Number(values.bathrooms) || 0,
        beds: Number(values.beds) || 0,
        bedrooms: safeParseBedrooms(values.bedrooms),
        amenities: parseAmenities(values.amenities),
        youtube: values.youtube || '',
        images: images.slice(1), 
      },
    };

    if (!payload.title) return message.error('Title is required');
    if (!payload.price) return message.error('Price is required');

    try {
      await apiCall(`listings/${id}`, 'PUT', payload, token);
      message.success('Saved');
      navigate('/host');
    } catch (e) {
      message.error(e.message || 'Save failed');
    }
  };
  const hasGallery = images.length > 0;
  const mainSrc = hasGallery ? images[currentIdx] : '';

  return (
    <div className={styles['form-page']}>
      <h2>Edit Listing #{id}</h2>

      <Form form={form} layout="vertical" onFinish={onSave}>
        <Form.Item label="Listing Title" name="title" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Listing Address" name="address">
          <Input />
        </Form.Item>
        <Form.Item label="Listing Price (per night)" name="price">
          <InputNumber min={0} className={styles['full-width']} />
        </Form.Item>

        <div className={styles['gallery-block']}>
          <div className={styles['gallery-header']}>
            <b>Photo Gallery</b>
            <span className={styles['gh-tip']}> • First gallery image will be used as the cover</span>
          </div>

          <div className={styles['main-view']}>
            {hasGallery ? (
              <>
                <button type="button" className={`${styles['nav-btn']} ${styles.left}`} onClick={goPrev} aria-label="Previous">‹</button>
                <img className={styles['main-image']} src={mainSrc} alt={`gallery-${currentIdx + 1}`} />
                <button type="button" className={`${styles['nav-btn']} ${styles.right}`} onClick={goNext} aria-label="Next">›</button>
              </>
            ) : (
              <div className={`${styles['main-image']} ${styles.placeholder}`}>No gallery images</div>
            )}
          </div>

          <div className={styles.thumbs}>
            {images.map((src, i) => (
              <div
                key={i}
                className={`${styles['thumb-item']} ${i === currentIdx ? styles.active : ''}`}
                onClick={() => setCurrentIdx(i)}
                role="button"
                tabIndex={0}
              >
                {i === 0 && <span className={styles['cover-badge']} title="Cover">★</span>}
                <img src={src} alt={`thumb-${i + 1}`} />
                <div className={styles['thumb-ops']}>
                  {i !== 0 && (
                    <Button size="small" onClick={(e) => { e.stopPropagation(); makeCover(i); }}>
                      Set cover
                    </Button>
                  )}
                  <Button size="small" danger onClick={(e) => { e.stopPropagation(); removeAt(i); }}>
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 8 }}>
            <Upload accept="image/*" multiple showUploadList={false} beforeUpload={handleGalleryUpload}>
              <Button icon={<UploadOutlined />}>Add Photos</Button>
            </Upload>
          </div>

          <div className={styles['url-import']}>
            <Input.TextArea
              rows={3}
              placeholder="Paste image URLs here (comma or newline separated)"
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
            />
            <Button style={{ marginTop: 8 }} onClick={addUrls}>
              Add from URLs
            </Button>
          </div>
        </div>

        <Form.Item label="YouTube Embed URL" name="youtube">
          <Input placeholder="https://www.youtube.com/XXXX" />
        </Form.Item>
        <Form.Item label="Property Type" name="type">
          <Select options={[{ value: 'House' }, { value: 'Apartment' }, { value: 'Studio' }]} />
        </Form.Item>
        <Form.Item label="Number of bathrooms" name="bathrooms">
          <InputNumber min={0} className={styles['full-width']} />
        </Form.Item>
        <Form.Item label="Number of beds (not bedrooms)" name="beds">
          <InputNumber min={0} className={styles['full-width']} />
        </Form.Item>
        <Form.Item label="Bedrooms (JSON)" name="bedrooms">
          <Input.TextArea />
        </Form.Item>
        <Form.Item label="Amenities (comma separated)" name="amenities">
          <Input />
        </Form.Item>
        <Form.Item className={styles['button-row']}>
          <Button type="primary" htmlType="submit">Save</Button>
          <Button onClick={() => navigate('/host')}>Back</Button>
        </Form.Item>
      </Form>
    </div>
  );
}