import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, rmSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(testDir, '..', 'starter-booking-app');
const serverEntry = resolve(appDir, 'server', 'index.js');
const dbPath = resolve(appDir, 'server', 'data.db');
const BASE_URL = 'http://localhost:5191';

let serverProcess = null;

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function offsetDays(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

function getNextLeapYear(afterYear) {
  let year = afterYear + 1;
  while (!((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) {
    year += 1;
  }
  return year;
}

function removeDbFiles() {
  for (const suffix of ['', '-wal', '-shm']) {
    const filePath = `${dbPath}${suffix}`;
    if (existsSync(filePath)) {
      rmSync(filePath, {force: true});
    }
  }
}

function withDb(callback) {
  const connection = new DatabaseSync(dbPath, {readOnly: true});
  try {
    return callback(connection);
  } finally {
    connection.close();
  }
}

async function waitForServer(proc) {
  let stderr = '';
  proc.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });
  let exited = false;
  proc.once('exit', (code) => {
    exited = true;
    if (code && code !== 0) {
      stderr += `\nServer exited early with code ${code}`;
    }
  });

  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(`Không thể khởi động server kiểm thử: ${stderr}`);
    }
    try {
      const response = await fetch(`${BASE_URL}/api/rooms`);
      if (response.ok) return;
    } catch {
      // Server chưa sẵn sàng
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 50));
  }
  throw new Error(`Quá thời gian chờ server sẵn sàng. ${stderr}`);
}

async function apiJson(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => null);
  return {status: response.status, body};
}

async function createBooking({roomId = 1, owner = 'Nam', title, date, startTime, endTime}) {
  const result = await apiJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({roomId, owner, title, date, startTime, endTime}),
  });
  assert.equal(result.status, 201, `Tạo lịch mẫu thất bại: ${JSON.stringify(result)}`);
  const row = withDb((db) =>
    db
      .prepare(
        `SELECT id, room_id, owner, title, date, start_time, end_time, cancelled_at
         FROM bookings
         WHERE room_id = ? AND owner = ? AND title = ? AND date = ? AND start_time = ? AND end_time = ? AND cancelled_at IS NULL
         ORDER BY id DESC LIMIT 1`,
      )
      .get(roomId, owner, title, date, startTime, endTime),
  );
  assert.ok(row, 'Không tìm thấy lịch vừa tạo trong SQLite');
  return row;
}

function getBookingRow(id) {
  return withDb((db) => db.prepare('SELECT * FROM bookings WHERE id = ?').get(id));
}

function countAllBookings() {
  return withDb((db) => db.prepare('SELECT COUNT(*) AS total FROM bookings').get().total);
}

before(async () => {
  removeDbFiles();
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: appDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForServer(serverProcess);
});

after(async () => {
  if (serverProcess && serverProcess.exitCode === null) {
    const exitPromise = new Promise((resolveExit) => {
      serverProcess.once('exit', resolveExit);
      setTimeout(resolveExit, 3000);
    });
    serverProcess.kill();
    await exitPromise;
  }
  removeDbFiles();
});

