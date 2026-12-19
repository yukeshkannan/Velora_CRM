const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cors = require('cors');

const repoRoot = path.resolve(__dirname, '../..');

test('1. Contact schema email regex preserves valid/invalid formats and resists ReDoS', () => {
    const Contact = require(path.join(repoRoot, 'apps/contact-service/models/Contact.js'));
    const emailPath = Contact.schema.path('email');
    const validator = emailPath.validators.find((v) => v.type === 'regexp');
    assert.ok(validator, 'Expected regexp validator on Contact.email');
    const validateEmail = (val) => validator.validator(val);

    const validEmails = [
        'john@example.com',
        'john.doe@company.co.uk',
        'first-last_123@sub-domain.org',
        'a@b.io'
    ];
    for (const email of validEmails) {
        assert.equal(validateEmail(email), true, `Expected valid email to pass: ${email}`);
    }

    const emptyErr = new Contact({ name: 'Test', email: '' }).validateSync();
    assert.ok(emptyErr?.errors?.email, 'Expected empty email to fail Mongoose required validation');

    const invalidEmails = [
        'plainaddress',
        '@domain.com',
        'user@',
        'user@domain',
        'user@domain.c',
        'user@domain.abcd',
        'user..name@domain.com',
        'user.-name@domain.com',
        'user@domain..com'
    ];
    for (const email of invalidEmails) {
        assert.equal(validateEmail(email), false, `Expected invalid email to fail: ${email}`);
        const syncErr = new Contact({ name: 'Test', email }).validateSync();
        assert.ok(syncErr?.errors?.email, `Expected Mongoose validation error for: ${email}`);
    }

    const redosPayloads = [
        'a'.repeat(30000) + '!',
        'a@' + 'a'.repeat(30000) + '!',
        'a.'.repeat(15000) + '!',
        'a@' + 'b.'.repeat(15000) + '!'
    ];
    for (const payload of redosPayloads) {
        const start = performance.now();
        const result = validateEmail(payload);
        const elapsedMs = performance.now() - start;
        assert.equal(result, false);
        assert.ok(elapsedMs < 50, `ReDoS check exceeded 50ms (${elapsedMs.toFixed(2)}ms)`);
    }
});

test('2. Auth controller forgotPassword generates cryptographic 6-digit OTPs with 10m expiry', async () => {
    const controllerPath = path.join(repoRoot, 'apps/auth-service/controllers/authController.js');
    const userModelPath = path.join(repoRoot, 'apps/auth-service/models/User.js');
    const emailServicePath = path.join(repoRoot, 'apps/auth-service/utils/emailService.js');

    const sentOtps = [];
    const savedUsers = [];

    delete require.cache[controllerPath];
    require.cache[userModelPath] = {
        id: userModelPath,
        filename: userModelPath,
        loaded: true,
        exports: {
            async findOne({ email }) {
                return {
                    email,
                    resetPasswordOtp: undefined,
                    resetPasswordExpires: undefined,
                    async save() {
                        savedUsers.push({
                            email: this.email,
                            otp: this.resetPasswordOtp,
                            expires: this.resetPasswordExpires
                        });
                    }
                };
            }
        }
    };
    require.cache[emailServicePath] = {
        id: emailServicePath,
        filename: emailServicePath,
        loaded: true,
        exports: {
            async sendOTPEmail(email, otp) {
                sentOtps.push({ email, otp });
                return true;
            }
        }
    };

    const authController = require(controllerPath);

    for (let i = 0; i < 10; i += 1) {
        const res = {
            statusCode: 200,
            body: null,
            status(code) { this.statusCode = code; return this; },
            json(payload) { this.body = payload; return this; }
        };
        const before = Date.now();
        await authController.forgotPassword({ body: { email: 'Test@Example.com' } }, res);
        assert.equal(res.statusCode, 200);
        const record = savedUsers[i];
        assert.match(record.otp, /^\d{6}$/);
        const numericOtp = Number(record.otp);
        assert.ok(numericOtp >= 100000 && numericOtp <= 999999);
        assert.ok(record.expires >= before + 9 * 60 * 1000 && record.expires <= Date.now() + 11 * 60 * 1000);
        assert.equal(sentOtps[i].email, 'test@example.com');
        assert.equal(sentOtps[i].otp, record.otp);
    }
    assert.ok(new Set(sentOtps.map((o) => o.otp)).size > 1, 'Expected non-constant cryptographic OTPs');
});

