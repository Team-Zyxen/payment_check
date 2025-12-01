// server.js
require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');
const bodyParser = require('body-parser');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

const app = express();

app.use(cors()); 
app.use(bodyParser.json());

app.use(express.static(__dirname));

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_your_key_id';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'your_key_secret';

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET
});


app.post('/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;
    if (!amount) return res.status(400).json({ error: 'amount_required' });

    const amountPaise = Math.round(Number(amount) * 100);

    const options = {
      amount: amountPaise,
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);

    return res.json({
      id: order.id,
      amount: order.amount,      // paise
      currency: order.currency,
      key_id: RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error('create-order error:', err);
    return res.status(500).json({ error: 'order_creation_failed' });
  }
});

app.post('/verify-payment', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ ok: false, error: 'missing_params' });
  }

  const generated_signature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (generated_signature === razorpay_signature) {
    console.log('Payment verified:', razorpay_payment_id);
    // TODO: save order details to DB, send email, etc.
    return res.json({ ok: true });
  } else {
    console.warn('Signature mismatch', { generated_signature, razorpay_signature });
    return res.status(400).json({ ok: false, error: 'signature_mismatch' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Payment server running on http://localhost:${PORT}`));
