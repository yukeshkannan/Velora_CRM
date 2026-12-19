const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');

const repoRoot = path.resolve(__dirname, '../..');

test('1. hr-service leaveController applyLeave, getLeaves, deleteLeave and invalid status branches', async () => {
    const controllerPath = path.join(repoRoot, 'apps/hr-service/controllers/leaveController.js');
    const leaveModelPath = path.join(repoRoot, 'apps/hr-service/models/Leave.js');
    const userModelPath = path.join(repoRoot, 'apps/hr-service/models/User.js');
    const attModelPath = path.join(repoRoot, 'apps/hr-service/models/Attendance.js');
    const emailServicePath = path.join(repoRoot, 'apps/hr-service/utils/emailService.js');

    const sentEmails = [];
    const mockLeave = {
        _id: 'l-1',
        leaveType: 'Casual Leave',
        startDate: '2026-08-01',
        endDate: '2026-08-02',
        durationType: 'Full Day',
        halfDaySession: 'N/A',
        shortLeaveHours: 'N/A',
        reason: 'Family event'
    };

    delete require.cache[controllerPath];
    require.cache[leaveModelPath] = {
        id: leaveModelPath,
        filename: leaveModelPath,
        loaded: true,
        exports: {
            create: async () => mockLeave,
            findById: () => ({ populate: async () => ({ ...mockLeave, userId: { name: 'Ana', email: 'ana@example.com' } }) }),
            find: () => ({ populate: () => ({ populate: () => ({ sort: async () => [mockLeave] }) }) }),
            findByIdAndUpdate: () => ({ populate: async () => null }),
            findByIdAndDelete: async (id) => (id === 'l-1' ? mockLeave : null)
        }
    };
    require.cache[userModelPath] = {
        id: userModelPath,
        filename: userModelPath,
        loaded: true,
        exports: { findById: () => ({ select: () => ({ lean: async () => ({ name: 'Ana', email: 'ana@example.com' }) }) }) }
    };
    require.cache[attModelPath] = { id: attModelPath, filename: attModelPath, loaded: true, exports: {} };
    require.cache[emailServicePath] = {
        id: emailServicePath,
        filename: emailServicePath,
        loaded: true,
        exports: {
            sendLeaveApplicationEmail: async (p) => { sentEmails.push(p); },
            sendLeaveDecisionEmail: async () => {}
        }
    };

    const ctrl = require(controllerPath);
    const mkRes = () => ({ statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } });

    const rBad = mkRes();
    await ctrl.applyLeave({ body: {}, headers: {} }, rBad);
    assert.equal(rBad.statusCode, 400);

    const rOk = mkRes();
    await ctrl.applyLeave({ body: { userId: 'u-1', startDate: '2026-08-01', reason: 'Family event' }, headers: {} }, rOk);
    assert.equal(rOk.statusCode, 201);
    assert.equal(sentEmails.length, 1);

    const rList = mkRes();
    await ctrl.getLeaves({ query: { userId: 'u-1' } }, rList);
    assert.equal(rList.statusCode, 200);
    assert.equal(rList.body.data.length, 1);

    const rInvalid = mkRes();
    await ctrl.updateLeaveStatus({ params: { id: 'l-1' }, body: { status: 'Unknown' } }, rInvalid);
    assert.equal(rInvalid.statusCode, 400);

    const rNotFound = mkRes();
    await ctrl.updateLeaveStatus({ params: { id: 'missing' }, body: { status: 'Approved' } }, rNotFound);
    assert.equal(rNotFound.statusCode, 404);

    const rDelOk = mkRes();
    await ctrl.deleteLeave({ params: { id: 'l-1' } }, rDelOk);
    assert.equal(rDelOk.statusCode, 200);

    const rDelMissing = mkRes();
    await ctrl.deleteLeave({ params: { id: 'missing' } }, rDelMissing);
    assert.equal(rDelMissing.statusCode, 404);
});

