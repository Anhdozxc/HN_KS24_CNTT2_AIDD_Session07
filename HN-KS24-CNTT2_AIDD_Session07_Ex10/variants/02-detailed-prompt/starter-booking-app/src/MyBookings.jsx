import {useEffect, useState} from 'react';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const parsed = new Date(0);
  parsed.setUTCFullYear(year, month - 1, day);
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function getTodayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysIso(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day + days);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDefaultRebookDate(bookingDate) {
  const today = getTodayIso();
  const nextDay = addDaysIso(bookingDate, 1);
  if (nextDay >= today) {
    return nextDay;
  }
  return today === bookingDate ? addDaysIso(today, 1) : today;
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}`;
}

export default function MyBookings({onBookRoom}) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editError, setEditError] = useState('');
  const [rebookingId, setRebookingId] = useState(null);
  const [submittingRebookId, setSubmittingRebookId] = useState(null);
  const [rebookDate, setRebookDate] = useState('');
  const [rebookError, setRebookError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/bookings?owner=Nam')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách lịch');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setBookings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelBooking = async (id) => {
    setCancellingId(id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/bookings/${id}/cancel`, {method: 'PATCH'});
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Không thể hủy lịch');
      }
      setBookings((prev) => prev.filter((item) => item.id !== id));
      setConfirmingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const startEditing = (booking) => {
    setConfirmingId(null);
    setRebookingId(null);
    setRebookError('');
    setNotice('');
    setEditingId(booking.id);
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError('');
  };

  const startRebooking = (booking) => {
    setConfirmingId(null);
    setEditingId(null);
    setEditError('');
    setNotice('');
    setRebookingId(booking.id);
    setRebookDate(getDefaultRebookDate(booking.date));
    setRebookError('');
  };

  const cancelRebooking = () => {
    setRebookingId(null);
    setRebookError('');
  };

  const submitRebook = async (event, booking) => {
    event.preventDefault();
    const todayIso = getTodayIso();
    if (!rebookDate) {
      setRebookError('Vui lòng chọn ngày mới.');
      return;
    }
    if (!isValidIsoDate(rebookDate)) {
      setRebookError('Ngày không hợp lệ.');
      return;
    }
    if (rebookDate < todayIso) {
      setRebookError('Không thể đặt lại vào ngày đã qua.');
      return;
    }
    if (rebookDate === booking.date) {
      setRebookError('Vui lòng chọn ngày khác với ngày hiện tại của lịch.');
      return;
    }
    setSubmittingRebookId(booking.id);
    setRebookError('');
    setError('');
    try {
      const response = await fetch(`/api/bookings/${booking.id}/rebook`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({date: rebookDate}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Không thể đặt lại lịch');
      }
      setBookings((prev) =>
        prev
          .map((item) => (item.id === booking.id ? result.booking : item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      setRebookingId(null);
      setRebookDate('');
      setNotice(
        `Đã đặt lại "${result.booking.title}" sang ${formatDate(result.booking.date)} · ${result.booking.startTime}–${result.booking.endTime}.`,
      );
    } catch (err) {
      setRebookError(err.message);
    } finally {
      setSubmittingRebookId(null);
    }
  };

  const saveTimeChange = async (event, id) => {
    event.preventDefault();
    if (!editStartTime || !editEndTime) {
      setEditError('Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc.');
      return;
    }
    if (editEndTime <= editStartTime) {
      setEditError('Giờ kết thúc phải sau giờ bắt đầu.');
      return;
    }
    setSavingId(id);
    setEditError('');
    try {
      const response = await fetch(`/api/bookings/${id}/reschedule`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({startTime: editStartTime, endTime: editEndTime}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Không thể đổi giờ');
      }
      setBookings((prev) =>
        prev
          .map((item) => (item.id === id ? result.booking : item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      setEditingId(null);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <p className="status-text">Đang tải lịch đặt phòng...</p>;
  }

  const todayIso = getTodayIso();

  return (
    <section className="my-bookings">
      {error && <p className="error-text">{error}</p>}
      {notice && (
        <p className="notice-text" role="status">
          {notice}
        </p>
      )}
      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>Bạn chưa có lịch đặt phòng nào.</p>
          <button type="button" className="btn-primary" onClick={onBookRoom}>
            Đặt phòng
          </button>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => {
            const isEditing = editingId === booking.id;
            const isRebooking = rebookingId === booking.id;
            const isConfirming = confirmingId === booking.id;

            return (
              <article key={booking.id} className="booking-card">
                <div className="booking-card-main">
                  <div className="booking-info">
                    <h2 className="booking-title">{booking.title}</h2>
                    <p className="booking-room">{booking.roomName}</p>
                    <p className="booking-time">
                      {formatDate(booking.date)} · {booking.startTime}–{booking.endTime}
                    </p>
                  </div>
                  <div className="booking-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={cancellingId === booking.id}
                          onClick={() => cancelBooking(booking.id)}
                        >
                          Chắc chắn hủy
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={cancellingId === booking.id}
                          onClick={() => setConfirmingId(null)}
                        >
                          Giữ lại
                        </button>
                      </>
                    ) : (
                      !isEditing &&
                      !isRebooking && (
                        <>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => startRebooking(booking)}
                          >
                            Đặt lại
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startEditing(booking)}
                          >
                            Đổi giờ
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                              setRebookingId(null);
                              setRebookError('');
                              setNotice('');
                              setConfirmingId(booking.id);
                            }}
                          >
                            Hủy lịch
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>
                {isRebooking && (
                  <form
                    className="booking-edit-form booking-rebook-form"
                    noValidate
                    onSubmit={(event) => submitRebook(event, booking)}
                  >
                    <p className="booking-rebook-summary">
                      Giữ nguyên: {booking.roomName} · {booking.startTime}–{booking.endTime}
                    </p>
                    <div className="booking-edit-fields">
                      <label>
                        Ngày mới
                        <input
                          type="date"
                          min={todayIso}
                          value={rebookDate}
                          onChange={(event) => {
                            setRebookDate(event.target.value);
                            if (rebookError) setRebookError('');
                          }}
                        />
                      </label>
                    </div>
                    {isValidIsoDate(rebookDate) && (
                      <p className="booking-rebook-preview">
                        Ngày đã chọn: {formatDate(rebookDate)}
                      </p>
                    )}
                    {rebookError && <p className="booking-edit-error">{rebookError}</p>}
                    <div className="booking-edit-actions">
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={submittingRebookId === booking.id}
                      >
                        {submittingRebookId === booking.id ? 'Đang đặt lại...' : 'Xác nhận đặt lại'}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={submittingRebookId === booking.id}
                        onClick={cancelRebooking}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
                {isEditing && (
                  <form className="booking-edit-form" onSubmit={(event) => saveTimeChange(event, booking.id)}>
                    <div className="booking-edit-fields">
                      <label>
                        Từ
                        <input
                          type="time"
                          value={editStartTime}
                          onChange={(event) => setEditStartTime(event.target.value)}
                        />
                      </label>
                      <label>
                        Đến
                        <input
                          type="time"
                          value={editEndTime}
                          onChange={(event) => setEditEndTime(event.target.value)}
                        />
                      </label>
                    </div>
                    {editError && <p className="booking-edit-error">{editError}</p>}
                    <div className="booking-edit-actions">
                      <button type="submit" className="btn-primary" disabled={savingId === booking.id}>
                        Lưu giờ
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={savingId === booking.id}
                        onClick={cancelEditing}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
