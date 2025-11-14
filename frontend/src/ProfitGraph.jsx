import React, { useEffect, useState } from 'react';
import { Line } from '@ant-design/charts';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Spin } from 'antd';
import { apiCall } from './api/api.js';

export default function ProfitGraph() {
  const navigate = useNavigate();
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const me = localStorage.getItem('userEmail') || '';

    if (!token || !me) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);

        const listingsRes = await apiCall('listings', 'GET', null, token);
        const metas = Array.isArray(listingsRes.listings)
          ? listingsRes.listings
          : [];
        const myListingIds = new Set(
          metas.filter((l) => l.owner === me).map((l) => String(l.id))
        );
        if (myListingIds.size === 0) {
          buildZeroData();
          return;
        }

        const bookingsRes = await apiCall('bookings', 'GET', null, token);
        const bookings = Array.isArray(bookingsRes.bookings)
          ? bookingsRes.bookings
          : [];

        const ONE_DAY = 24 * 60 * 60 * 1000;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const profits = Array.from({ length: 31 }, () => 0);

        bookings.forEach((b) => {
          if (b.status !== 'accepted') return;
          if (!myListingIds.has(String(b.listingId))) return;

          const range = b.dateRange;
          if (!range?.start || !range?.end) return;

          const start = new Date(range.start);
          const end = new Date(range.end);
          if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return;

          start.setHours(0, 0, 0, 0);
          end.setHours(0, 0, 0, 0);

          const nights = Math.round((end - start) / ONE_DAY);
          const total =
            typeof b.totalPrice === 'number' ? b.totalPrice : 0;
          if (nights <= 0 || total <= 0) return;

          const perNight = total / nights;

          for (let i = 0; i < nights; i++) {
            const d = new Date(start.getTime() + i * ONE_DAY);
            const diff = Math.floor((today - d) / ONE_DAY); 
            if (diff >= 0 && diff <= 30) {
              profits[diff] += perNight;
            }
          }
        });
        const data = [];
        for (let dayAgo = 30; dayAgo >= 0; dayAgo--) {
          data.push({
            day: String(dayAgo), 
            value: Number(profits[dayAgo].toFixed(2)),
          });
        }

        setChartData(data);
      } catch (err) {
        console.error(err);
        buildZeroData();
      } finally {
        setLoading(false);
      }
    };

    const buildZeroData = () => {
      const zero = [];
      for (let dayAgo = 30; dayAgo >= 0; dayAgo--) {
        zero.push({ day: String(dayAgo), value: 0 });
      }
      setChartData(zero);
    };

    fetchData();
  }, []);

  const config = {
    data: chartData,
    xField: 'day',
    yField: 'value',
    autoFit: true,
    height: 320,
    padding: 'auto',

    xAxis: {
      title: { text: 'Days ago (30 → 0)' },
      label: {
        autoHide: true,   
        autoRotate: false,
        style: { fontSize: 10 },
      },
    },
    yAxis: {
      title: { text: 'Profit ($)' },
    },

    point: {
      size: 5,
      shape: 'diamond',
      style: {
        fill: 'white',
        stroke: '#2593fc',
        lineWidth: 2,
      },
    },
    smooth: true,
  };

  return (
    <div style={{ maxWidth: 900, margin: '32px auto' }}>
      <Button
        onClick={() => navigate('/host')}
        style={{ marginBottom: 16 }}
      >
        ← Back to hosted listings
      </Button>

      <h2>Profit in the last 30 days</h2>
      <p style={{ color: '#666', marginBottom: 16 }}>
        Showing income per day across all listings you host.
      </p>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>
      ) : (
        <Line {...config} />
      )}
    </div>
  );
}