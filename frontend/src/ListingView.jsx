import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Space, Tag, Rate, Spin, Button, message, DatePicker } from 'antd';
import { apiCall } from './api/api';

export default function ListingView() {
  const { RangePicker } = DatePicker;
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
	const [bookings, setBookings] = useState([]);
	const [bookingRange, setBookingRange] = useState(null);
	const [bookingLoading, setBookingLoading] = useState(false);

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


  const priceText = useMemo(() => {
    if (!detail?.price) return '';
    const nightly = Number(detail.price) || 0;
    try {
      const raw = localStorage.getItem('searchRange');
      if (raw) {
        const { start, end } = JSON.parse(raw);
        if (start && end) {
          const s = new Date(start);
          const e = new Date(end);
          const oneDay = 24 * 60 * 60 * 1000;
          const nights = Math.round((e - s) / oneDay);
          if (nights > 0) {
            const total = nightly * nights;
            return `$${total} total (${nights} night${nights > 1 ? 's' : ''})`;
          }
        }
      }
    } catch (e) {}
    return `$${nightly} / night`;
  }, [detail]);

  const handleBook = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      message.warning('Please login first');
      navigate('/login');
      return;
    }

    let startDate, endDate;
    if (bookingRange?.length === 2) {
      [startDate, endDate] = bookingRange;
      startDate = new Date(startDate);
      endDate = new Date(endDate);
    } else {
      try {
        const raw = localStorage.getItem('searchRange');
        if (raw) {
          const { start, end } = JSON.parse(raw);
          startDate = new Date(start);
          endDate = new Date(end);
        }
      } catch {}
    }

    if (!startDate || !endDate) {
      message.warning('Please select or search with valid dates first');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    if (startDate < today) {
      message.error('Start date cannot be in the past');
      return;
    }
    if (endDate <= startDate) {
      message.error('End date must be after start date');
      return;
    }

    const oneDay = 24 * 60 * 60 * 1000;
    const nights = Math.round((endDate - startDate) / oneDay);
    const nightlyPrice = Number(detail.price) || 0;
    const totalPrice = nightlyPrice * nights;
    if (!nights || totalPrice <= 0) {
      message.error('Invalid booking range or total price');
      return;
    }

    try {
      setBookingLoading(true);
      await apiCall(
        `bookings/new/${id}`,
        'POST',
        {
          dateRange: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
          },
          totalPrice,
        },
        token
      );
      message.success(`Booking created! Total: $${totalPrice}`);
      setBookingRange([]);
    } catch (e) {
      message.error(e.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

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
              {priceText && (
                <div style={{ fontSize: 18, fontWeight: 600 }}>{priceText}</div>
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
              {Array.isArray(md.bedrooms) ? md.bedrooms.length : md.bedrooms ?? '-'}
            </span>
            <span>Beds: {md.beds ?? '-'}</span>
            <span>Bathrooms: {md.bathrooms ?? '-'}</span>
          </Space>

          {Array.isArray(md.amenities) && md.amenities.length > 0 && (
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
				{localStorage.getItem('token') && (
				<div style={{ marginTop: 24 }}>
					<h3>Make a booking</h3>
					<Space>
						<RangePicker
							value={bookingRange}
							onChange={(values) => setBookingRange(values || [])}
						/>
						<Button
							type="primary"
							loading={bookingLoading}
							onClick={handleBook}
						>
							Book
						</Button>
					</Space>
				</div>
			)}
      </Card>
    </div>
  );
}