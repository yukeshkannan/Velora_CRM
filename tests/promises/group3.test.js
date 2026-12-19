const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../..');

test('1. contact-service userEventConsumer catches rejected subscribeToQueue promise', async () => {
    const consumerPath = path.join(repoRoot, 'apps/contact-service/jobs/userEventConsumer.js');
    const contactModelPath = path.join(repoRoot, 'apps/contact-service/models/Contact.js');
    const utilsPath = path.join(repoRoot, 'packages/utils/index.js');

    let unhandled = false;
    const onUnhandled = () => { unhandled = true; };
    process.on('unhandledRejection', onUnhandled);

    delete require.cache[consumerPath];
    require.cache[contactModelPath] = { id: contactModelPath, filename: contactModelPath, loaded: true, exports: {} };
    require.cache[utilsPath] = {
        id: utilsPath,
        filename: utilsPath,
        loaded: true,
        exports: {
            subscribeToQueue: async () => {
                throw new Error('Simulated RabbitMQ failure');
            }
        }
    };

    try {
        const startUserEventConsumer = require(consumerPath);
        startUserEventConsumer();
        await new Promise((r) => setTimeout(r, 20));
        assert.equal(unhandled, false, 'Expected subscribeToQueue rejection to be handled');
    } finally {
        process.off('unhandledRejection', onUnhandled);
        delete require.cache[utilsPath];
        delete require.cache[contactModelPath];
        delete require.cache[consumerPath];
    }
});

test('2. hr-service userEventConsumer catches rejected subscribeToQueue promise', async () => {
    const consumerPath = path.join(repoRoot, 'apps/hr-service/jobs/userEventConsumer.js');
    const leaveModelPath = path.join(repoRoot, 'apps/hr-service/models/Leave.js');
    const attModelPath = path.join(repoRoot, 'apps/hr-service/models/Attendance.js');
    const utilsPath = path.join(repoRoot, 'packages/utils/index.js');

    let unhandled = false;
    const onUnhandled = () => { unhandled = true; };
    process.on('unhandledRejection', onUnhandled);

    delete require.cache[consumerPath];
    require.cache[leaveModelPath] = { id: leaveModelPath, filename: leaveModelPath, loaded: true, exports: {} };
    require.cache[attModelPath] = { id: attModelPath, filename: attModelPath, loaded: true, exports: {} };
    require.cache[utilsPath] = {
        id: utilsPath,
        filename: utilsPath,
        loaded: true,
        exports: {
            subscribeToQueue: async () => {
                throw new Error('Simulated RabbitMQ failure');
            }
        }
    };

    try {
        const startUserEventConsumer = require(consumerPath);
        startUserEventConsumer();
        await new Promise((r) => setTimeout(r, 20));
        assert.equal(unhandled, false, 'Expected subscribeToQueue rejection to be handled');
    } finally {
        process.off('unhandledRejection', onUnhandled);
        delete require.cache[utilsPath];
        delete require.cache[leaveModelPath];
        delete require.cache[attModelPath];
        delete require.cache[consumerPath];
    }
});

test('3. notification-service emailConsumer awaits channel.prefetch before channel.consume', async () => {
    const consumerPath = path.join(repoRoot, 'apps/notification-service/jobs/emailConsumer.js');
    const providerPath = path.join(repoRoot, 'apps/notification-service/utils/emailProvider.js');
    const amqpPath = require.resolve('amqplib', { paths: [path.join(repoRoot, 'apps/notification-service'), repoRoot] });

    const callOrder = [];
    delete require.cache[consumerPath];
    require.cache[providerPath] = { id: providerPath, filename: providerPath, loaded: true, exports: { sendEmail: async () => true } };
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
                            async assertQueue() { callOrder.push('assertQueue'); },
                            async prefetch(n) {
                                await new Promise((r) => setTimeout(r, 10));
                                callOrder.push(`prefetch:${n}`);
                            },
                            async consume() {
                                callOrder.push('consume');
                                return { consumerTag: 'tag-1' };
                            }
                        };
                    }
                };
            }
        }
    };

    try {
        const startEmailConsumer = require(consumerPath);
        await startEmailConsumer();
        assert.deepEqual(callOrder, ['assertQueue', 'prefetch:1', 'consume']);
    } finally {
        delete require.cache[amqpPath];
        delete require.cache[providerPath];
        delete require.cache[consumerPath];
    }
});
