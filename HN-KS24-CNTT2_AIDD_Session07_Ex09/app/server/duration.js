export const MIN_MINUTES = 15;
export const DEFAULT_MAX_MINUTES = 120;
export const ROOM_MAX_MINUTES = Object.freeze({
  'Phòng Sen': 120,
  'Phòng Trúc': 120,
  'Phòng Mai': 240,
});

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const toMinutes = (time) => {
  if (typeof time !== 'string' || !TIME_PATTERN.test(time)) return Number.NaN;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export function getMaxDurationMinutes(roomName) {
  if (roomName && Object.prototype.hasOwnProperty.call(ROOM_MAX_MINUTES, roomName)) {
    return ROOM_MAX_MINUTES[roomName];
  }
  return DEFAULT_MAX_MINUTES;
}

export function checkDuration(startTime, endTime, roomName) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 'Thông tin chưa hợp lệ';
  }
  const length = end - start;
  if (length < MIN_MINUTES) return 'Mỗi lịch cần dài ít nhất 15 phút';
  const maxMinutes = getMaxDurationMinutes(roomName);
  if (length > maxMinutes) {
    const maxHours = maxMinutes / 60;
    return roomName
      ? `${roomName} chỉ cho đặt tối đa ${maxHours} giờ`
      : `Mỗi lịch dài tối đa ${maxHours} giờ`;
  }
  return null;
}
