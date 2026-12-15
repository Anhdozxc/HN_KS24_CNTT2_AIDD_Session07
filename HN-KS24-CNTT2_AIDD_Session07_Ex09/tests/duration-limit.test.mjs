import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, rmSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {after, before, describe, it} from 'node:test';
import {fileURLToPath} from 'node:url';
import {checkDuration} from '../app/server/duration.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(__dirname, '../app');
const dbPath = resolve(appDir, 'server/data.db');
const baseUrl = 'http://localhost:5191';

function readAllBookings() {
  const db = new DatabaseSync(dbPath);
  const rows = db
    .prepare('SELECT id, room_id, owner, title, date, start_time, end_time, cancelled_at FROM bookings ORDER BY id')
    .all();
  db.close();
  return rows;
}

function readBookingById(id) {
  const db = new DatabaseSync(dbPath);
  const row = db
    .prepare('SELECT id, room_id, owner, title, date, start_time, end_time, cancelled_at FROM bookings WHERE id = ?')
    .get(id);
  db.close();
  return row;
}

async function apiJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: {'content-type': 'application/json', ...(options.headers || {})},
    ...options,
  });
  const body = await res.json();
  return {status: res.status, body};
}

async function waitForReady(retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${baseUrl}/api/rooms`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Server did not become ready on port 5191');
}

describe('Ex09 – Unit tests: checkDuration per room', () => {
  it('Phòng Mai: accepts 15m and 240m (4h), rejects 14m and 241m (4h01m)', () => {
    assert.equal(checkDuration('09:00', '09:15', 'Phòng Mai'), null);
    assert.equal(checkDuration('08:00', '12:00', 'Phòng Mai'), null);
    assert.ok(checkDuration('09:00', '09:14', 'Phòng Mai'));
    assert.ok(checkDuration('08:00', '12:01', 'Phòng Mai'));
  });

  it('Phòng Sen: accepts 15m and 120m (2h), rejects 14m and 121m (2h01m)', () => {
    assert.equal(checkDuration('09:00', '09:15', 'Phòng Sen'), null);
    assert.equal(checkDuration('09:00', '11:00', 'Phòng Sen'), null);
    assert.ok(checkDuration('09:00', '09:14', 'Phòng Sen'));
    assert.ok(checkDuration('09:00', '11:01', 'Phòng Sen'));
  });

  it('Phòng Trúc: accepts 120m (2h), rejects 121m (2h01m) and 14m', () => {
    assert.equal(checkDuration('10:00', '12:00', 'Phòng Trúc'), null);
    assert.ok(checkDuration('10:00', '12:01', 'Phòng Trúc'));
    assert.ok(checkDuration('10:00', '10:14', 'Phòng Trúc'));
  });
});

describe('Ex09 – Integration tests: room-specific duration limits (POST & PATCH)', () => {
  let server;
  let legacyBookingId;

  before(async () => {
    if (existsSync(dbPath)) rmSync(dbPath);

    // Pre-seed schema + a legacy 3-hour booking on Phòng Sen BEFORE server starts
    // to verify existing bookings are never altered or cancelled when new rules run.
    const setupDb = new DatabaseSync(dbPath);
    setupDb.exec(`
      CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), owner TEXT NOT NULL,
        title TEXT NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
        cancelled_at TEXT
      );
    `);
    const addRoom = setupDb.prepare('INSERT INTO rooms (id, name, capacity) VALUES (?, ?, ?)');
    [
      [1, 'Phòng Sen', 6],
      [2, 'Phòng Trúc', 10],
      [3, 'Phòng Mai', 20],
    ].forEach((r) => addRoom.run(...r));
    const addBooking = setupDb.prepare(
      'INSERT INTO bookings (room_id, owner, title, date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)',
    );
    addBooking.run(1, 'Nam', 'Họp nhóm tuần', '2026-12-14', '09:00', '10:00');
    addBooking.run(3, 'Nam', 'Demo cho khách', '2026-12-15', '14:00', '15:30');
    addBooking.run(2, 'Hà', 'Phỏng vấn', '2026-12-14', '13:30', '14:30');
    const legacy = addBooking.run(1, 'Nam', 'Lịch cũ 3 tiếng', '2026-12-18', '08:00', '11:00');
    legacyBookingId = Number(legacy.lastInsertRowid);
    setupDb.close();

    server = spawn(process.execPath, ['server/index.js'], {cwd: appDir, stdio: 'pipe'});
    await waitForReady();
  });

  after(async () => {
    if (server) {
      server.kill();
      await new Promise((r) => setTimeout(r, 250));
    }
    if (existsSync(dbPath)) rmSync(dbPath);
  });

  it('Phòng Mai: POST 4 giờ (08:00–12:00) thành công', async () => {
    const res = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Đào tạo nhân sự 4h',
        date: '2026-12-20',
        startTime: '08:00',
        endTime: '12:00',
      }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.ok, true);
  });

  it('Phòng Mai: POST 4 giờ 1 phút (08:00–12:01) bị từ chối và không lưu', async () => {
    const countBefore = readAllBookings().length;
    const res = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: '3',
        owner: 'Nam',
        title: 'Đào tạo quá hạn 4h01m',
        date: '2026-12-21',
        startTime: '08:00',
        endTime: '12:01',
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /4 giờ/);
    assert.equal(readAllBookings().length, countBefore);
  });

  it('Phòng Sen: POST 2 giờ (09:00–11:00) thành công', async () => {
    const res = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Họp Phòng Sen 2h',
        date: '2026-12-20',
        startTime: '09:00',
        endTime: '11:00',
      }),
    });
    assert.equal(res.status, 201);
  });

  it('Phòng Sen: POST 2 giờ 1 phút (09:00–11:01) bị từ chối', async () => {
    const countBefore = readAllBookings().length;
    const res = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Họp Phòng Sen 2h01m',
        date: '2026-12-21',
        startTime: '09:00',
        endTime: '11:01',
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /2 giờ/);
    assert.equal(readAllBookings().length, countBefore);
  });

  it('Phòng Trúc: POST 2 giờ thành công, 2 giờ 1 phút bị từ chối', async () => {
    const okRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 2,
        owner: 'Hà',
        title: 'Phòng Trúc 2h',
        date: '2026-12-20',
        startTime: '13:00',
        endTime: '15:00',
      }),
    });
    assert.equal(okRes.status, 201);

    const countBefore = readAllBookings().length;
    const failRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 2,
        owner: 'Hà',
        title: 'Phòng Trúc 2h01m',
        date: '2026-12-21',
        startTime: '13:00',
        endTime: '15:01',
      }),
    });
    assert.equal(failRes.status, 400);
    assert.match(failRes.body.error, /2 giờ/);
    assert.equal(readAllBookings().length, countBefore);
  });

  it('Giới hạn tối thiểu 15 phút: đặt 15 phút thành công, 14 phút bị từ chối', async () => {
    const okRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Standup 15p',
        date: '2026-12-22',
        startTime: '09:00',
        endTime: '09:15',
      }),
    });
    assert.equal(okRes.status, 201);

    const failRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Quá ngắn 14p',
        date: '2026-12-22',
        startTime: '10:00',
        endTime: '10:14',
      }),
    });
    assert.equal(failRes.status, 400);
    assert.match(failRes.body.error, /15 phút/);
  });

  it('Đổi giờ hợp lệ: Phòng Mai đổi sang 4 giờ thành công và hủy bản ghi cũ', async () => {
    const createRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Workshop đổi giờ 4h',
        date: '2026-12-23',
        startTime: '09:00',
        endTime: '10:00',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = readAllBookings().find((b) => b.title === 'Workshop đổi giờ 4h');
    assert.ok(created);

    const patchRes = await apiJson(`/api/bookings/${created.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '08:00', endTime: '12:00'}),
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.booking.startTime, '08:00');
    assert.equal(patchRes.body.booking.endTime, '12:00');
    assert.notEqual(patchRes.body.booking.id, created.id);

    const oldRow = readBookingById(created.id);
    assert.ok(oldRow.cancelled_at, 'Old row should be marked cancelled on valid reschedule');
  });

  it('Phòng Sen: Đổi giờ thành 2 giờ 1 phút bị từ chối và lịch cũ giữ nguyên', async () => {
    const beforeRow = readBookingById(1);
    const countBefore = readAllBookings().length;

    const patchRes = await apiJson('/api/bookings/1/reschedule', {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:00', endTime: '11:01'}),
    });
    assert.equal(patchRes.status, 400);
    assert.match(patchRes.body.error, /2 giờ/);

    const afterRow = readBookingById(1);
    assert.deepEqual(afterRow, beforeRow);
    assert.equal(afterRow.cancelled_at, null);
    assert.equal(readAllBookings().length, countBefore);
  });

  it('Phòng Mai & Phòng Trúc: Đổi giờ vượt trần hoặc dưới 15 phút bị từ chối, lịch cũ giữ nguyên', async () => {
    const maiBefore = readBookingById(2);
    const countBefore1 = readAllBookings().length;
    const maiFail = await apiJson('/api/bookings/2/reschedule', {
      method: 'PATCH',
      body: JSON.stringify({startTime: '13:00', endTime: '17:01'}),
    });
    assert.equal(maiFail.status, 400);
    assert.deepEqual(readBookingById(2), maiBefore);
    assert.equal(readAllBookings().length, countBefore1);

    const trucBefore = readBookingById(3);
    const countBefore2 = readAllBookings().length;
    const trucShortFail = await apiJson('/api/bookings/3/reschedule', {
      method: 'PATCH',
      body: JSON.stringify({startTime: '13:30', endTime: '13:44'}),
    });
    assert.equal(trucShortFail.status, 400);
    assert.match(trucShortFail.body.error, /15 phút/);
    assert.deepEqual(readBookingById(3), trucBefore);
    assert.equal(readAllBookings().length, countBefore2);
  });

  it('Lịch đã đặt trước (3 giờ trên Phòng Sen) vẫn được giữ nguyên và không bị hủy khi đổi giờ sai', async () => {
    const listRes = await apiJson('/api/bookings?owner=Nam');
    assert.equal(listRes.status, 200);
    const legacyActive = listRes.body.find((b) => b.id === legacyBookingId);
    assert.ok(legacyActive, 'Pre-existing legacy booking must remain active');
    assert.equal(legacyActive.startTime, '08:00');
    assert.equal(legacyActive.endTime, '11:00');

    const beforeLegacy = readBookingById(legacyBookingId);
    const badPatch = await apiJson(`/api/bookings/${legacyBookingId}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '08:00', endTime: '10:01'}),
    });
    assert.equal(badPatch.status, 400);
    assert.deepEqual(readBookingById(legacyBookingId), beforeLegacy);
  });

  it('Regression: trùng giờ trả 409; hủy lịch đánh dấu cancelled_at và nhường chỗ', async () => {
    const clashRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Hà',
        title: 'Lịch trùng',
        date: '2026-12-14',
        startTime: '09:30',
        endTime: '10:30',
      }),
    });
    assert.equal(clashRes.status, 409);

    const cancelRes = await apiJson('/api/bookings/3/cancel', {method: 'PATCH'});
    assert.equal(cancelRes.status, 200);
    assert.ok(readBookingById(3).cancelled_at);

    const rebookRes = await apiJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 2,
        owner: 'Nam',
        title: 'Đặt lại khung đã hủy',
        date: '2026-12-14',
        startTime: '13:30',
        endTime: '14:30',
      }),
    });
    assert.equal(rebookRes.status, 201);
  });
});
