const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const { connectDB } = require('../../packages/database');
const ticketRoutes = require('./routes/ticketRoutes');

const { correlationLogger, getCorsOptions } = require('../../packages/utils');

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use(cors(getCorsOptions()));
app.use(correlationLogger('Ticket-Service'));
app.use('/api/tickets', ticketRoutes);

const PORT = process.env.PORT || 5010;

const startServer = async () => {
    try {
        await connectDB(process.env.TICKET_MONGO_URI || process.env.MONGO_URI, 'ticket-service');
        app.listen(PORT, () => console.log(`Ticket Service running on port ${PORT}`));
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
};

startServer().catch((err) => {
    console.error('[Ticket-Service] Unexpected startup error:', err);
});
