import { useMemo } from 'react';
import { Button, Card, Space, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';
import './styles/hostedlisting.css';

export default function HostedListing() {
  const navigate = useNavigate();
  const me = localStorage.getItem('userEmail') || '';

  const demo = useMemo(() => ([
    {
      id: 101,
      title: 'Cozy Studio',
      type: 'Studio',
      beds: 1,
      bathrooms: 1,
      price: 95,
      thumbnail: 'https://placehold.co/320x180?text=Studio',
      reviews: 8,
      rating: 4,
      owner: me,
      youtube: ''
    },
    {
      id: 102,
      title: 'Family House',
      type: 'House',
      beds: 4,
      bathrooms: 2,
      price: 220,
      thumbnail: 'https://placehold.co/320x180?text=House',
      reviews: 23,
      rating: 5,
      owner: me,
      youtube: ''
    },
  ]), [me]);

  const ratingSvg = (avg = 0) => (
    <svg width="70" height="14" aria-label={`rating ${avg}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <rect
          key={i}
          x={i * 14}
          y="0"
          width="12"
          height="12"
          rx="2"
          fill={i < Math.round(avg) ? '#f59e0b' : '#e5e7eb'}
        />
      ))}
    </svg>
  );

  return (
    <div className="page">
      <div className="bar">
        <h2>My Hosted Listings</h2>
        <Button type="primary" onClick={() => navigate('/host/new')}>
          Create New
        </Button>
      </div>

      <div className="grid">
        {demo.map(l => (
          <Card
            key={l.id}
            className="card"
            cover={
              l.youtube
                ? <iframe className="thumb" src={l.youtube} title="YouTube" allow="autoplay; encrypted-media" />
                : <img className="thumb" src={l.thumbnail} alt={l.title} />
            }
            actions={[
              <Button type="link" onClick={() => navigate(`/host/${l.id}`)}>Edit</Button>,
              <Button type="link" danger>Delete</Button>,
              <Button>Publish</Button>,
              <Button>Unpublish</Button>,
            ]}
          >
            <Space direction="vertical" size={6}>
              <div className="title">{l.title}</div>
              <div className="meta">
                <Tag>{l.type}</Tag>
                <span>{l.beds} beds · {l.bathrooms} baths</span>
              </div>
              <div className="row">
                {ratingSvg(l.rating)} <span className="reviews">{l.reviews} reviews</span>
              </div>
              <div className="price">${l.price} / night</div>
            </Space>
          </Card>
        ))}
      </div>
    </div>
  );
}