test('AC-01: Đặt lại thành công hủy dòng cũ, tạo dòng mới giữ nguyên thông tin và bỏ qua trường thừa', async () => {
  const sourceDate = offsetDays(5);
  const targetDate = offsetDays(7);
  const original = await createBooking({
    roomId: 1,
    owner: 'Nam',
    title: 'Họp định kỳ khách hàng A',
    date: sourceDate,
    startTime: '09:00',
    endTime: '10:30',
  });
  const countBefore = countAllBookings();

  const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({
      date: targetDate,
      // Các trường thừa phải bị bỏ qua để đảm bảo bất biến dữ liệu giữ lại
      roomId: 3,
      owner: 'Người lạ',
      title: 'Bị ghi đè',
      startTime: '15:00',
      endTime: '16:00',
    }),
  });

  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.cancelledBookingId, original.id);
  assert.ok(body.booking, 'Phản hồi phải chứa đối tượng booking mới');
  assert.notEqual(body.booking.id, original.id);
  assert.equal(body.booking.roomId, 1);
  assert.equal(body.booking.roomName, 'Phòng Sen');
  assert.equal(body.booking.owner, 'Nam');
  assert.equal(body.booking.title, 'Họp định kỳ khách hàng A');
  assert.equal(body.booking.date, targetDate);
  assert.equal(body.booking.startTime, '09:00');
  assert.equal(body.booking.endTime, '10:30');

  // Xác minh trực tiếp trong SQLite: không xóa dòng cũ, đánh dấu cancelled_at và thêm đúng 1 dòng mới
  assert.equal(countAllBookings(), countBefore + 1);
  const oldRow = getBookingRow(original.id);
  assert.ok(oldRow, 'Dòng lịch cũ không được phép bị xóa');
  assert.ok(oldRow.cancelled_at, 'Dòng lịch cũ phải được ghi cancelled_at');
  assert.equal(oldRow.date, sourceDate);

  const newRow = getBookingRow(body.booking.id);
  assert.ok(newRow, 'Phải tồn tại dòng lịch mới trong SQLite');
  assert.equal(newRow.cancelled_at, null);
  assert.equal(newRow.room_id, 1);
  assert.equal(newRow.owner, 'Nam');
  assert.equal(newRow.title, 'Họp định kỳ khách hàng A');
  assert.equal(newRow.date, targetDate);
  assert.equal(newRow.start_time, '09:00');
  assert.equal(newRow.end_time, '10:30');

  // GET /api/bookings chỉ còn lịch mới, không hiển thị lịch cũ
  const listRes = await apiJson('/api/bookings?owner=Nam');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.some((item) => item.id === original.id), false);
  assert.equal(listRes.body.some((item) => item.id === body.booking.id && item.date === targetDate), true);

  // Khung giờ ở ngày cũ đã được giải phóng nên có thể đặt phòng mới vào đúng khung giờ đó
  const reUseOldSlot = await apiJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      roomId: 1,
      owner: 'Lan',
      title: 'Đặt lại khung giờ vừa trống',
      date: sourceDate,
      startTime: '09:00',
      endTime: '10:30',
    }),
  });
  assert.equal(reUseOldSlot.status, 201);
});

