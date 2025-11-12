import { useMemo, useState, useEffect} from 'react';
import { Button, Card, Space, Tag, Modal, message, DatePicker, Spin } from 'antd'; 
import { useNavigate } from 'react-router-dom';
import { apiCall } from './api/api.js';
import './styles/hostedlisting.css';
import ProfitGraph from './ProfitGraph.jsx';

export default function HostedListing() {
  const { RangePicker } = DatePicker;
  const navigate = useNavigate();
  const token = localStorage.getItem('token') || null;
  const me = localStorage.getItem('userEmail') || '';
  const [loading, setLoading] = useState(false);
  const [mine, setMine] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [availabilityRanges, setAvailabilityRanges] = useState([]);
  const [currentRange, setCurrentRange] = useState([]);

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
  const listForUI = useMemo(() => {
    return mine.map((d) => {
      const reviews = Array.isArray(d.reviews) ? d.reviews : [];
      const rating =
        reviews.length > 0
          ? reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length
          : 0;
      const beds = d.metadata?.beds ?? d.metadata?.bedCount ?? 0;
      const bathrooms = d.metadata?.bathrooms ?? 0;
      const type = d.metadata?.type || d.type || 'Unknown';
      return {
        id: d.id,
        title: d.title,
        type,
        beds,
        bathrooms,
        price: d.price ?? 0,
        thumbnail: d.thumbnail,
        youtube: d.metadata?.youtube || d.youtube || '',
        reviewsCount: reviews.length,
        rating,
        published: !!d.published,
      };
    });
  }, [mine]);

  useEffect(() => {
    let cancelled = false;
    async function loadMine() {
      try {
        setLoading(true);
        const meta = await apiCall('listings', 'GET', null, token);
        const metas = Array.isArray(meta?.listings) ? meta.listings : [];

        const detailPromises = metas.map((m) =>
          apiCall(`listings/${m.id}`, 'GET', null, token)
            .then((res) => {
              const raw = res?.listing || res || {};
              return { ...raw, id: m.id };   
            })
            .catch(() => null)
        );

        const details = (await Promise.all(detailPromises))
          .filter(Boolean)
          .filter((d) => d.owner === me);   

        if (!cancelled) setMine(details);
      } catch (e) {
        message.error(e.message || 'Failed to load listings');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMine();
    return () => { cancelled = true; };
  }, [me, token]);

  const onDelete = (id) => {
    Modal.confirm({
      title: 'Delete this listing?',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await apiCall(`listings/${id}`, 'DELETE', null, token);
          setMine((prev) => prev.filter((x) => x.id !== id));
          message.success('Deleted');
        } catch (e) {
          message.error(e.message || 'Delete failed');
        }
      },
    });
  };

  const onPublish = async (id, ranges) => {
    try {
      let availability = Array.isArray(ranges) ? ranges : [];

      if (availability.length === 0) {
        const now = new Date();
        availability = [
          {
            start: now.toISOString(),
            end: new Date(now.getFullYear() + 3, 11, 31).toISOString(),
          },
        ];
      }

      await apiCall(
        `listings/publish/${id}`,
        'PUT',
        { availability },
        token
      );
      setMine((prev) =>
        prev.map((x) =>
          (x.id ?? x.listingId ?? x._id) === id
            ? { ...x, published: true, availability }
            : x
        )
      );

      message.success('Listing published successfully');
    } catch (e) {
      message.error(e.message || 'Publish failed');
    }
  };

  const onUnpublish = async (id) => {
    try {
      await apiCall(`listings/unpublish/${id}`, 'PUT', {}, token);
      setMine((prev) =>
        prev.map((x) =>
          (x.id ?? x.listingId ?? x._id) === id ? { ...x, published: false } : x
        )
      );
      message.success('Unpublished');
    } catch (e) {
      message.error(e.message || 'Unpublish failed');
    }
  };

  return (
    <div className="page">
      <div className="bar">
        <Button onClick={() => navigate('/')}>&larr; Back</Button>
        <h2>My Hosted Listings</h2>
        <Button
          type="default"
          onClick={() => navigate('/profit-graph')}
          style={{ marginBottom: 16 }}
        >
          View profit chart (last 30 days)
        </Button>
        <Button type="primary" onClick={() => navigate('/host/new')}>Create New</Button>
      </div>

      <div className="grid" style={{ position: 'relative' }}>
        {loading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255,255,255,0.7)',
              zIndex: 10,
            }}
          >
            <Spin size="large" tip="Loading your listings..." />
          </div>
        )}

        {listForUI.map((l) => (
          <Card
            key={l.id}
            className="card"
            loading={loading} 
            cover={
              l.youtube ? (
                <iframe
                  className="thumb"
                  src={l.youtube}
                  title="YouTube"
                  allow="autoplay; encrypted-media"
                />
              ) : (
                <img className="thumb" src={l.thumbnail} alt={l.title} />
              )
            }
            actions={[
              <Button
                type="link"
                onClick={() => {
                  if (l.id != null) {
                    navigate(`/host/${l.id}`);
                  } else {
                    message.error('This listing has no valid ID');
                  }
                }}
                key="edit"
              >
                Edit
              </Button>,
              <Button type="link" danger onClick={() => onDelete(l.id)} key="del">
                Delete
              </Button>,
              l.published ? (
                <Button onClick={() => onUnpublish(l.id)} key="unpub">
                  Unpublish
                </Button>
              ) : (
                <Button
                  type="primary"
                  onClick={() => {
                    setSelectedListing(l);
                    setShowModal(true);
                    setAvailabilityRanges([]);
                    setCurrentRange([]);
                  }}
                  key="pub"
                >
                  Publish
                </Button>
              ),
            ]}
          >
            <Space direction="vertical" size={6}>
              <div className="title">{l.title}</div>
              <div className="meta">
                <Tag>{l.type}</Tag>
                <span>
                  {l.beds} beds · {l.bathrooms} baths
                </span>
              </div>
              <div className="row">
                {ratingSvg(l.rating)}
                <span className="reviews">{l.reviewsCount} reviews</span>
              </div>
              <div className="price">
                ${l.price} / night{' '}
                {l.published ? <Tag color="green">LIVE</Tag> : <Tag>draft</Tag>}
                <Button size="small" onClick={() => navigate(`/host/${l.id}/bookings`)}>
                  Manage bookings
                </Button>
              </div>
            </Space>
          </Card>
        ))}

        <Modal
          title="Set Availability before publishing"
          open={showModal}
          onCancel={() => {
            setShowModal(false);
            setSelectedListing(null);
            setAvailabilityRanges([]);
            setCurrentRange([]);
          }}
          onOk={async () => {
            if (!selectedListing) return;
            if (availabilityRanges.length === 0) {
              message.warning('Please add at least one availability range');
              return;
            }
            try {
              await onPublish(selectedListing.id, availabilityRanges);
              setShowModal(false);
              setSelectedListing(null);
            } catch (e) {
              message.error(e.message || 'Failed to publish');
            }
          }}
        >
          <Space direction="vertical">
            <Space>
              <RangePicker value={currentRange} onChange={(values) => setCurrentRange(values || [])} />
              <Button
                onClick={() => {
                  if (!currentRange || currentRange.length !== 2) {
                    message.warning('Please select start and end dates');
                    return;
                  }
                  const [start, end] = currentRange;
                  const newRange = {
                    start: start.toISOString(),
                    end: end.toISOString(),
                  };
                  setAvailabilityRanges((prev) => [...prev, newRange]);
                  setCurrentRange([]);
                }}
              >
                Add Range
              </Button>
            </Space>

            {availabilityRanges.length > 0 && (
              <ul>
                {availabilityRanges.map((r, i) => (
                  <li key={i}>
                    {r.start.split('T')[0]} → {r.end.split('T')[0]}
                  </li>
                ))}
              </ul>
            )}
          </Space>
        </Modal>
      </div>
    </div>
  );
}