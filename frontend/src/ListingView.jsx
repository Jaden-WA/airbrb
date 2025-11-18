import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Space, Tag, Rate, Spin, Button, message, DatePicker, Input } from 'antd';
import { apiCall } from './api/api';
import styles from './styles/listingview.module.css';

export default function ListingView() {
  const { RangePicker } = DatePicker;
  const { id } = useParams();
  const navigate = useNavigate();
  // basic listing detail
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  // booking related states
  const [bookingRange, setBookingRange] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);

  // my bookings for this listing
  const [myBookings, setMyBookings] = useState([]);
  const [bookingStatusLoading, setBookingStatusLoading] = useState(false);

  // review related states
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const [imgIdx, setImgIdx] = useState(0);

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

  const handleReviewSubmit = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      message.error('Please login first');
      return;
    }
    if (!reviewRating || reviewRating <= 0) {
      message.warning('Please provide a rating');
      return;
    }
    const accepted = myBookings.filter(
      (b) => b.status === 'accepted'
    );
    if (accepted.length === 0) {
      message.warning('You can only review after having an accepted booking');
      return;
    } 

    const bookingId = accepted[0].id;
    try {
      setReviewLoading(true);
      await apiCall(
        `listings/${id}/review/${bookingId}`,
        'PUT',
        {
          review: {
            user: localStorage.getItem('userEmail'),
            rating: reviewRating,
            comment: reviewComment.trim(),
            postedAt: new Date().toISOString(),
          },
        },
        token
      );
      message.success('Review submitted');
      setReviewRating(0);
      setReviewComment('');
      const res = await apiCall(`listings/${id}`, 'GET', null, token);
      const data = res?.listing || res;
      setDetail(data);
    } catch (e) {
      message.error(e.message || 'Failed to submit review');
    } finally {
      setReviewLoading(false);
    }
  };
  
  const m = detail?.metadata || {};
  const imgs = useMemo(
    () => [detail?.thumbnail, ...(Array.isArray(m.images) ? m.images : [])].filter(Boolean),
    [detail, m]
  );

  useEffect(() => { setImgIdx(0); }, [imgs.length]);

  const prevImg = () => imgs.length && setImgIdx((i) => (i - 1 + imgs.length) % imgs.length);
  const nextImg = () => imgs.length && setImgIdx((i) => (i + 1) % imgs.length);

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
    } catch (_err) {
      message.error(_err);
    }
    return `$${nightly} / night`;
  }, [detail]);

  const availabilityRanges = useMemo(() => {
    if (!detail) return [];
    const src =
      Array.isArray(detail.availability)
        ? detail.availability
        : Array.isArray(detail.metadata?.availability)
          ? detail.metadata.availability
          : [];

    return src
      .map((r) => {
        const start = new Date(r.start);
        const end = new Date(r.end);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          return null;
        }
        return { start, end };
      })
      .filter((r) => r && r.end > r.start)
      .sort((a, b) => a.start - b.start);
  }, [detail]);

  const disabledDate = (current) => {
    if (!current || availabilityRanges.length === 0) return false; 
    const d = current.startOf('day').toDate();
    return !availabilityRanges.some(
      (r) => d >= stripTime(r.start) && d <= stripTime(r.end)
    );
  };

  function stripTime(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }

  const handleBook = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      message.warning('Please login first');
      navigate('/login');
      return;
    }

    if (!bookingRange || bookingRange.length !== 2) {
      message.warning('Please select a valid start and end date');
      return;
    }

    let [startDate, endDate] = bookingRange;
    startDate = stripTime(startDate.toDate ? startDate.toDate() : startDate);
    endDate = stripTime(endDate.toDate ? endDate.toDate() : endDate);

    const today = stripTime(new Date());
    if (startDate < today) {
      message.error('Start date cannot be in the past');
      return;
    }
    if (endDate <= startDate) {
      message.error('End date must be after start date');
      return;
    }

    const allowed = availabilityRanges.some(
      (r) => startDate >= stripTime(r.start) && endDate <= stripTime(r.end)
    );
    if (!allowed && availabilityRanges.length > 0) {
      message.error('Selected dates are not within available ranges');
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

  useEffect(() => {
    const token = localStorage.getItem('token');
    const email = localStorage.getItem('userEmail');
    if (!token || !email) {
      setMyBookings([]);
      return;
    }

    let cancelled = false;
    const loadBookings = async () => {
      try {
        setBookingStatusLoading(true);
        const res = await apiCall('bookings', 'GET', null, token);
        const all = Array.isArray(res.bookings) ? res.bookings : res;
        const mine = all.filter(
          (b) => String(b.listingId) === String(id)
        );
        if (!cancelled) setMyBookings(mine);
      } catch (e) {
        if (!cancelled) {
          console.error(e);
          setMyBookings([]);
        }
      } finally {
        if (!cancelled) setBookingStatusLoading(false);
      }
    };

    loadBookings();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading || !detail) {
    return (
      <div className={styles.loader}>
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
    <div className={styles.page}>
      <Button className={styles.back} onClick={() => navigate(-1)}>
        ← Back
      </Button>

      <Card>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div className={styles.headerRow}>
            <div className={styles.titleWrap}>
              <h2>{detail.title}</h2>
              <div className={styles.address}>{addressText || 'Address not provided'}</div>
            </div>
            <div className={styles.priceBox}>
              {priceText && <div className={styles.priceText}>{priceText}</div>}
              {md.type && <Tag color="blue">{md.type}</Tag>}
            </div>
          </div>

          {imgs.length > 0 && (
            <div className={styles.gallery}>
              <img
                src={imgs[imgIdx]}
                alt={`${detail.title}-${imgIdx}`}
                className={styles.mainImg}
              />
              {imgs.length > 1 && (
                <>
                  <button
                    onClick={prevImg}
                    aria-label="Previous"
                    className={`${styles.navBtn} ${styles.left}`}
                  >
                    ‹
                  </button>
                  <button
                    onClick={nextImg}
                    aria-label="Next"
                    className={`${styles.navBtn} ${styles.right}`}
                  >
                    ›
                  </button>
                </>
              )}
            </div>
          )}

          <div className={styles.facts}>
            <span>
              Bedrooms: {Array.isArray(md.bedrooms) ? md.bedrooms.length : md.bedrooms ?? '-'}
            </span>
            <span>Beds: {md.beds ?? '-'}</span>
            <span>Bathrooms: {md.bathrooms ?? '-'}</span>
          </div>

          {availabilityRanges.length > 0 && (
            <div>
              <div className={styles.availabilityTitle}>Available dates</div>
              {availabilityRanges.map((r, i) => (
                <div key={i}>
                  {r.start.toLocaleDateString()} - {r.end.toLocaleDateString()}
                </div>
              ))}
            </div>
          )}

          {Array.isArray(md.amenities) && md.amenities.length > 0 && (
            <div>
              <div className={styles.amenitiesTitle}>Amenities</div>
              <Space wrap>
                {md.amenities.map((a, i) => (
                  <Tag key={i}>{a}</Tag>
                ))}
              </Space>
            </div>
          )}

          {reviews.length > 0 && (
            <div className={styles.reviewBar}>
              <Rate disabled allowHalf value={avgRating} />
              <span style={{ marginLeft: 8 }}>
                {avgRating.toFixed(1)} · {reviews.length} reviews
              </span>
            </div>
          )}
        </Space>
        {reviews.map((r, i) => (
          <Card key={i} style={{ marginTop: 8 }}>
            <div style={{ fontWeight: 600 }}>
              {r.user}
            </div>

            <Rate disabled value={r.rating} />

            <p>{r.comment}</p>

            <small style={{ color: '#888' }}>
              {new Date(r.postedAt).toLocaleDateString()}
            </small>
          </Card>
        ))}

        {localStorage.getItem('token') && (
          <div className={styles.booking}>
            <h3>Make a booking</h3>
            <Space>
              <RangePicker
                value={bookingRange}
                onChange={(values) => setBookingRange(values || [])}
                disabledDate={disabledDate}
              />
              <Button type="primary" loading={bookingLoading} onClick={handleBook}>
                Book
              </Button>
            </Space>
            {availabilityRanges.length > 0 && (
              <div className={styles.bookingHint}>
                You can only book within the available date ranges above.
              </div>
            )}
          </div>
        )}

        {localStorage.getItem('token') && (
          <div className={styles.myBookings}>
            <h3>My booking status</h3>
            {bookingStatusLoading && <div>Loading...</div>}
            {!bookingStatusLoading && myBookings.length === 0 && (
              <div>You have no bookings for this listing yet.</div>
            )}
            {!bookingStatusLoading && myBookings.length > 0 && (
              <div>
                {myBookings.map((b) => {
                  const range = b.dateRange || {};
                  const startText = range.start ? new Date(range.start).toLocaleDateString() : '-';
                  const endText = range.end ? new Date(range.end).toLocaleDateString() : '-';

                  return (
                    <div key={b.id} className={styles.bookingItem}>
                      <span>{startText} - {endText}</span>
                      <Tag
                        color={
                          b.status === 'accepted' ? 'green'
                            : b.status === 'pending' ? 'gold'
                              : 'red'
                        }
                      >
                        {b.status}
                      </Tag>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {localStorage.getItem('token') && (
          <div className={styles.reviews}>
            <h3>Leave a review</h3>
            {myBookings.some((b) => b.status === 'accepted') ? (
              <>
                <div style={{ marginBottom: 8 }}>
                  <span>Rating:</span>
                  <Rate value={reviewRating} onChange={setReviewRating} />
                </div>
                <Input.TextArea
                  rows={3}
                  placeholder="Share your stay experience..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  style={{ marginBottom: 8 }}
                />
                <Button
                  type="primary"
                  loading={reviewLoading}
                  onClick={handleReviewSubmit}
                >
                  Submit review
                </Button>
              </>
            ) : (
              <div style={{ color: '#888' }}>
                You need at least one accepted booking for this listing before leaving a review.
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}