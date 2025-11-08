import { useState } from 'react';
import { Form, Input, InputNumber, Button, Select, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import './styles/listingcreate.css';
import { apiCall } from './api/api';

export default function ListingCreate() {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(''); 
  const [submitting, setSubmitting] = useState(false);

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
    try {
      const v = JSON.parse(t || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  const parseAmenities = (t) =>
    (t || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const onSubmit = async (values) => {
    const token = localStorage.getItem('token'); 
    if (!token) {
      message.warning('Please login first');
      navigate('/login');
      return;
    }

  const now = new Date();
  const payload = {
    title: (values.title || '').trim(),
    address: (values.address || '').trim(),
    price: Number(values.price) || 0,
    thumbnail: values.thumbnail || '',
    availability: [
      {
        start: now.toISOString(),
        end: new Date(now.getFullYear() + 3, 11, 31).toISOString(),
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

    if (!payload.title)   return message.error('Title is required');
    if (!payload.price)   return message.error('Price is required');

    try {
      setSubmitting(true);
      await apiCall('listings/new', 'POST', payload, token);
      message.success('Listing created');
      navigate('/host');  
    } catch (e) {
      message.error(e.message || 'Create failed');
    } finally {
      setSubmitting(false);
    }
  };

  const currentThumb = preview || form.getFieldValue('thumbnail') || '';
  return (
    <div className="form-page">
      <h2>Create Listing</h2>
      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <Form.Item label="Listing Title" name="title" rules={[{ required: true }]}>
          <Input />
        </Form.Item>

        <Form.Item label="Listing Address" name="address">
          <Input />
        </Form.Item>

        <Form.Item label="Listing Price (per night)" name="price" rules={[{ required: true }]}>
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
          <Input placeholder="http(s):// or data:image/..." onChange={(e) => setPreview('')} />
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

        <Form.Item label="Bedrooms" name="bedrooms">
          <Input.TextArea placeholder='e.g. [{"name":"Room1","beds":2}]' />
        </Form.Item>

        <Form.Item label="Amenities (comma separated)" name="amenities">
          <Input placeholder="Wifi, Washer, Parking..." />
        </Form.Item>

        <Form.Item className="button-row">
          <Button type="primary" htmlType="submit">Create</Button>
          <Button onClick={() => navigate('/host')}>Cancel</Button>
        </Form.Item>
      </Form>
    </div>
  );
}