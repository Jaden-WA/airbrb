import React, { useEffect, useMemo, useState } from 'react';
import { Input, DatePicker, Select, Button, Row, Col, Card, Rate, Empty, Space, message } from 'antd';
import { apiCall } from './api/api.js';
import './styles/dashboard.css';

const { RangePicker } = DatePicker;
const { Search } = Input;

export default function Dashboard() {
  const [q, setQ] = useState('');
  const [bedMin, setBedMin] = useState();
  const [bedMax, setBedMax] = useState();
  const [priceMin, setPriceMin] = useState();
  const [priceMax, setPriceMax] = useState();
  const [dateRange, setDateRange] = useState(null);
  const [ratingOrder, setRatingOrder] = useState(null);

  const demo = Array.from({ length: 8 }).map((_, i) => ({
    id: i + 1,
    title: `Demo Listing #${i + 1}`,
    city: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'][i % 4],
    price: 120 + i * 10,
    rating: (i % 5) + 0.5,
    reviews: 12 + i,
    thumbnail: 'https://via.placeholder.com/320x160?text=AirBrB',
  }));

  const reset = () => {
    setQ(''); setBedMin(); setBedMax();
    setPriceMin(); setPriceMax();
    setDateRange(null); setRatingOrder(null);
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">Explore stays</h2>

      <Card className="dashboard-filter">
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Search
            allowClear
            placeholder="Search by title or city"
            value={q}
            onChange={e => setQ(e.target.value)}
            onSearch={() => {}}
            enterButton="Search"
          />

          <Row gutter={12}>
            <Col span={12}>
              <label>Bedrooms (min~max)</label>
              <Space>
                <Input type="number" placeholder="min" value={bedMin}
                       onChange={e => setBedMin(Number(e.target.value))}/>
                <Input type="number" placeholder="max" value={bedMax}
                       onChange={e => setBedMax(Number(e.target.value))}/>
                <Button onClick={() => {}}>Search</Button>
              </Space>
            </Col>
            <Col span={12}>
              <label>Price (min~max)</label>
              <Space>
                <Input type="number" placeholder="min" value={priceMin}
                       onChange={e => setPriceMin(Number(e.target.value))}/>
                <Input type="number" placeholder="max" value={priceMax}
                       onChange={e => setPriceMax(Number(e.target.value))}/>
                <Button onClick={() => {}}>Search</Button>
              </Space>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <label>Date range</label>
              <Space>
                <RangePicker onChange={setDateRange} />
                <Button onClick={() => {}}>Search</Button>
              </Space>
            </Col>
            <Col span={12}>
              <label>Review rating order</label>
              <Space>
                <Select
                  allowClear
                  placeholder="Pick order"
                  style={{ width: 200 }}
                  value={ratingOrder}
                  onChange={v => setRatingOrder(v || null)}
                  options={[
                    { value: 'desc', label: 'Highest → Lowest' },
                    { value: 'asc',  label: 'Lowest  → Highest' },
                  ]}
                />
                <Button onClick={() => {}}>Search</Button>
              </Space>
            </Col>
          </Row>

          <Button onClick={reset}>Clear filters</Button>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        {demo.length === 0 && (
          <Col span={24}><Empty description="No listings available" /></Col>
        )}
        {demo.map(item => (
          <Col xs={24} sm={12} md={8} lg={6} key={item.id}>
            <Card
              hoverable
              cover={
                <div className="dashboard-cover">
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="dashboard-img"
                  />
                </div>
              }
              onClick={() => window.location.assign(`/listing/${item.id}`)}
            >
              <Card.Meta title={item.title} description={item.city} />
              <div className="dashboard-rating">
                <Space>
                  <Rate disabled allowHalf value={Number(item.rating)} />
                  <span>({item.reviews})</span>
                </Space>
              </div>
              <div className="dashboard-price">
                ${item.price} / night
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}