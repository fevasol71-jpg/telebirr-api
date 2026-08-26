const express = require('express');
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'Telebirr API is running!' });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'API is healthy' });
});

app.get('/api/telebirr/config', (req, res) => {
    res.json({
        configured: true,
        message: 'API is ready'
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
