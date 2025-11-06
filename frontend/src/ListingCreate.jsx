import { useState } from 'react';
import { Form, Input, InputNumber, Button, Select, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import './styles/listingcreate.css';

export default function ListingCreate() {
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

  const onSubmit = (values) => {
    console.log('Create payload:', values);
    navigate('/host');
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