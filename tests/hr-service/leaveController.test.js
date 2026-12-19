const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const controllerPath = path.resolve(__dirname, '../../apps/hr-service/controllers/leaveController.js');
const leaveModelPath = path.resolve(__dirname, '../../apps/hr-service/models/Leave.js');
const userModelPath = path.resolve(__dirname, '../../apps/hr-service/models/User.js');
const attendanceModelPath = path.resolve(__dirname, '../../apps/hr-service/models/Attendance.js');
const emailServicePath = path.resolve(__dirname, '../../apps/hr-service/utils/emailService.js');

function loadControllerWithMocks({ leavesById, existingAttendance = [], emailCalls = [] }) {
    const createdAttendance = [];
    const savedAttendance = [];
    const findOneCalls = [];

    const mockLeaveModel = {
        findByIdAndUpdate(id, update) {
            const record = leavesById.get(id) || null;
            const populated = record
                ? {
                    ...record,
                    status: update.status,
                    reviewedBy: update.reviewedBy,
                    adminComment: update.adminComment ?? ''
                }
                : null;
            return {
                populate: async () => populated
            };
        }
    };

    const mockUserModel = {
        findById() {
            return {
                select() {
                    return {
                        lean: async () => null
                    };
                }
            };
        }
    };

    const mockAttendanceModel = {
        async findOne(query) {
            findOneCalls.push(query);
            const match = existingAttendance.find((att) => (
                att.userId === query.userId &&
                att.date >= query.date.$gte &&
                att.date < query.date.$lt
            ));
            if (!match) return null;
            return {
                ...match,
                async save() {
                    savedAttendance.push({
                        userId: this.userId,
                        date: this.date,
                        status: this.status,
                        totalHours: this.totalHours
                    });
                    return this;
                }
            };
        },
        async create(doc) {
            createdAttendance.push(doc);
            return doc;
        }
    };

    const mockEmailService = {
        async sendLeaveApplicationEmail(payload) {
            emailCalls.push({ type: 'application', payload });
        },
        async sendLeaveDecisionEmail(payload) {
            emailCalls.push({ type: 'decision', payload });
        }
    };

    delete require.cache[controllerPath];
    require.cache[leaveModelPath] = { id: leaveModelPath, filename: leaveModelPath, loaded: true, exports: mockLeaveModel };
    require.cache[userModelPath] = { id: userModelPath, filename: userModelPath, loaded: true, exports: mockUserModel };
    require.cache[attendanceModelPath] = { id: attendanceModelPath, filename: attendanceModelPath, loaded: true, exports: mockAttendanceModel };
    require.cache[emailServicePath] = { id: emailServicePath, filename: emailServicePath, loaded: true, exports: mockEmailService };

    const controller = require(controllerPath);
    return { controller, createdAttendance, savedAttendance, findOneCalls, emailCalls };
}

function createMockRes() {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
    return res;
}

function formatLocalYMD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

