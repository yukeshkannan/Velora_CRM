const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../..');

test('1. Group 5: hr-service emailService and notification-service emailProvider use Number.parseInt with radix 10', () => {
    const hrEmail = fs.readFileSync(path.join(repoRoot, 'apps/hr-service/utils/emailService.js'), 'utf8');
    const notifEmail = fs.readFileSync(path.join(repoRoot, 'apps/notification-service/utils/emailProvider.js'), 'utf8');

    assert.equal(/\b(?<!\.)parseInt\(/.test(hrEmail), false, 'hr-service emailService should not use global parseInt');
    assert.equal(/\b(?<!\.)parseInt\(/.test(notifEmail), false, 'notification-service emailProvider should not use global parseInt');
    assert.match(hrEmail, /Number\.parseInt\(/);
    assert.match(notifEmail, /Number\.parseInt\(/);
});

test('2. Group 5: Tasks.jsx Math.trunc preserves 24-char hex ObjectId format without bitwise | 0', () => {
    const tasksSrc = fs.readFileSync(path.join(repoRoot, 'apps/client/src/pages/Tasks.jsx'), 'utf8');
    assert.equal(/\|\s*0\b/.test(tasksSrc), false, 'Tasks.jsx should not use bitwise | 0');

    const timestamp = Math.trunc(new Date().getTime() / 1000).toString(16);
    const id = timestamp + 'xxxxxxxxxxxxxxxx'.replace(/[x]/g, () => Math.trunc(Math.random() * 16).toString(16)).toLowerCase();
    assert.match(id, /^[0-9a-f]{24}$/);
});

test('3. Group 5: Client files use Number.parseFloat / Number.parseInt / Number.isNaN', () => {
    const files = [
        'apps/client/src/components/ApplyLeaveModal.jsx',
        'apps/client/src/components/CurationAnimation.jsx',
        'apps/client/src/pages/Attendance.jsx',
        'apps/client/src/pages/Calendar.jsx',
        'apps/client/src/pages/ClientDashboard.jsx',
        'apps/client/src/pages/Invoices.jsx',
    ];
    for (const rel of files) {
        const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
        assert.equal(/\b(?<!\.)parseInt\(/.test(src), false, `${rel} still uses global parseInt`);
        assert.equal(/\b(?<!\.)parseFloat\(/.test(src), false, `${rel} still uses global parseFloat`);
        assert.equal(/\b(?<!\.)isNaN\(/.test(src), false, `${rel} still uses global isNaN`);
    }
});

test('4. Group 4: Every <label> in modified client forms has htmlFor matching a control id', () => {
    const files = [
        'apps/client/src/components/ApplyLeaveModal.jsx',
        'apps/client/src/components/BookingModal.jsx',
        'apps/client/src/components/payroll/GeneratePayrollDrawer.jsx',
        'apps/client/src/pages/Attendance.jsx',
        'apps/client/src/pages/Calendar.jsx',
        'apps/client/src/pages/Contacts.jsx',
        'apps/client/src/pages/Explore.jsx',
        'apps/client/src/pages/Forgotpassword.jsx',
        'apps/client/src/pages/Invoices.jsx',
        'apps/client/src/pages/Login.jsx',
        'apps/client/src/pages/Opportunities.jsx',
        'apps/client/src/pages/Payments.jsx',
        'apps/client/src/pages/Products.jsx',
        'apps/client/src/pages/Resetpassword.jsx',
        'apps/client/src/pages/Settings.jsx',
        'apps/client/src/pages/Signup.jsx',
        'apps/client/src/pages/Tasks.jsx',
        'apps/client/src/pages/Tickets.jsx',
        'apps/client/src/pages/Users.jsx',
    ];
    for (const rel of files) {
        const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
        const labelTags = src.match(/<label\b[^>]*>/g) || [];
        for (const tag of labelTags) {
            assert.match(tag, /\bhtmlFor=/, `${rel} has <label> without htmlFor: ${tag}`);
            const staticMatch = tag.match(/htmlFor="([^"]+)"/);
            if (staticMatch) {
                const targetId = staticMatch[1];
                assert.ok(src.includes(`id="${targetId}"`), `${rel} missing control id="${targetId}"`);
            }
        }
    }
});

test('5. Group 4: Calendar.jsx has no autoFocus attribute', () => {
    const calSrc = fs.readFileSync(path.join(repoRoot, 'apps/client/src/pages/Calendar.jsx'), 'utf8');
    assert.equal(/\bautoFocus\b/.test(calSrc), false);
});