test('AC-06: Cho phép đặt lại lịch gốc từ ngày hôm qua sang đúng ngày hôm nay', async () => {
  const yesterday = offsetDays(-1);
  const today = offsetDays(0);
  const pastBooking = await createBooking({
    roomId: 1,
    owner: 'Nam',
    title: 'Họp nhanh đầu ngày',
    date: yesterday,
    startTime: '07:00',
    endTime: '07:45',
  });

  const {status, body} = await apiJson(`/api/bookings/${pastBooking.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: today}),
  });

  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.booking.date, today);
  assert.equal(body.booking.startTime, '07:00');
  assert.equal(body.booking.endTime, '07:45');
  assert.ok(getBookingRow(pastBooking.id).cancelled_at);
});

test('AC-02: Trùng giờ ở ngày mới (toàn phần, một phần, lồng nhau) trả 409 và giữ nguyên dòng cũ', async () => {
  const sourceDate = offsetDays(10);
  const fullConflictDate = offsetDays(11);
  const partialConflictDate = offsetDays(12);
  const nestedConflictDate = offsetDays(13);

  const original = await createBooking({
    roomId: 2,
    owner: 'Nam',
    title: 'Họp kiểm tra trùng giờ',
    date: sourceDate,
    startTime: '10:00',
    endTime: '11:30',
  });

  // Trùng hoàn toàn: 10:00–11:30
  await createBooking({
    roomId: 2,
    owner: 'Hà',
    title: 'Lịch trùng hoàn toàn',
    date: fullConflictDate,
    startTime: '10:00',
    endTime: '11:30',
  });
  // Trùng một phần: 11:00–12:00 giao với 10:00–11:30
  await createBooking({
    roomId: 2,
    owner: 'Hà',
    title: 'Lịch trùng một phần',
    date: partialConflictDate,
    startTime: '11:00',
    endTime: '12:00',
  });
  // Lồng nhau: 10:15–10:45 nằm trong 10:00–11:30
  await createBooking({
    roomId: 2,
    owner: 'Hà',
    title: 'Lịch lồng nhau',
    date: nestedConflictDate,
    startTime: '10:15',
    endTime: '10:45',
  });

  for (const conflictDate of [fullConflictDate, partialConflictDate, nestedConflictDate]) {
    const countBefore = countAllBookings();
    const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
      method: 'PATCH',
      body: JSON.stringify({date: conflictDate}),
    });

    assert.equal(status, 409);
    assert.equal(body.error, 'Phòng đã có người đặt trong giờ này');
    assert.equal(countAllBookings(), countBefore, 'Không được chèn dòng mới khi trùng giờ');
    assert.equal(getBookingRow(original.id).cancelled_at, null, 'Dòng gốc phải được giữ nguyên chưa hủy');
  }
});

test('AC-03: Giờ liền kề trước và sau ở ngày mới không bị coi là trùng giờ', async () => {
  const targetDate = offsetDays(15);
  // Tạo 2 lịch chặn liền trước (08:00–09:00) và liền sau (10:00–11:00) cùng Phòng Trúc
  await createBooking({
    roomId: 2,
    owner: 'Hà',
    title: 'Lịch liền trước',
    date: targetDate,
    startTime: '08:00',
    endTime: '09:00',
  });
  await createBooking({
    roomId: 2,
    owner: 'Hà',
    title: 'Lịch liền sau',
    date: targetDate,
    startTime: '10:00',
    endTime: '11:00',
  });

  const original = await createBooking({
    roomId: 2,
    owner: 'Nam',
    title: 'Lịch chen khe giờ liền kề',
    date: offsetDays(14),
    startTime: '09:00',
    endTime: '10:00',
  });

  const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: targetDate}),
  });

  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.booking.date, targetDate);
  assert.equal(body.booking.startTime, '09:00');
  assert.equal(body.booking.endTime, '10:00');
  assert.ok(getBookingRow(original.id).cancelled_at);
});

test('AC-04: Lịch đã hủy ở ngày mới không giữ chỗ và lịch trùng giờ ở phòng khác không chặn', async () => {
  const targetDate = offsetDays(17);

  // Lịch cùng phòng cùng giờ nhưng đã hủy
  const cancelledBlocker = await createBooking({
    roomId: 3,
    owner: 'Hà',
    title: 'Lịch sẽ hủy',
    date: targetDate,
    startTime: '15:00',
    endTime: '16:00',
  });
  const cancelRes = await apiJson(`/api/bookings/${cancelledBlocker.id}/cancel`, {method: 'PATCH'});
  assert.equal(cancelRes.status, 200);

  // Lịch đang hoạt động cùng giờ nhưng khác phòng (Phòng Sen != Phòng Mai)
  await createBooking({
    roomId: 1,
    owner: 'Hà',
    title: 'Lịch khác phòng',
    date: targetDate,
    startTime: '15:00',
    endTime: '16:00',
  });

  const original = await createBooking({
    roomId: 3,
    owner: 'Nam',
    title: 'Đặt lại vào chỗ đã hủy',
    date: offsetDays(16),
    startTime: '15:00',
    endTime: '16:00',
  });

  const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: targetDate}),
  });

  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.booking.roomId, 3);
  assert.equal(body.booking.date, targetDate);
});

test('AC-05: Từ chối lịch gốc đã hủy, từ chối gửi lại trên ID cũ và từ chối ID không tồn tại', async () => {
  const bookingToCancel = await createBooking({
    roomId: 1,
    owner: 'Nam',
    title: 'Lịch sẽ hủy trước khi đặt lại',
    date: offsetDays(18),
    startTime: '13:00',
    endTime: '14:00',
  });
  await apiJson(`/api/bookings/${bookingToCancel.id}/cancel`, {method: 'PATCH'});

  const countBeforeCancelled = countAllBookings();
  const cancelledAttempt = await apiJson(`/api/bookings/${bookingToCancel.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(19)}),
  });
  assert.equal(cancelledAttempt.status, 409);
  assert.equal(cancelledAttempt.body.error, 'Không thể đặt lại lịch đã bị hủy');
  assert.equal(countAllBookings(), countBeforeCancelled);

  // Gọi đặt lại 2 lần liên tiếp trên cùng ID cũ -> lần 2 bị từ chối 409
  const activeBooking = await createBooking({
    roomId: 1,
    owner: 'Nam',
    title: 'Kiểm tra chống gửi trùng',
    date: offsetDays(20),
    startTime: '13:00',
    endTime: '14:00',
  });
  const firstRebook = await apiJson(`/api/bookings/${activeBooking.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(21)}),
  });
  assert.equal(firstRebook.status, 200);

  const countAfterFirst = countAllBookings();
  const duplicateAttempt = await apiJson(`/api/bookings/${activeBooking.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(22)}),
  });
  assert.equal(duplicateAttempt.status, 409);
  assert.equal(duplicateAttempt.body.error, 'Không thể đặt lại lịch đã bị hủy');
  assert.equal(countAllBookings(), countAfterFirst);

  // ID không tồn tại (99999 và 0) -> 404; đường dẫn không phải số -> 404
  const notFoundRes = await apiJson('/api/bookings/99999/rebook', {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(22)}),
  });
  assert.equal(notFoundRes.status, 404);
  assert.equal(notFoundRes.body.error, 'Không tìm thấy lịch đặt phòng');

  const zeroIdRes = await apiJson('/api/bookings/0/rebook', {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(22)}),
  });
  assert.equal(zeroIdRes.status, 404);
  assert.equal(zeroIdRes.body.error, 'Không tìm thấy lịch đặt phòng');

  const nonNumericRes = await apiJson('/api/bookings/abc/rebook', {
    method: 'PATCH',
    body: JSON.stringify({date: offsetDays(22)}),
  });
  assert.equal(nonNumericRes.status, 404);
});