test('1. Single-day approved leave creates one Attendance record with Leave status and 8 hours', async () => {
    const leavesById = new Map([
        ['leave-1', {
            _id: 'leave-1',
            userId: { _id: 'user-1', name: 'Alice', email: 'alice@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 15, 0, 0, 0),
            endDate: new Date(2026, 6, 15, 0, 0, 0),
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance, savedAttendance, emailCalls } = loadControllerWithMocks({ leavesById });
    const req = { params: { id: 'leave-1' }, body: { status: 'Approved', reviewedBy: 'admin-1', adminComment: 'OK' } };
    const res = createMockRes();

    await controller.updateLeaveStatus(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(createdAttendance.length, 1);
    assert.equal(savedAttendance.length, 0);
    assert.equal(formatLocalYMD(createdAttendance[0].date), '2026-07-15');
    assert.equal(createdAttendance[0].status, 'Leave');
    assert.equal(createdAttendance[0].totalHours, 8.0);
    assert.equal(createdAttendance[0].checkOut.getTime() - createdAttendance[0].checkIn.getTime(), 8 * 3600 * 1000);
    assert.equal(emailCalls.length, 1);
});

test('2. Multi-day approved leave creates consecutive daily Attendance records', async () => {
    const leavesById = new Map([
        ['leave-2', {
            _id: 'leave-2',
            userId: { _id: 'user-2', name: 'Bob', email: 'bob@example.com' },
            leaveType: 'Sick Leave',
            startDate: new Date(2026, 6, 10, 9, 0, 0),
            endDate: new Date(2026, 6, 12, 18, 0, 0),
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance } = loadControllerWithMocks({ leavesById });
    const req = { params: { id: 'leave-2' }, body: { status: 'Approved', reviewedBy: 'admin-1' } };
    const res = createMockRes();

    await controller.updateLeaveStatus(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(createdAttendance.map((d) => formatLocalYMD(d.date)), [
        '2026-07-10',
        '2026-07-11',
        '2026-07-12'
    ]);
    for (const rec of createdAttendance) {
        assert.equal(rec.date.getHours(), 0);
        assert.equal(rec.status, 'Leave');
        assert.equal(rec.totalHours, 8.0);
    }
});

test('3. Half-day approved leave records Half-Day status and 4.0 totalHours', async () => {
    const leavesById = new Map([
        ['leave-3', {
            _id: 'leave-3',
            userId: { _id: 'user-3', name: 'Cara', email: 'cara@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 20, 0, 0, 0),
            endDate: new Date(2026, 6, 20, 0, 0, 0),
            durationType: 'Half Day'
        }]
    ]);

    const { controller, createdAttendance } = loadControllerWithMocks({ leavesById });
    const req = { params: { id: 'leave-3' }, body: { status: 'Approved', reviewedBy: 'admin-1' } };
    const res = createMockRes();

    await controller.updateLeaveStatus(req, res);

    assert.equal(createdAttendance.length, 1);
    assert.equal(createdAttendance[0].status, 'Half-Day');
    assert.equal(createdAttendance[0].totalHours, 4.0);
    assert.equal(createdAttendance[0].checkOut.getTime() - createdAttendance[0].checkIn.getTime(), 4 * 3600 * 1000);
});

test('4. Work-from-home approved leave records Present status', async () => {
    const leavesById = new Map([
        ['leave-4a', {
            _id: 'leave-4a',
            userId: { _id: 'user-4', name: 'Dan', email: 'dan@example.com' },
            leaveType: 'Work From Home',
            startDate: new Date(2026, 6, 21, 0, 0, 0),
            endDate: new Date(2026, 6, 21, 0, 0, 0),
            durationType: 'Full Day'
        }],
        ['leave-4b', {
            _id: 'leave-4b',
            userId: { _id: 'user-4', name: 'Dan', email: 'dan@example.com' },
            leaveType: 'WFH',
            startDate: new Date(2026, 6, 22, 0, 0, 0),
            endDate: new Date(2026, 6, 22, 0, 0, 0),
            durationType: 'Half Day'
        }]
    ]);

    const { controller, createdAttendance } = loadControllerWithMocks({ leavesById });
    await controller.updateLeaveStatus(
        { params: { id: 'leave-4a' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        createMockRes()
    );
    await controller.updateLeaveStatus(
        { params: { id: 'leave-4b' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        createMockRes()
    );

    assert.equal(createdAttendance.length, 2);
    assert.equal(createdAttendance[0].status, 'Present');
    assert.equal(createdAttendance[0].totalHours, 8.0);
    assert.equal(createdAttendance[1].status, 'Present');
    assert.equal(createdAttendance[1].totalHours, 4.0);
});

test('5. Existing attendance record is updated preserving max totalHours', async () => {
    const leavesById = new Map([
        ['leave-5', {
            _id: 'leave-5',
            userId: { _id: 'user-5', name: 'Eve', email: 'eve@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 24, 0, 0, 0),
            endDate: new Date(2026, 6, 25, 0, 0, 0),
            durationType: 'Full Day'
        }]
    ]);
    const existingAttendance = [
        { userId: 'user-5', date: new Date(2026, 6, 24, 0, 0, 0), status: 'Absent', totalHours: 2 },
        { userId: 'user-5', date: new Date(2026, 6, 25, 0, 0, 0), status: 'Present', totalHours: 10 }
    ];

    const { controller, createdAttendance, savedAttendance } = loadControllerWithMocks({
        leavesById,
        existingAttendance
    });
    const res = createMockRes();

    await controller.updateLeaveStatus(
        { params: { id: 'leave-5' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(createdAttendance.length, 0);
    assert.equal(savedAttendance.length, 2);
    assert.equal(savedAttendance[0].status, 'Leave');
    assert.equal(savedAttendance[0].totalHours, 8.0);
    assert.equal(savedAttendance[1].status, 'Leave');
    assert.equal(savedAttendance[1].totalHours, 10);
});

test('6. Rejected and Pending leave statuses do not create or update attendance records', async () => {
    const leavesById = new Map([
        ['leave-6a', {
            _id: 'leave-6a',
            userId: { _id: 'user-6', name: 'Frank', email: 'frank@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 26, 0, 0, 0),
            endDate: new Date(2026, 6, 28, 0, 0, 0),
            durationType: 'Full Day'
        }],
        ['leave-6b', {
            _id: 'leave-6b',
            userId: { _id: 'user-6', name: 'Frank', email: 'frank@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 29, 0, 0, 0),
            endDate: new Date(2026, 6, 30, 0, 0, 0),
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance, savedAttendance, findOneCalls } = loadControllerWithMocks({ leavesById });

    const resRejected = createMockRes();
    await controller.updateLeaveStatus(
        { params: { id: 'leave-6a' }, body: { status: 'Rejected', reviewedBy: 'admin-1' } },
        resRejected
    );

    const resPending = createMockRes();
    await controller.updateLeaveStatus(
        { params: { id: 'leave-6b' }, body: { status: 'Pending', reviewedBy: 'admin-1' } },
        resPending
    );

    assert.equal(resRejected.statusCode, 200);
    assert.equal(resPending.statusCode, 200);
    assert.equal(findOneCalls.length, 0);
    assert.equal(createdAttendance.length, 0);
    assert.equal(savedAttendance.length, 0);
});

test('7. Month and year boundaries roll across dates accurately', async () => {
    const leavesById = new Map([
        ['leave-month', {
            _id: 'leave-month',
            userId: { _id: 'user-7', name: 'Grace', email: 'grace@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 1, 27, 0, 0, 0), // Feb 27, 2026 (non-leap)
            endDate: new Date(2026, 2, 2, 0, 0, 0),    // Mar 2, 2026
            durationType: 'Full Day'
        }],
        ['leave-year', {
            _id: 'leave-year',
            userId: { _id: 'user-7', name: 'Grace', email: 'grace@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 11, 30, 0, 0, 0), // Dec 30, 2026
            endDate: new Date(2027, 0, 2, 0, 0, 0),     // Jan 2, 2027
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance } = loadControllerWithMocks({ leavesById });
    await controller.updateLeaveStatus(
        { params: { id: 'leave-month' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        createMockRes()
    );
    await controller.updateLeaveStatus(
        { params: { id: 'leave-year' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        createMockRes()
    );

    assert.deepEqual(createdAttendance.map((d) => formatLocalYMD(d.date)), [
        '2026-02-27',
        '2026-02-28',
        '2026-03-01',
        '2026-03-02',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02'
    ]);
});

test('8. Invalid and reversed date ranges terminate safely with zero records', async () => {
    const leavesById = new Map([
        ['leave-invalid', {
            _id: 'leave-invalid',
            userId: { _id: 'user-8', name: 'Hank', email: 'hank@example.com' },
            leaveType: 'Casual Leave',
            startDate: 'not-a-valid-date',
            endDate: '2026-07-10',
            durationType: 'Full Day'
        }],
        ['leave-reversed', {
            _id: 'leave-reversed',
            userId: { _id: 'user-8', name: 'Hank', email: 'hank@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 20, 0, 0, 0),
            endDate: new Date(2026, 6, 15, 0, 0, 0),
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance, findOneCalls } = loadControllerWithMocks({ leavesById });

    const resInvalid = createMockRes();
    await controller.updateLeaveStatus(
        { params: { id: 'leave-invalid' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        resInvalid
    );

    const resReversed = createMockRes();
    await controller.updateLeaveStatus(
        { params: { id: 'leave-reversed' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        resReversed
    );

    assert.equal(resInvalid.statusCode, 200);
    assert.equal(resReversed.statusCode, 200);
    assert.equal(findOneCalls.length, 0);
    assert.equal(createdAttendance.length, 0);
});

test('9. Loop terminates cleanly with exact iteration count for a 31-day span', async () => {
    const leavesById = new Map([
        ['leave-31', {
            _id: 'leave-31',
            userId: { _id: 'user-9', name: 'Ivy', email: 'ivy@example.com' },
            leaveType: 'Casual Leave',
            startDate: new Date(2026, 6, 1, 0, 0, 0),
            endDate: new Date(2026, 6, 31, 0, 0, 0),
            durationType: 'Full Day'
        }]
    ]);

    const { controller, createdAttendance, findOneCalls } = loadControllerWithMocks({ leavesById });
    const startMs = Date.now();
    await controller.updateLeaveStatus(
        { params: { id: 'leave-31' }, body: { status: 'Approved', reviewedBy: 'admin-1' } },
        createMockRes()
    );
    const elapsedMs = Date.now() - startMs;

    assert.equal(findOneCalls.length, 31);
    assert.equal(createdAttendance.length, 31);
    assert.ok(elapsedMs < 2000, `Expected rapid termination, took ${elapsedMs}ms`);
});

test('10. Timezone / DST spring-forward and fall-back boundaries preserve local calendar days', () => {
    const script = `
        const assert = require('node:assert/strict');
        const path = require('node:path');
        const controllerPath = ${JSON.stringify(controllerPath)};
        const leaveModelPath = ${JSON.stringify(leaveModelPath)};
        const userModelPath = ${JSON.stringify(userModelPath)};
        const attendanceModelPath = ${JSON.stringify(attendanceModelPath)};
        const emailServicePath = ${JSON.stringify(emailServicePath)};

        const created = [];
        const leavesById = new Map([
            ['dst-spring', {
                _id: 'dst-spring',
                userId: { _id: 'u-dst', name: 'DST', email: 'dst@example.com' },
                leaveType: 'Casual Leave',
                startDate: new Date(2026, 2, 7, 0, 0, 0), // Mar 7, 2026 (DST spring forward Mar 8 in America/New_York)
                endDate: new Date(2026, 2, 9, 0, 0, 0),   // Mar 9, 2026
                durationType: 'Full Day'
            }],
            ['dst-fall', {
                _id: 'dst-fall',
                userId: { _id: 'u-dst', name: 'DST', email: 'dst@example.com' },
                leaveType: 'Casual Leave',
                startDate: new Date(2026, 9, 31, 0, 0, 0), // Oct 31, 2026 (DST fall back Nov 1 in America/New_York)
                endDate: new Date(2026, 10, 2, 0, 0, 0),  // Nov 2, 2026
                durationType: 'Full Day'
            }]
        ]);

        require.cache[leaveModelPath] = { id: leaveModelPath, filename: leaveModelPath, loaded: true, exports: {
            findByIdAndUpdate: (id, u) => ({ populate: async () => ({ ...leavesById.get(id), status: u.status }) })
        }};
        require.cache[userModelPath] = { id: userModelPath, filename: userModelPath, loaded: true, exports: {} };
        require.cache[attendanceModelPath] = { id: attendanceModelPath, filename: attendanceModelPath, loaded: true, exports: {
            findOne: async () => null,
            create: async (doc) => { created.push(doc); return doc; }
        }};
        require.cache[emailServicePath] = { id: emailServicePath, filename: emailServicePath, loaded: true, exports: {
            sendLeaveApplicationEmail: async () => {},
            sendLeaveDecisionEmail: async () => {}
        }};

        const ctrl = require(controllerPath);
        const mkRes = () => ({ statusCode: 200, status(c){ this.statusCode=c; return this; }, json(b){ this.body=b; return this; } });
        const fmt = (d) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');

        (async () => {
            await ctrl.updateLeaveStatus({ params: { id: 'dst-spring' }, body: { status: 'Approved', reviewedBy: 'a' } }, mkRes());
            await ctrl.updateLeaveStatus({ params: { id: 'dst-fall' }, body: { status: 'Approved', reviewedBy: 'a' } }, mkRes());
            assert.deepEqual(created.map((c) => fmt(c.date)), [
                '2026-03-07', '2026-03-08', '2026-03-09',
                '2026-10-31', '2026-11-01', '2026-11-02'
            ]);
            for (const c of created) {
                assert.equal(c.date.getHours(), 0);
                assert.equal(c.date.getMinutes(), 0);
            }
        })().catch((err) => { console.error(err); process.exit(1); });
    `;

    execFileSync(process.execPath, ['-e', script], {
        env: { ...process.env, TZ: 'America/New_York' },
        stdio: 'pipe'
    });
});
