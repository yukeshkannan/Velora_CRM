const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');

const repoRoot = path.resolve(__dirname, '../..');

function createMockExpressApp() {
    const disabled = new Set();
    const middlewares = [];
    const routes = [];
    const app = {
        disable(setting) { disabled.add(setting); },
        use(...args) { middlewares.push(args); },
        get(route, ...handlers) { routes.push({ method: 'GET', route, handlers }); },
        post(route, ...handlers) { routes.push({ method: 'POST', route, handlers }); },
        put(route, ...handlers) { routes.push({ method: 'PUT', route, handlers }); },
        delete(route, ...handlers) { routes.push({ method: 'DELETE', route, handlers }); },
        listen(_port, cb) {
            if (cb) cb();
            return { close(done) { if (done) done(); } };
        },
        __disabled: disabled,
        __middlewares: middlewares,
        __routes: routes
    };
    return app;
}

test('1. packages/utils formatResponse, correlationLogger, and getCorsOptions work across env variants', () => {
    const utils = require(path.join(repoRoot, 'packages/utils'));
    let statusOut = 0;
    let jsonOut = null;
    utils.formatResponse(
        { status(c) { statusOut = c; return this; }, json(b) { jsonOut = b; return this; } },
        201,
        'Created',
        { id: 1 }
    );
    assert.equal(statusOut, 201);
    assert.deepEqual(jsonOut, { success: true, message: 'Created', data: { id: 1 } });

    const req = { headers: {}, method: 'GET', originalUrl: '/api/health' };
    let nextCalled = false;
    utils.correlationLogger('TestSvc')(req, {}, () => { nextCalled = true; });
    assert.equal(req.correlationId, 'N/A');
    assert.equal(nextCalled, true);

    const origClient = process.env.CLIENT_URL;
    const origCors = process.env.CORS_ORIGINS;
    try {
        delete process.env.CORS_ORIGINS;
        process.env.CLIENT_URL = 'https://portal.example.com';
        const opts = utils.getCorsOptions();
        assert.ok(opts.origin.includes('https://portal.example.com'));
        assert.ok(opts.origin.includes('http://localhost:3000'));
    } finally {
        if (origClient === undefined) delete process.env.CLIENT_URL;
        else process.env.CLIENT_URL = origClient;
        if (origCors === undefined) delete process.env.CORS_ORIGINS;
        else process.env.CORS_ORIGINS = origCors;
    }
});

test('2. All 13 backend server.js entrypoints configure x-powered-by, CORS allowlist, and promise rejection handlers', async () => {
    const services = [
        'analytics-service',
        'auth-service',
        'contact-service',
        'document-service',
        'gateway',
        'hr-service',
        'invoice-service',
        'notification-service',
        'opportunity-service',
        'product-service',
        'search-service',
        'task-service',
        'ticket-service',
    ];

    const origLoad = Module._load;
    const origExit = process.exit;
    const utils = require(path.join(repoRoot, 'packages/utils'));

    for (const svc of services) {
        for (const shouldRejectDb of [false, true]) {
            const app = createMockExpressApp();
            const corsCalls = [];
            const expressMock = () => app;
            expressMock.json = () => (_req, _res, next) => next && next();
            expressMock.urlencoded = () => (_req, _res, next) => next && next();
            expressMock.Router = () => {
                const r = () => {};
                r.get = () => r; r.post = () => r; r.put = () => r; r.delete = () => r; r.use = () => r;
                return r;
            };

            let unhandled = false;
            const onUnhandled = () => { unhandled = true; };
            process.on('unhandledRejection', onUnhandled);
            process.exit = () => {};

            const serverFile = path.join(repoRoot, 'apps', svc, 'server.js');
            delete require.cache[serverFile];

            Module._load = function mockedLoad(request, parent, isMain) {
                if (request === 'express') return expressMock;
                if (request === 'cors') return (opts) => { corsCalls.push(opts); return (_req, _res, next) => next && next(); };
                if (request === 'express-http-proxy') return () => (_req, _res, next) => next && next();
                if (request === 'dotenv') return { config: () => ({}) };
                if (request === 'database' || request.endsWith('packages/database')) {
                    return {
                        connectDB: async () => {
                            if (shouldRejectDb) throw new Error('Simulated DB connection failure');
                            return {};
                        },
                        mongoose: {
                            Schema: class Schema { index() {} pre() {} },
                            model: () => ({
                                findOne: async () => null,
                                create: async () => ({})
                            })
                        }
                    };
                }
                if (request.endsWith('packages/utils')) return utils;
                if (request.startsWith('./routes/') || request.startsWith('./models/') || request.startsWith('./jobs/')) {
                    if (request.includes('emailConsumer') || request.includes('userEventConsumer')) {
                        return async () => {
                            if (shouldRejectDb) throw new Error('Simulated consumer startup error');
                        };
                    }
                    return () => {};
                }
                return origLoad.call(this, request, parent, isMain);
            };

            try {
                require(serverFile);
                await new Promise((r) => setTimeout(r, 15));
                assert.equal(app.__disabled.has('x-powered-by'), true, `${svc} did not disable x-powered-by`);
                assert.ok(corsCalls.length >= 1, `${svc} did not initialize cors`);
                assert.ok(Array.isArray(corsCalls[0]?.origin), `${svc} did not pass origin allowlist to cors()`);
                assert.equal(unhandled, false, `${svc} had an unhandled promise rejection`);

                if (svc === 'gateway' && !shouldRejectDb) {
                    const taskMw = app.__middlewares.find((m) => m[0] === '/api/tasks')?.[2];
                    const prodMw = app.__middlewares.find((m) => m[0] === '/api/products')?.[2];
                    assert.equal(typeof taskMw, 'function');
                    assert.equal(taskMw, prodMw, 'gateway should share requireStaffOrClientGet middleware');

                    let passed = false;
                    taskMw({ user: { role: 'Client' }, method: 'GET' }, {}, () => { passed = true; });
                    assert.equal(passed, true);

                    let blockedCode = 0;
                    taskMw(
                        { user: { role: 'Client' }, method: 'POST' },
                        { status(c) { blockedCode = c; return this; }, json() {} },
                        () => {}
                    );
                    assert.equal(blockedCode, 403);

                    let unknownCode = 0;
                    taskMw(
                        { user: { role: 'Guest' }, method: 'GET' },
                        { status(c) { unknownCode = c; return this; }, json() {} },
                        () => {}
                    );
                    assert.equal(unknownCode, 403);

                    let staffPassed = false;
                    taskMw({ user: { role: 'Admin' }, method: 'POST' }, {}, () => { staffPassed = true; });
                    assert.equal(staffPassed, true);
                }
            } finally {
                Module._load = origLoad;
                process.exit = origExit;
                process.off('unhandledRejection', onUnhandled);
                delete require.cache[serverFile];
            }
        }
    }
});
