import { useEffect, useMemo, useState } from 'react';
import { Input, DatePicker, Select, Button, Row, Col, Card, Rate, Empty, Space, message, Spin } from 'antd';
import { apiCall } from './api/api.js';
import styles from './styles/dashboard.module.css'; 
import { useNavigate } from 'react-router-dom';

const { RangePicker } = DatePicker;
const { Search } = Input;

function AuthBar({ token, userEmail, onLogout, navigate }) {
  return (
    <div className={styles['auth-bar']}>
      {token ? (
        <Space>
          <span>Hi, {userEmail}</span>
          <Button onClick={onLogout}>Logout</Button>
        </Space>
      ) : (
        <Space>
          <span>Not Logged IN</span>
          <Button type="primary" onClick={() => navigate('/login')}>
            Login
          </Button>
        </Space>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [q, setQ] = useState('');
  const [bedMin, setBedMin] = useState();
  const [bedMax, setBedMax] = useState();
  const [priceMin, setPriceMin] = useState();
  const [priceMax, setPriceMax] = useState();
  const [dateRange, setDateRange] = useState(null);
  const [ratingOrder, setRatingOrder] = useState(null);
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('q');
  const [imgIdxById, setImgIdxById] = useState({});
  const token = localStorage.getItem('token') || null;
  const userEmail = localStorage.getItem('userEmail') || '';
  const navigate = useNavigate();

  // Fetch listings and bookings on component mount
  const onLogout = async () => {
    try {
      await apiCall('user/auth/logout', 'POST', null, token);
    } catch (e) {
      message.error(e.message);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      localStorage.removeItem('userEmail');
      message.success('Logged out');
      navigate('/');          
    }
  };

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      try {
        const res = await apiCall('listings', 'GET', null, token);
        const data = Array.isArray(res.listings) ? res.listings : res;
        const baseListings = data.listings || data;

        const detailPromises = baseListings.map(async (l) => {
          try {
            const detail = await apiCall(`listings/${l.id}`, 'GET', null, token);
            const full = detail.listing || detail;
            return { ...l, ...full, id: l.id };
          } catch {
            return l; // return listing without details if failed to fetch
          }
        });

        const allWithDetail = await Promise.all(detailPromises);
        const publishedOnly = allWithDetail.filter((item) => item.published);
        setListings(publishedOnly);
      } catch (e) {
        message.error(e.message || 'Failed to load listings');
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const fetchBookings = async () => {
      try {
        const res = await apiCall('bookings', 'GET', null, token);
        setBookings(Array.isArray(res.bookings) ? res.bookings : res);
      } catch (e) {
        message.error(e.message || 'Failed to load bookings');
      }
    };
    fetchBookings();
  }, [token]);

  const handleDateChange = (values) => {
    setDateRange(values);
    if (!values || values.length !== 2) {
      localStorage.removeItem('searchRange');
    }
  };
	
  const prioritySet = useMemo(() => {
    const s = new Set();
    bookings.forEach(b => {
      if (b.status === 'accepted' || b.status === 'pending') s.add(b.listingId);
    });
    return s;
  }, [bookings]);

  const filtered = useMemo(() => {
    let arr = [...listings];

    if (filter === 'q' && q.trim()) {
      const words = q.trim().toLowerCase().split(/\s+/);
      arr = arr.filter(l => {
        const title = (l.title || '').toLowerCase();
        const city  = (l.address?.city || l.city || '').toLowerCase();
        return words.every(w => title.includes(w) || city.includes(w));
      });
    }

    if (filter === 'beds') {
      arr = arr.filter(l => {
        const beds = Number(l.bedrooms ?? l.metadata?.bedrooms ?? 0);
        if (bedMin && beds < bedMin) return false;
        if (bedMax && beds > bedMax) return false;
        return true;
      });
    }

    if (filter === 'price') {
      arr = arr.filter(l => {
        const price = Number(l.price ?? l.metadata?.price ?? 0);
        if (priceMin && price < priceMin) return false;
        if (priceMax && price > priceMax) return false;
        return true;
      });
    }

    if (filter === 'date' && dateRange?.length === 2) {
      const [start, end] = dateRange;
      const s = start.startOf('day').valueOf();
      const e = end.startOf('day').valueOf();

      arr = arr.filter((l) => {
        return (l.availability || []).some((r) => {
          if (!r.start || !r.end) return false;
          const rs = new Date(r.start).getTime();
          const re = new Date(r.end).getTime();
          return rs <= s && re >= e;
        });
      });
    }

    if (filter === 'rating' && ratingOrder) {
      arr.sort((a, b) => {
        const ra = Number(a.rating ?? a.avgRating ?? 0);
        const rb = Number(b.rating ?? b.avgRating ?? 0);
        return ratingOrder === 'desc' ? rb - ra : ra - rb;
      });
      return arr;
    }

    arr.sort((a, b) => {
      const pa = prioritySet.has(a.id) ? 1 : 0;
      const pb = prioritySet.has(b.id) ? 1 : 0;
      if (pa !== pb) return pb - pa;
      return (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' });
    });

    return arr;
  }, [listings, q, bedMin, bedMax, priceMin, priceMax, dateRange, ratingOrder, filter, prioritySet]);

  const reset = () => {
    setQ(''); setBedMin(); setBedMax();
    setPriceMin(); setPriceMax();
    setDateRange(null); setRatingOrder(null);
    localStorage.removeItem('searchRange');
  };

  return (
    <div className={styles['dashboard-container']}>
      <div className={styles['dashboard-header']}>
        <div className={styles['header-main']}>
          <h2 className={styles['dashboard-title']}>AirBrB</h2>
          {token && (
            <Button
              type="primary"
              onClick={() => navigate('/host')}
              className={styles['host-btn']}
            >
              Go to My Hosted Listings
            </Button>
          )}
         <AuthBar
          token={token}
          userEmail={userEmail}
          onLogout={onLogout}
          navigate={navigate}
          /> 
        </div>
      </div>

      <Card className={styles['dashboard-filter']}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Search
            allowClear
            placeholder="Search by title or city"
            value={q}
            onChange={e => setQ(e.target.value)}
            onSearch={() => setFilter('q')}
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
                <Button onClick={() => setFilter('beds')}>Search</Button>
              </Space>
            </Col>
            <Col span={12}>
              <label>Price (min~max)</label>
              <Space>
                <Input type="number" placeholder="min" value={priceMin}
                  onChange={e => setPriceMin(Number(e.target.value))}/>
                <Input type="number" placeholder="max" value={priceMax}
                  onChange={e => setPriceMax(Number(e.target.value))}/>
                <Button onClick={() => setFilter('price')}>Search</Button>
              </Space>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <label>Date range</label>
              <Space>
                <RangePicker onChange={handleDateChange} />
                <Button
                  onClick={() => {
                    if (!dateRange || dateRange.length !== 2) {
                      message.warning('Please select a date range');
                      return;
                    }
                    const [start, end] = dateRange;
                    if (!start || !end) {
                      message.warning('Please select a date range');
                      return;
                    }
                    localStorage.setItem(
                      'searchRange',
                      JSON.stringify({
                        start: start.toISOString(),
                        end: end.toISOString(),
                      })
                    );

                    setFilter('date');
                  }}
                >
                Search
                </Button>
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
                <Button onClick={() => setFilter('rating')}>Search</Button>
              </Space>
            </Col>
          </Row>

          <Button onClick={reset}>Clear filters</Button>
        </Space>
      </Card>

      <div style={{ position: 'relative', minHeight: '200px' }}>
        {loading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: 'rgba(255,255,255,0.7)',
              zIndex: 10,
            }}
          >
            <Spin size="large" tip="Loading listings..." />
          </div>
        )}

        <Row gutter={[16, 16]}>
          {filtered.length === 0 && !loading && (
            <Col span={24}>
              <Empty description="No listings available" />
            </Col>
          )}

          {filtered.map((item) => {
            const reviews = Array.isArray(item.reviews) ? item.reviews : [];
            const avgRating = reviews.length
              ? reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length
              : 0;

            const imgs = [
              item.thumbnail,
              ...(Array.isArray(item.metadata?.images) ? item.metadata.images : []),
            ].filter(Boolean);
            const idx = imgIdxById[item.id] ?? 0;
            const src = imgs[idx] || item.thumbnail || '';

            const prev = (e) => {
              e.stopPropagation();
              if (imgs.length > 1) {
                setImgIdxById((m) => ({
                  ...m,
                  [item.id]: (idx - 1 + imgs.length) % imgs.length,
                }));
              }
            };
            const next = (e) => {
              e.stopPropagation();
              if (imgs.length > 1) {
                setImgIdxById((m) => ({
                  ...m,
                  [item.id]: (idx + 1) % imgs.length,
                }));
              }
            };

            return (
              <Col xs={24} sm={12} md={8} lg={6} key={item.id}>
                <Card
                  className="listing-card"
                  hoverable
                  cover={
                    <div className={styles['listing-cover']}>
                      <img src={src} alt={item.title} className={styles['listing-thumb']} />
                      {imgs.length > 1 && (
                        <>
                          <button className={`${styles['cover-nav']} ${styles['left']}`} onClick={prev}>‹</button>
                          <button className={`${styles['cover-nav']} ${styles['right']}`} onClick={next}>›</button>
                        </>
                      )}
                    </div>
                  }
                  onClick={() => {
                    if (item.id != null) {
                      navigate(`/listing/${item.id}`);
                    } else {
                      message.error('This listing has no valid ID');
                    }
                  }}
                >
                  <Card.Meta title={item.title} description={item.city} />

                  <div className={styles['dashboard-rating']}>
                    {reviews.length ? (
                      <Space>
                        <Rate disabled allowHalf value={avgRating} style={{ fontSize: 14 }} />
                        <span>
                          {avgRating.toFixed(1)} ({reviews.length})
                        </span>
                      </Space>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </div>

                  <div className={styles['dashboard-price']}>${item.price} / night</div>
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>
    </div>
  );
}