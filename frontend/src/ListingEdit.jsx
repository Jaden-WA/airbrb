import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Button, Select, message, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { apiCall } from './api/api';

export default function ListingEdit() {
  const { id } = useParams();
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [preview, setPreview] = useState('');

    const handleUpload = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      form.setFieldsValue({ thumbnail: base64 });
      setPreview(base64);
      message.success('Thumbnail attached');
    };
    reader.readAsDataURL(file);
    return false;
  };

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
          thumbnail: data.thumbnail || '',
          youtube: md.youtube || '',
          type: md.type || '',
          bathrooms: md.bathrooms ?? 0,
          beds: md.beds ?? 0,
          bedrooms: JSON.stringify(md.bedrooms || []),
          amenities: (md.amenities || []).join(', '),
        });
        if (!cancelled) setPreview(data.thumbnail || '');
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

  const oldAvailability = form.getFieldValue('availability') || [];

  const payload = {
    title: (values.title || '').trim(),
    address: (values.address || '').trim(),
    price: Number(values.price) || 0,
    thumbnail: values.thumbnail || '',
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
      images: [],
    },
  };
  
    if (!payload.title) {
      message.error('Title is required');
      return;
    }
    if (!payload.price) {
      message.error('Price is required');
      return;
    }

    try {
      await apiCall(`listings/${id}`, 'PUT', payload, token);
      message.success('Saved');
      navigate('/host');
    } catch (e) {
      message.error(e.message || 'Save failed');
    }
  };
  const currentThumb = preview || form.getFieldValue('thumbnail') || '';

  return (
    <div className="form-page">
      <h2>Edit Listing #{id}</h2>

      <Form form={form} layout="vertical" onFinish={onSave}>
        <Form.Item label="Listing Title" name="title" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Listing Address" name="address">
          <Input />
        </Form.Item>
        <Form.Item label="Listing Price (per night)" name="price">
          <InputNumber min={0} className="full-width" />
        </Form.Item>
        <Form.Item label="Upload Thumbnail">
          <div className="thumb-uploader">
            <Upload
              accept="image/*"
              showUploadList={false}
              beforeUpload={handleUpload}
            >
              <Button icon={<UploadOutlined />}>Select Image</Button>
            </Upload>
            <div className="thumb-url-hint">or paste a URL below</div>
          </div>
        </Form.Item>
        <Form.Item label="Thumbnail URL" name="thumbnail">
          <Input
            placeholder="http(s):// or data:image/..."
            onChange={() => setPreview('')}
          />
        </Form.Item>
        {currentThumb && (
          <div className="thumb-preview-wrap">
            <img className="thumb-preview" src={currentThumb} alt="Thumbnail preview" />
          </div>
        )}
        <Form.Item label="YouTube Embed URL" name="youtube">
          <Input placeholder="https://www.youtube.com/XXXX" />
        </Form.Item>
        <Form.Item label="Property Type" name="type">
          <Select options={[{ value: 'House' }, { value: 'Apartment' }, { value: 'Studio' }]} />
        </Form.Item>
        <Form.Item label="Number of bathrooms" name="bathrooms">
          <InputNumber min={0} className="full-width" />
        </Form.Item>
        <Form.Item label="Number of beds (not bedrooms)" name="beds">
          <InputNumber min={0} className="full-width" />
        </Form.Item>
        <Form.Item label="Bedrooms (JSON)" name="bedrooms">
          <Input.TextArea />
        </Form.Item>
        <Form.Item label="Amenities (comma separated)" name="amenities">
          <Input />
        </Form.Item>
        <Form.Item className="button-row">
          <Button type="primary" htmlType="submit">Save</Button>
          <Button onClick={() => navigate('/host')}>Back</Button>
        </Form.Item>
      </Form>
    </div>
  );
}