import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Space, Tag, Rate, Spin, Button, message } from 'antd';
import { apiCall } from './api/api';

export default function ListingView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token') || null;

        const res = await apiCall(`listings/${id}`, 'GET', null, token);
        const data = res?.listing || res;

        if (!data) throw new Error('Listing not found');
        if (!cancelled) setDetail(data);
      } catch (e) {
        if (!cancelled) {
          message.error(e.message || 'Failed to load listing');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading || !detail) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <Spin />
      </div>
    );
  }

  const md = detail.metadata || {};
  const reviews = Array.isArray(detail.reviews) ? detail.reviews : [];
	const avgRating =
		reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length || 0;

  const addressText = detail.address || '';

  return (
    <div style={{ maxWidth: 960, margin: '24px auto' }}>
      <Button onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        ← Back
      </Button>

      <Card>
        <Space
          direction="vertical"
          size="middle"
          style={{ width: '100%' }}
        >
          <Space
            align="baseline"
            style={{ justifyContent: 'space-between', width: '100%' }}
          >
            <div>
              <h2 style={{ marginBottom: 4 }}>{detail.title}</h2>
              <div style={{ color: '#666' }}>
                {addressText || 'Address not provided'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {detail.price != null && (
                <div
                  style={{ fontSize: 18, fontWeight: 600 }}
                >{`$${detail.price} / night`}</div>
              )}
              {md.type && <Tag color="blue">{md.type}</Tag>}
            </div>
          </Space>

          {detail.thumbnail && (
            <div>
              <img
                src={detail.thumbnail}
                alt={detail.title}
                style={{
                  width: '100%',
                  maxHeight: 360,
                  objectFit: 'cover',
                  borderRadius: 8,
                }}
              />
            </div>
          )}

          <Space size="large" wrap>
            <span>
              Bedrooms:{' '}
              {Array.isArray(md.bedrooms)
                ? md.bedrooms.length
                : md.bedrooms ?? '-'}
            </span>
            <span>Beds: {md.beds ?? '-'}</span>
            <span>Bathrooms: {md.bathrooms ?? '-'}</span>
          </Space>

          {md.amenities.length > 0 && (
            <div>
              <div
                style={{ fontWeight: 500, marginBottom: 4 }}
              >
                Amenities
              </div>
              <Space wrap>
                {md.amenities.map((a, i) => (
                  <Tag key={i}>{a}</Tag>
                ))}
              </Space>
            </div>
          )}

          {reviews.length > 0 && (
            <div>
              <Rate disabled allowHalf value={avgRating} />
              <span style={{ marginLeft: 8 }}>
                {avgRating.toFixed(1)} · {reviews.length} reviews
              </span>
            </div>
          )}
        </Space>
      </Card>
    </div>
  );
}