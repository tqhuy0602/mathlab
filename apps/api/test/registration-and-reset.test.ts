import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: vi.fn(),
}));

import { buildApp } from '../src/app.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

describe('Registration (QR transfer confirmation) & Forgot Password flows', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await buildApp({ problems: MOCK_PROBLEMS });
  });

  afterEach(async () => {
    await app.close();
  });

  it('đăng ký -> xác nhận chuyển tiền -> admin duyệt -> trả mật khẩu -> đăng nhập xóa mật khẩu lưu tạm', async () => {
    await seedUser(app, { username: 'admin', password: 'AdminPassword1', role: 'admin' });
    const admin = await loginAs(app, 'admin', 'AdminPassword1');

    // 1. User gửi đăng ký kèm xác nhận đã chuyển tiền
    const regRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: CSRF_HEADERS,
      payload: {
        fullName: 'Nguyễn Văn An',
        school: 'ĐH Khoa học Tự nhiên - ĐHQG TP.HCM (HCMUS)',
        username: 'NguyenVanAn',
        transferNote: 'CK Techcombank',
        paymentConfirmed: true,
      },
    });
    expect(regRes.statusCode).toBe(201);
    const reg = regRes.json();
    expect(reg.username).toBe('nguyenvanan');
    expect(reg.status).toBe('pending');
    expect(reg.referenceCode).toMatch(/^DK-/);
    expect(reg.claimCode).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    // Không cho gửi trùng pending username
    const dupRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: CSRF_HEADERS,
      payload: {
        fullName: 'Người khác',
        school: 'Đã đi làm',
        username: 'nguyenvanan',
        paymentConfirmed: true,
      },
    });
    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.json().error.code).toBe('REGISTRATION_PENDING');

    // 2. Tra cứu khi đang chờ duyệt
    const statusPending = await app.inject({
      method: 'POST',
      url: '/api/auth/register/status',
      headers: CSRF_HEADERS,
      payload: { username: 'nguyenvanan', claimCode: reg.claimCode },
    });
    expect(statusPending.statusCode).toBe(200);
    expect(statusPending.json().status).toBe('pending');
    expect(statusPending.json().issuedPassword).toBeNull();

    // Sai mã tra cứu -> 404
    const badLookup = await app.inject({
      method: 'POST',
      url: '/api/auth/register/status',
      headers: CSRF_HEADERS,
      payload: { username: 'nguyenvanan', claimCode: 'AAAA-BBBB-CCCC' },
    });
    expect(badLookup.statusCode).toBe(404);

    // 3. Admin xem danh sách yêu cầu đăng ký & duyệt
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/admin/registrations',
      headers: { cookie: admin.cookie },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json()).toHaveLength(1);
    expect(listRes.json()[0].school).toBe('ĐH Khoa học Tự nhiên - ĐHQG TP.HCM (HCMUS)');

    const approveRes = await app.inject({
      method: 'POST',
      url: `/api/admin/registrations/${reg.id}/approve`,
      headers: { ...CSRF_HEADERS, cookie: admin.cookie },
    });
    expect(approveRes.statusCode).toBe(200);
    const approved = approveRes.json();
    expect(approved.user.username).toBe('nguyenvanan');
    expect(approved.user.cohort).toBe('ĐH Khoa học Tự nhiên - ĐHQG TP.HCM (HCMUS)');
    expect(approved.tempPassword).toHaveLength(10);

    // 4. Người dùng kiểm tra trạng thái -> nhận đúng mật khẩu (không phân biệt dấu gạch/hoa thường của mã tra cứu)
    const statusApproved = await app.inject({
      method: 'POST',
      url: '/api/auth/register/status',
      headers: CSRF_HEADERS,
      payload: {
        username: 'nguyenvanan',
        claimCode: reg.claimCode.replace(/-/g, '').toLowerCase(),
      },
    });
    expect(statusApproved.statusCode).toBe(200);
    expect(statusApproved.json().status).toBe('approved');
    expect(statusApproved.json().issuedPassword).toBe(approved.tempPassword);
    expect(statusApproved.json().passwordClaimed).toBe(false);

    // 5. Người dùng đăng nhập bằng mật khẩu vừa được trả về
    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: {
        username: 'nguyenvanan',
        password: approved.tempPassword,
      },
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.json().mustChangePassword).toBe(true);

    // Sau khi đăng nhập, mật khẩu lưu tạm được xóa khỏi trạng thái tra cứu
    const statusAfterLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/register/status',
      headers: CSRF_HEADERS,
      payload: { username: 'nguyenvanan', claimCode: reg.claimCode },
    });
    expect(statusAfterLogin.statusCode).toBe(200);
    expect(statusAfterLogin.json().issuedPassword).toBeNull();
    expect(statusAfterLogin.json().passwordClaimed).toBe(true);
  });

  it('từ chối yêu cầu đăng ký sẽ trả lý do và cho phép đăng ký lại', async () => {
    await seedUser(app, { username: 'admin', password: 'AdminPassword1', role: 'admin' });
    const admin = await loginAs(app, 'admin', 'AdminPassword1');

    const regRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: CSRF_HEADERS,
      payload: {
        fullName: 'Lê Minh',
        school: 'Đã đi làm',
        username: 'leminh',
        paymentConfirmed: true,
      },
    });
    const reg = regRes.json();

    const rejectRes = await app.inject({
      method: 'POST',
      url: `/api/admin/registrations/${reg.id}/reject`,
      headers: { ...CSRF_HEADERS, cookie: admin.cookie },
      payload: { reason: 'Chưa thấy giao dịch chuyển khoản' },
    });
    expect(rejectRes.statusCode).toBe(200);

    const statusRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register/status',
      headers: CSRF_HEADERS,
      payload: { username: 'leminh', claimCode: reg.claimCode },
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json().status).toBe('rejected');
    expect(statusRes.json().rejectReason).toBe('Chưa thấy giao dịch chuyển khoản');

    // Cho phép đăng ký lại cùng username sau khi bị từ chối
    const retryRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      headers: CSRF_HEADERS,
      payload: {
        fullName: 'Lê Minh',
        school: 'Đã đi làm',
        username: 'leminh',
        paymentConfirmed: true,
      },
    });
    expect(retryRes.statusCode).toBe(201);
  });

  it('quên mật khẩu -> admin cấp lại mật khẩu -> thu hồi phiên cũ -> trả mật khẩu mới', async () => {
    await seedUser(app, { username: 'admin', password: 'AdminPassword1', role: 'admin' });
    await seedUser(app, {
      username: 'sv09',
      password: 'OldPassword123',
      displayName: 'Trần Bình',
      cohort: 'HCMUT',
    });

    const admin = await loginAs(app, 'admin', 'AdminPassword1');
    const studentOldSession = await loginAs(app, 'sv09', 'OldPassword123');

    // Sinh viên không được xem danh sách yêu cầu admin
    const forbiddenRes = await app.inject({
      method: 'GET',
      url: '/api/admin/password-resets',
      headers: { cookie: studentOldSession.cookie },
    });
    expect(forbiddenRes.statusCode).toBe(403);

    // Gửi yêu cầu quên mật khẩu
    const fpRes = await app.inject({
      method: 'POST',
      url: '/api/auth/forgot-password',
      headers: CSRF_HEADERS,
      payload: {
        username: 'sv09',
        fullName: 'Trần Bình',
        note: 'Quên MK trước buổi thi',
      },
    });
    expect(fpRes.statusCode).toBe(201);
    const fp = fpRes.json();
    expect(fp.referenceCode).toMatch(/^MK-/);

    // Admin xem & duyệt cấp lại mật khẩu
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/admin/password-resets',
      headers: { cookie: admin.cookie },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json()).toHaveLength(1);
    expect(listRes.json()[0].userDisplayName).toBe('Trần Bình');

    const approvals = await Promise.all([0, 1].map(() => app.inject({
      method: 'POST',
      url: `/api/admin/password-resets/${fp.id}/approve`,
      headers: { ...CSRF_HEADERS, cookie: admin.cookie },
    })));
    expect(approvals.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    const approveRes = approvals.find((res) => res.statusCode === 200)!;
    expect(approveRes.statusCode).toBe(200);
    const newPassword = approveRes.json().tempPassword;

    // Phiên cũ bị thu hồi
    const oldMeRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: studentOldSession.cookie },
    });
    expect(oldMeRes.statusCode).toBe(401);

    // Sinh viên tra cứu nhận mật khẩu mới
    const statusRes = await app.inject({
      method: 'POST',
      url: '/api/auth/forgot-password/status',
      headers: CSRF_HEADERS,
      payload: { username: 'sv09', claimCode: fp.claimCode },
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json().status).toBe('approved');
    expect(statusRes.json().issuedPassword).toBe(newPassword);

    // Đăng nhập bằng mật khẩu mới thành công
    const relogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: 'sv09', password: newPassword },
    });
    expect(relogin.statusCode).toBe(200);
    expect(relogin.json().mustChangePassword).toBe(true);
  });
});