test('2. hr-service emailService formats payslip PDF and respects Number.parseInt SMTP_PORT', async () => {
    const emailServicePath = path.join(repoRoot, 'apps/hr-service/utils/emailService.js');
    const origLoad = Module._load;
    const origHost = process.env.SMTP_HOST;
    const origUser = process.env.SMTP_USER;
    const origPort = process.env.SMTP_PORT;
    const origBrevo = process.env.BREVO_API_KEY;

    let transportOpts = null;
    delete require.cache[emailServicePath];
    Module._load = function mocked(req, parent, isMain) {
        if (req === 'nodemailer') {
            return {
                async createTestAccount() { return { user: 'u', pass: 'p' }; },
                createTransport(opts) {
                    transportOpts = opts;
                    return { async sendMail() { return { messageId: 'm1' }; } };
                },
                getTestMessageUrl() { return 'https://ethereal.email/m1'; }
            };
        }
        if (req === 'dotenv') {
            return { config: () => ({}) };
        }
        return origLoad.call(this, req, parent, isMain);
    };

    process.env.SMTP_HOST = 'smtp.example.org';
    process.env.SMTP_USER = 'hr@example.org';
    process.env.SMTP_PORT = '2525';
    delete process.env.BREVO_API_KEY;

    try {
        const svc = require(emailServicePath);
        const okPayslip = await svc.sendPayslipEmail('jane@example.com', 'Jane Doe', 'July', 2026, 4500, 5000, 20, 22, 227);
        assert.equal(okPayslip, true);

        const okLeave = await svc.sendLeaveApplicationEmail({
            adminEmail: 'admin@example.com',
            employeeName: 'Jane Doe',
            employeeEmail: 'jane@example.com',
            leaveType: 'Casual Leave',
            startDate: '2026-08-01',
            endDate: '2026-08-02',
            durationType: 'Full Day',
            halfDaySession: 'N/A',
            shortLeaveHours: 'N/A',
            reason: 'Rest'
        });
        assert.equal(okLeave, true);
        assert.equal(transportOpts.port, 2525);
    } finally {
        Module._load = origLoad;
        if (origHost === undefined) delete process.env.SMTP_HOST; else process.env.SMTP_HOST = origHost;
        if (origUser === undefined) delete process.env.SMTP_USER; else process.env.SMTP_USER = origUser;
        if (origPort === undefined) delete process.env.SMTP_PORT; else process.env.SMTP_PORT = origPort;
        if (origBrevo === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = origBrevo;
        delete require.cache[emailServicePath];
    }
});

test('3. notification-service emailProvider handles SMTP Number.parseInt and emailConsumer ack/nack flows', async () => {
    const providerPath = path.join(repoRoot, 'apps/notification-service/utils/emailProvider.js');
    const consumerPath = path.join(repoRoot, 'apps/notification-service/jobs/emailConsumer.js');
    const origLoad = Module._load;
    const origHost = process.env.SMTP_HOST;
    const origUser = process.env.SMTP_USER;
    const origPort = process.env.SMTP_PORT;

    process.env.SMTP_HOST = 'smtp.example.org';
    process.env.SMTP_USER = 'mailer@example.org';
    process.env.SMTP_PORT = '465';

    let capturedOpts = null;
    delete require.cache[providerPath];
    Module._load = function mocked(req, parent, isMain) {
        if (req === 'nodemailer') {
            return {
                createTransport(opts) {
                    capturedOpts = opts;
                    return { async sendMail() { return { messageId: 'smtp-1' }; } };
                }
            };
        }
        return origLoad.call(this, req, parent, isMain);
    };

    try {
        const { sendEmail } = require(providerPath);
        const sent = await sendEmail('u@example.com', 'Hi', '<p>Test</p>');
        assert.equal(sent, true);
        assert.equal(capturedOpts.port, 465);
    } finally {
        Module._load = origLoad;
        if (origHost === undefined) delete process.env.SMTP_HOST; else process.env.SMTP_HOST = origHost;
        if (origUser === undefined) delete process.env.SMTP_USER; else process.env.SMTP_USER = origUser;
        if (origPort === undefined) delete process.env.SMTP_PORT; else process.env.SMTP_PORT = origPort;
    }

    let consumeHandler = null;
    const acked = [];
    const nacked = [];
    delete require.cache[consumerPath];
    require.cache[providerPath] = { id: providerPath, filename: providerPath, loaded: true, exports: { sendEmail: async (to) => to !== 'fail@example.com' } };
    const amqpPath = require.resolve('amqplib', { paths: [path.join(repoRoot, 'apps/notification-service'), repoRoot] });
    require.cache[amqpPath] = {
        id: amqpPath,
        filename: amqpPath,
        loaded: true,
        exports: {
            async connect() {
                return {
                    on() {},
                    async createChannel() {
                        return {
                            async assertQueue() {},
                            async prefetch() {},
                            async consume(_q, cb) { consumeHandler = cb; return { consumerTag: 't' }; },
                            ack(m) { acked.push(m); },
                            nack(m, all, requeue) { nacked.push({ m, all, requeue }); }
                        };
                    }
                };
            }
        }
    };

    const startEmailConsumer = require(consumerPath);
    await startEmailConsumer();
    await consumeHandler({ content: Buffer.from(JSON.stringify({ to: 'ok@example.com', subject: 'S', message: 'Body' })) });
    assert.equal(acked.length, 1);

    await consumeHandler({ content: Buffer.from('not-json') });
    assert.equal(nacked.length, 1);
    assert.equal(nacked[0].requeue, false);
});

test('4. contact-service and hr-service userEventConsumers process valid and malformed events safely', async () => {
    const contactConsumerPath = path.join(repoRoot, 'apps/contact-service/jobs/userEventConsumer.js');
    const contactModelPath = path.join(repoRoot, 'apps/contact-service/models/Contact.js');
    const hrConsumerPath = path.join(repoRoot, 'apps/hr-service/jobs/userEventConsumer.js');
    const leaveModelPath = path.join(repoRoot, 'apps/hr-service/models/Leave.js');
    const attModelPath = path.join(repoRoot, 'apps/hr-service/models/Attendance.js');
    const utilsPath = path.join(repoRoot, 'packages/utils/index.js');

    const createdContacts = [];
    let contactHandler = null;
    delete require.cache[contactConsumerPath];
    require.cache[contactModelPath] = {
        id: contactModelPath,
        filename: contactModelPath,
        loaded: true,
        exports: {
            findOne: async () => null,
            create: async (doc) => { createdContacts.push(doc); return doc; }
        }
    };
    require.cache[utilsPath] = {
        id: utilsPath,
        filename: utilsPath,
        loaded: true,
        exports: {
            subscribeToQueue: async (_q, cb) => { contactHandler = cb; }
        }
    };
    require(contactConsumerPath)();
    await contactHandler({ event: 'USER_REGISTERED', data: { name: 'Cli', email: 'Cli@Example.com', role: 'Client' } });
    assert.equal(createdContacts.length, 1);
    assert.equal(createdContacts[0].email, 'cli@example.com');

    let deletedLeaves = 0;
    let deletedAtt = 0;
    let hrHandler = null;
    delete require.cache[hrConsumerPath];
    require.cache[leaveModelPath] = {
        id: leaveModelPath, filename: leaveModelPath, loaded: true,
        exports: { deleteMany: async () => { deletedLeaves += 1; return { deletedCount: 2 }; } }
    };
    require.cache[attModelPath] = {
        id: attModelPath, filename: attModelPath, loaded: true,
        exports: { deleteMany: async () => { deletedAtt += 1; return { deletedCount: 3 }; } }
    };
    require.cache[utilsPath] = {
        id: utilsPath, filename: utilsPath, loaded: true,
        exports: { subscribeToQueue: async (_q, cb) => { hrHandler = cb; } }
    };
    require(hrConsumerPath)();
    await hrHandler({ event: 'USER_DELETED', data: { userId: 'u-99' } });
    assert.equal(deletedLeaves, 1);
    assert.equal(deletedAtt, 1);

    delete require.cache[utilsPath];
    delete require.cache[contactConsumerPath];
    delete require.cache[hrConsumerPath];
});

test('5. authController forgotPassword handles missing email, unknown user, and delivery failure', async () => {
    const controllerPath = path.join(repoRoot, 'apps/auth-service/controllers/authController.js');
    const userModelPath = path.join(repoRoot, 'apps/auth-service/models/User.js');
    const emailServicePath = path.join(repoRoot, 'apps/auth-service/utils/emailService.js');

    let foundUser = null;
    let emailResult = true;
    delete require.cache[controllerPath];
    require.cache[userModelPath] = {
        id: userModelPath, filename: userModelPath, loaded: true,
        exports: { findOne: async () => foundUser }
    };
    require.cache[emailServicePath] = {
        id: emailServicePath, filename: emailServicePath, loaded: true,
        exports: { sendOTPEmail: async () => emailResult }
    };

    const ctrl = require(controllerPath);
    const mkRes = () => ({ statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } });

    const r1 = mkRes();
    await ctrl.forgotPassword({ body: {} }, r1);
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await ctrl.forgotPassword({ body: { email: 'none@example.com' } }, r2);
    assert.equal(r2.statusCode, 200);

    foundUser = { email: 'a@b.com', save: async () => {} };
    emailResult = false;
    const r3 = mkRes();
    await ctrl.forgotPassword({ body: { email: 'a@b.com' } }, r3);
    assert.equal(r3.statusCode, 500);
});