test('3. getCorsOptions enforces origin allowlist and permits server-to-server requests without Origin', async () => {
    const { getCorsOptions } = require(path.join(repoRoot, 'packages/utils'));
    const origCorsEnv = process.env.CORS_ORIGINS;
    const origClientEnv = process.env.CLIENT_URL;

    try {
        delete process.env.CORS_ORIGINS;
        delete process.env.CLIENT_URL;

        const defaultOpts = getCorsOptions();
        assert.ok(defaultOpts.origin.includes('http://localhost:3000'));
        assert.ok(defaultOpts.origin.includes('http://localhost:5173'));

        process.env.CORS_ORIGINS = 'https://crm.example.com, https://admin.example.com';
        const customOpts = getCorsOptions();
        assert.ok(customOpts.origin.includes('https://crm.example.com'));
        assert.ok(customOpts.origin.includes('https://admin.example.com'));

        const middleware = cors(customOpts);
        const runCors = (originHeader) => new Promise((resolve) => {
            const headers = {};
            const req = {
                method: 'GET',
                headers: originHeader ? { origin: originHeader } : {}
            };
            const res = {
                statusCode: 200,
                setHeader(k, v) { headers[k.toLowerCase()] = v; },
                getHeader(k) { return headers[k.toLowerCase()]; },
                end() { resolve(headers); }
            };
            middleware(req, res, () => resolve(headers));
        });

        const allowedHeaders = await runCors('https://crm.example.com');
        assert.equal(allowedHeaders['access-control-allow-origin'], 'https://crm.example.com');

        const blockedHeaders = await runCors('https://untrusted.example.net');
        assert.equal(blockedHeaders['access-control-allow-origin'], undefined);

        const internalHeaders = await runCors(undefined);
        assert.equal(internalHeaders['access-control-allow-origin'], undefined);
    } finally {
        if (origCorsEnv === undefined) delete process.env.CORS_ORIGINS;
        else process.env.CORS_ORIGINS = origCorsEnv;
        if (origClientEnv === undefined) delete process.env.CLIENT_URL;
        else process.env.CLIENT_URL = origClientEnv;
    }
});

test('4. All 13 backend server.js files disable x-powered-by and configure getCorsOptions', () => {
    const services = [
        'analytics-service', 'auth-service', 'contact-service', 'document-service',
        'gateway', 'hr-service', 'invoice-service', 'notification-service',
        'opportunity-service', 'product-service', 'search-service', 'task-service', 'ticket-service'
    ];
    for (const svc of services) {
        const content = fs.readFileSync(path.join(repoRoot, 'apps', svc, 'server.js'), 'utf8');
        assert.match(content, /app\.disable\(['"]x-powered-by['"]\)/, `${svc} missing x-powered-by disable`);
        assert.match(content, /cors\(getCorsOptions\(\)\)/, `${svc} missing cors(getCorsOptions())`);
    }
});

test('5. All 13 backend Dockerfiles switch to non-root USER node', () => {
    const services = [
        'analytics-service', 'auth-service', 'contact-service', 'document-service',
        'gateway', 'hr-service', 'invoice-service', 'notification-service',
        'opportunity-service', 'product-service', 'search-service', 'task-service', 'ticket-service'
    ];
    for (const svc of services) {
        const content = fs.readFileSync(path.join(repoRoot, 'apps', svc, 'Dockerfile'), 'utf8');
        assert.match(content, /^USER node$/m, `${svc} Dockerfile missing USER node`);
    }
});

test('6. Notification emailProvider uses TLS port 465 secure=true for Ethereal fallback', async () => {
    const providerPath = path.join(repoRoot, 'apps/notification-service/utils/emailProvider.js');
    const nodemailerPath = require.resolve('nodemailer', { paths: [path.join(repoRoot, 'apps/notification-service'), repoRoot] });
    const sibPath = require.resolve('sib-api-v3-sdk', { paths: [path.join(repoRoot, 'apps/notification-service'), repoRoot] });

    const origHost = process.env.SMTP_HOST;
    const origUser = process.env.SMTP_USER;
    const origBrevo = process.env.BREVO_API_KEY;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.BREVO_API_KEY;

    let capturedTransportOpts = null;
    delete require.cache[providerPath];
    require.cache[sibPath] = { id: sibPath, filename: sibPath, loaded: true, exports: {} };
    require.cache[nodemailerPath] = {
        id: nodemailerPath,
        filename: nodemailerPath,
        loaded: true,
        exports: {
            async createTestAccount() { return { user: 'u', pass: 'p' }; },
            createTransport(opts) {
                capturedTransportOpts = opts;
                return { async sendMail() { return { messageId: 'msg-1' }; } };
            },
            getTestMessageUrl() { return 'https://ethereal.email/message/1'; }
        }
    };

    try {
        const { sendEmail } = require(providerPath);
        const sent = await sendEmail('to@example.com', 'Subject', '<p>Hello</p>');
        assert.equal(sent, true);
        assert.equal(capturedTransportOpts.host, 'smtp.ethereal.email');
        assert.equal(capturedTransportOpts.port, 465);
        assert.equal(capturedTransportOpts.secure, true);
    } finally {
        if (origHost !== undefined) process.env.SMTP_HOST = origHost;
        if (origUser !== undefined) process.env.SMTP_USER = origUser;
        if (origBrevo !== undefined) process.env.BREVO_API_KEY = origBrevo;
    }
});

test('7. Client usePayroll dynamically loaded html2pdf script includes SRI integrity and crossOrigin', () => {
    const content = fs.readFileSync(path.join(repoRoot, 'apps/client/src/hooks/usePayroll.js'), 'utf8');
    assert.match(content, /script\.integrity\s*=\s*['"]sha512-[A-Za-z0-9+/=]+['"]/);
    assert.match(content, /script\.crossOrigin\s*=\s*['"]anonymous['"]/);
});
