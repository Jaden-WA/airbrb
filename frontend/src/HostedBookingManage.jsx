import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Table, Button, Tag, Space, Statistic, message, Spin } from 'antd';
import { apiCall } from './api/api.js';

export default function HostedBookingManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [loading, setLoading] = useState(true);
  const [listing, setListing] = useState(null);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [listingRes, bookingRes] = await Promise.all([
          apiCall(`listings/${id}`, 'GET', null, token),
          apiCall('bookings', 'GET', null, token),
        ]);
        const l = listingRes.listing || listingRes;
        const all = bookingRes.bookings || [];
        const mine = all.filter(
          (b) => String(b.listingId) === String(id)
        );

        setListing(l);
        setBookings(mine);
      } catch (e) {
        message.error(e.message || 'Failed to load booking data');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, token]);

  // update booking status
  const handleUpdateStatus = async (bookingId, action) => {
    try {
      const path =
        action === 'accept'
          ? `bookings/accept/${bookingId}`
          : `bookings/decline/${bookingId}`;

      await apiCall(path, 'PUT', null, token);

      message.success(
        action === 'accept'
          ? 'Booking request accepted'
          : 'Booking request declined'
      );

      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: action === 'accept' ? 'accepted' : 'declined' }
            : booking
        )
      );
    } catch (e) {
      message.error(e.message || 'Failed to update booking status');
    }
  };

  // calculate online days, booked days and profit
  const { onlineDays, bookedDaysThisYear, profitThisYear } = useMemo(() => {
    if (!listing) { return { onlineDays: 0, bookedDaysThisYear: 0, profitThisYear: 0}; }

    const now = new Date();
    const thisYear = now.getFullYear();

    const onlineFrom = new Date(listing.postedOn);

    let onlineDays = 0;
    if (onlineFrom && !Number.isNaN(onlineFrom.getTime())) {
      const diff = now - onlineFrom;
      onlineDays = Math.max(1, Math.round(diff / (24 * 60 * 60 * 1000)));
    }

    let bookedDays = 0;
    let profit = 0;

    bookings.forEach((b) => {
      if (b.status !== 'accepted') return;

      const range = b.dateRange || {};
      const start = range.start ? new Date(range.start) : null;
      const end = range.end ? new Date(range.end) : null;

      const yearStart = new Date(thisYear, 0, 1);
      const yearEnd = new Date(thisYear + 1, 0, 1);

      const s = start < yearStart ? yearStart : start;
      const e = end > yearEnd ? yearEnd : end;
      const diffDays = (e - s) / (24 * 60 * 60 * 1000);

      if (diffDays > 0) {
        bookedDays += diffDays;
        if (typeof b.totalPrice === 'number') {
          profit += b.totalPrice;
        }
      }
    });

    return {
      onlineDays,
      bookedDaysThisYear: bookedDays,
      profitThisYear: profit,
    };
  }, [listing, bookings]);

  const columns = [
    {
      title: 'Guest',
      key: 'guest',
      render: (_, b) => b.owner || 'N/A',
    },
    {
      title: 'Date range',
      key: 'range',
      render: (_, b) => {
        const r = b.dateRange || {};
        const s = r.start ? new Date(r.start).toLocaleDateString() : '-';
        const e = r.end ? new Date(r.end).toLocaleDateString() : '-';
        return `${s} - ${e}`;
      },
    },
    {
      title: 'Total price',
      dataIndex: 'totalPrice',
      key: 'totalPrice',
      render: (v) => (v != null ? `$${v}` : '-'),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'default';
        if (status === 'accepted') color = 'green';
        else if (status === 'pending') color = 'gold';
        else if (status === 'declined') color = 'red';
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, b) => {
        if (b.status !== 'pending') return null;
        return (
          <Space>
            <Button type="primary" size="small" onClick={() => handleUpdateStatus(b.id, 'accept')} >
              Accept
            </Button>
            <Button danger size="small" onClick={() => handleUpdateStatus(b.id, 'decline')} >
              Decline
            </Button>
          </Space>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <Spin />
      </div>
    );
  }

  if (!listing) {
    return (
      <div style={{ padding: 40 }}>
        <Button onClick={() => navigate('/host')}>
          ← Back to hosted listings
        </Button>
        <p>Listing not found or you do not have access.</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '24px auto' }}>
      <Button onClick={() => navigate('/host')} style={{ marginBottom: 16 }}>
        ← Back to hosted listings
      </Button>

      <Card style={{ marginBottom: 24 }}>
        <h2 style={{ marginBottom: 8 }}>
          Manage bookings - {listing.title}
        </h2>
        <Space size="large">
          <Statistic title="Days online" value={onlineDays} />
          <Statistic title="Booked days this year" value={bookedDaysThisYear} />
          <Statistic title="Profit this year" prefix="$" value={profitThisYear} precision={2} />
        </Space>
      </Card>

      <Card>
        <h3 style={{ marginBottom: 16 }}>Booking requests & history</h3>
        <Table
          rowKey="id"
          dataSource={bookings}
          columns={columns}
          pagination={false}
        />
      </Card>
    </div>
  );
}