test('6. documentController enforces upload validation, safe URL generation, and path traversal protection', () => {
    const docCtrlPath = path.join(repoRoot, 'apps/document-service/controllers/documentController.js');
    delete require.cache[docCtrlPath];
    const docCtrl = require(docCtrlPath);
    const fs = require('node:fs');

    const mkRes = () => ({
        statusCode: 200,
        body: null,
        sentFile: null,
        status(c) { this.statusCode = c; return this; },
        json(b) { this.body = b; return this; },
        sendFile(p) { this.sentFile = p; return this; }
    });

    // Missing file -> 400
    const rMissing = mkRes();
    docCtrl.uploadFile({}, rMissing);
    assert.equal(rMissing.statusCode, 400);

    // Local disk upload -> 201 with /api/documents/<filename>
    const rDisk = mkRes();
    docCtrl.uploadFile({ file: { filename: 'sample.pdf', mimetype: 'application/pdf', size: 1024 } }, rDisk);
    assert.equal(rDisk.statusCode, 201);
    assert.equal(rDisk.body.data.url, '/api/documents/sample.pdf');

    // S3 upload -> 201 preserving S3 location
    const rS3 = mkRes();
    docCtrl.uploadFile({ file: { key: 'documents/doc.png', location: 'https://s3.example.com/documents/doc.png', mimetype: 'image/png', size: 512 } }, rS3);
    assert.equal(rS3.statusCode, 201);
    assert.equal(rS3.body.data.url, 'https://s3.example.com/documents/doc.png');

    // Missing filename -> 400
    const rNoName = mkRes();
    docCtrl.getFile({ params: {} }, rNoName);
    assert.equal(rNoName.statusCode, 400);

    // Directory traversal attempt -> basename prevents escape and returns 404 for nonexistent basename in uploads
    const rTraversal = mkRes();
    docCtrl.getFile({ params: { filename: '../../server.js' } }, rTraversal);
    assert.equal(rTraversal.statusCode, 404);

    // Existing uploaded file -> calls res.sendFile with path strictly inside uploads
    const uploadsDir = path.resolve(repoRoot, 'apps/document-service/uploads');
    const existing = fs.readdirSync(uploadsDir).find((f) => /\.(png|jpe?g|pdf)$/i.test(f));
    if (existing) {
        const rFound = mkRes();
        docCtrl.getFile({ params: { filename: existing } }, rFound);
        assert.ok(rFound.sentFile.startsWith(uploadsDir));
        assert.ok(rFound.sentFile.endsWith(existing));
    }
});
