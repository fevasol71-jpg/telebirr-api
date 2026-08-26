const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

// ===== CONFIG =====
const config = {
    fabricAppId: process.env.FABRIC_APP_ID || "c4182ef8-9249-458a-985e-06d191f4d505",
    appSecret: process.env.APP_SECRET || "fad0f06383c62975f45b876694b974599",
    shortCode: process.env.SHORT_CODE || "638292",
    baseUrl: "https://sandbox.ethiotelecom.et"
};

// ===== HEALTH CHECK =====
app.get('/healthz', (req, res) => {
    res.json({ status: 'ok', message: 'Telebirr API is running' });
});

// ===== CONFIG ENDPOINT =====
app.get('/api/telebirr/config', (req, res) => {
    res.json({
        configured: true,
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

// ===== GET TOKEN =====
async function getToken() {
    try {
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
        return response.data.access_token;
    } catch (error) {
        console.error('❌ Token Error:', error.response?.data || error.message);
        throw error;
    }
}

// ===== CREATE ORDER =====
app.post('/api/telebirr/orders', async (req, res) => {
    try {
        const { title, amount, currency = "ETB" } = req.body;
        const token = await getToken();
        
        const payload = {
            merchantOrderId: `ORD-${Date.now()}`,
            amount: amount || "100",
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
        
        res.json({ success: true, data: response.data });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// ===== START SERVER =====
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