test('AC-06: Từ chối đặt lại sang ngày đã qua và giữ nguyên lịch gốc', async () => {
  const original = await createBooking({
    roomId: 1,
    owner: 'Nam',
    title: 'Kiểm tra chặn ngày quá khứ',
    date: offsetDays(23),
    startTime: '16:00',
    endTime: '17:00',
  });

  for (const pastDate of [offsetDays(-1), offsetDays(-30)]) {
    const countBefore = countAllBookings();
    const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
      method: 'PATCH',
      body: JSON.stringify({date: pastDate}),
    });
    assert.equal(status, 400);
    assert.equal(body.error, 'Không thể đặt lại sang ngày đã qua');
    assert.equal(countAllBookings(), countBefore);
    assert.equal(getBookingRow(original.id).cancelled_at, null);
  }
});

test('AC-07: Từ chối ngày rỗng, sai định dạng, 2026-02-30, trùng ngày gốc và chấp nhận năm nhuận hợp lệ', async () => {
  const sourceDate = offsetDays(24);
  const original = await createBooking({
    roomId: 2,
    owner: 'Nam',
    title: 'Kiểm tra hợp lệ ngày',
    date: sourceDate,
    startTime: '16:00',
    endTime: '17:00',
  });

  const invalidDatePayloads = [
    {},
    {date: ''},
    {date: '   '},
    {date: null},
    {date: 20261220},
    {date: '20/12/2026'},
    {date: '2026-12-5'},
    {date: '2026-02-30'},
    {date: '2026-02-29'},
    {date: '2026-04-31'},
    {date: '2026-13-01'},
    {date: '2026-00-10'},
    {date: '2027-02-29'},
  ];

  for (const payload of invalidDatePayloads) {
    const countBefore = countAllBookings();
    const {status, body} = await apiJson(`/api/bookings/${original.id}/rebook`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    assert.equal(status, 400, `Payload ${JSON.stringify(payload)} phải trả 400`);
    assert.equal(body.error, 'Ngày đặt lại không hợp lệ');
    assert.equal(countAllBookings(), countBefore);
    assert.equal(getBookingRow(original.id).cancelled_at, null);
  }

  // JSON lỗi cú pháp hoặc không phải object -> 400 Thông tin chưa hợp lệ
  const badJsonResponse = await fetch(`${BASE_URL}/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    headers: {'content-type': 'application/json'},
    body: '{bad-json',
  });
  const badJsonBody = await badJsonResponse.json();
  assert.equal(badJsonResponse.status, 400);
  assert.equal(badJsonBody.error, 'Thông tin chưa hợp lệ');

  const arrayBodyRes = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify(['2026-12-25']),
  });
  assert.equal(arrayBodyRes.status, 400);
  assert.equal(arrayBodyRes.body.error, 'Thông tin chưa hợp lệ');

  // Trùng ngày hiện tại của chính lịch gốc -> 400
  const sameDateCountBefore = countAllBookings();
  const sameDateRes = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: sourceDate}),
  });
  assert.equal(sameDateRes.status, 400);
  assert.equal(sameDateRes.body.error, 'Vui lòng chọn ngày khác với ngày hiện tại của lịch');
  assert.equal(countAllBookings(), sameDateCountBefore);
  assert.equal(getBookingRow(original.id).cancelled_at, null);

  // Ngày năm nhuận hợp lệ trong tương lai (ví dụ 2028-02-29) -> 200 thành công
  const leapDate = `${getNextLeapYear(new Date().getFullYear())}-02-29`;
  const leapRes = await apiJson(`/api/bookings/${original.id}/rebook`, {
    method: 'PATCH',
    body: JSON.stringify({date: leapDate}),
  });
  assert.equal(leapRes.status, 200);
  assert.equal(leapRes.body.ok, true);
  assert.equal(leapRes.body.booking.date, leapDate);
});

test('AC-08: Hồi quy chức năng Đổi giờ (reschedule) và Hủy lịch (cancel) sẵn có vẫn hoạt động đúng', async () => {
  const testDate = offsetDays(26);
  const booking = await createBooking({
    roomId: 3,
    owner: 'Nam',
    title: 'Kiểm tra hồi quy đổi giờ và hủy',
    date: testDate,
    startTime: '09:00',
    endTime: '10:00',
  });
  await createBooking({
    roomId: 3,
    owner: 'Hà',
    title: 'Lịch chặn giờ 11h',
    date: testDate,
    startTime: '11:00',
    endTime: '12:00',
  });

  // Đổi giờ bị trùng -> 409, giữ nguyên lịch cũ
  const clashReschedule = await apiJson(`/api/bookings/${booking.id}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({startTime: '11:00', endTime: '12:00'}),
  });
  assert.equal(clashReschedule.status, 409);
  assert.equal(getBookingRow(booking.id).cancelled_at, null);

  // Đổi giờ thành công sang 10:00–11:00 (liền kề 11:00–12:00)
  const okReschedule = await apiJson(`/api/bookings/${booking.id}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({startTime: '10:00', endTime: '11:00'}),
  });
  assert.equal(okReschedule.status, 200);
  assert.equal(okReschedule.body.ok, true);
  assert.equal(okReschedule.body.booking.date, testDate);
  assert.equal(okReschedule.body.booking.startTime, '10:00');
  assert.equal(okReschedule.body.booking.endTime, '11:00');
  assert.ok(getBookingRow(booking.id).cancelled_at, 'Đổi giờ phải hủy mềm dòng cũ');

  // Hủy lịch vừa đổi giờ thành công
  const newId = okReschedule.body.booking.id;
  const cancelRes = await apiJson(`/api/bookings/${newId}/cancel`, {method: 'PATCH'});
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.body.ok, true);
  assert.ok(getBookingRow(newId).cancelled_at, 'Hủy lịch phải ghi cancelled_at');

  const activeList = await apiJson('/api/bookings?owner=Nam');
  assert.equal(activeList.body.some((item) => item.id === newId), false);
});
