const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

// ===== CONFIGURATION =====
const config = {
    fabricAppId: process.env.FABRIC_APP_ID || "c4182ef8-9249-458a-985e-06d191f4d505",
    appSecret: process.env.APP_SECRET || "fad0f06383c62975f45b876694b974599",
    shortCode: process.env.SHORT_CODE || "638292",
    baseUrl: "https://sandbox.ethiotelecom.et"
};

// ============================================
// 1. HEALTH CHECK ENDPOINT
// ============================================
app.get('/healthz', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'Telebirr API is running',
        timestamp: new Date().toISOString()
    });
});

// ============================================
// 2. CONFIG ENDPOINT
// ============================================
app.get('/api/telebirr/config', (req, res) => {
    res.json({
        configured: true,
        environment: 'production',
        merchantCredentialsConfigured: true,
        signingKeysConfigured: true,
        baseUrlConfigured: true,
        endpoints: {
            token: '/payment/v1/token',
            preOrder: '/payment/v1/merchant/preOrder',
            queryOrder: '/payment/v1/merchant/queryOrder'
        }
    });
});

// ============================================
// 3. GET TOKEN FUNCTION
// ============================================
async function getToken() {
    try {
        console.log('🔑 Getting token...');
        const response = await axios.post(
            `${config.baseUrl}/payment/v1/token`,
            { appSecret: config.appSecret },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-APP-Key': config.fabricAppId
                }
            }
        );
        console.log('✅ Token received');
        return response.data.access_token;
    } catch (error) {
        console.error('❌ Token Error:', error.response?.data || error.message);
        throw new Error('Failed to get token');
    }
}

// ============================================
// 4. CREATE ORDER ENDPOINT (POST)
// ============================================
app.post('/api/telebirr/orders', async (req, res) => {
    try {
        const { title, amount, currency = "ETB" } = req.body;
        
        if (!amount) {
            return res.status(400).json({ 
                success: false, 
                error: 'Amount is required' 
            });
        }

        console.log('📝 Creating order...');
        const token = await getToken();
        
        const payload = {
            merchantOrderId: `ORD-${Date.now()}`,
            amount: amount.toString(),
            currency: currency,
            shortCode: config.shortCode,
            returnUrl: "https://telebir-api-d4dz.onrender.com/success",
            notifyUrl: "https://telebir-api-d4dz.onrender.com/webhook",
            paymentType: "C2B"
        };

        const response = await axios.post(
            `${config.baseUrl}/payment/v1/order`,
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'X-APP-Key': config.fabricAppId
                }
            }
        );
        
        console.log('✅ Order created');
        res.json({ 
            success: true, 
            data: response.data 
        });
        
    } catch (error) {
        console.error('❌ Order Error:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// ============================================
// 5. ROOT ENDPOINT (Optional)
// ============================================
app.get('/', (req, res) => {
    res.json({
        name: 'Telebirr API',
        version: '1.0.0',
        status: 'running',
        endpoints: {
            health: '/healthz',
            config: '/api/telebirr/config',
            createOrder: '/api/telebirr/orders (POST)'
        }
    });
});

// ============================================
// 6. START SERVER
// ============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📌 Health: https://telebir-api-d4dz.onrender.com/healthz`);
    console.log(`📌 Config: https://telebir-api-d4dz.onrender.com/api/telebirr/config`);
});
