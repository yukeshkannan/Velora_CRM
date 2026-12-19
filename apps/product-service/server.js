const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const { connectDB } = require('../../packages/database');
const productRoutes = require('./routes/productRoutes');

const { correlationLogger, getCorsOptions } = require('../../packages/utils');

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use(cors(getCorsOptions()));
app.use(correlationLogger('Product-Service'));
app.use('/api/products', productRoutes);

const PORT = process.env.PORT || 5008;

const startServer = async () => {
    try {
        await connectDB(process.env.PRODUCT_MONGO_URI || process.env.MONGO_URI, 'product-service');
        app.listen(PORT, () => console.log(`Product Service running on port ${PORT}`));
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
};

startServer().catch((err) => {
    console.error('[Product-Service] Unexpected startup error:', err);
});
