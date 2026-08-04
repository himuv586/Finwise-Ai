const express = require('express');
const router = express.Router();
const mlController = require('../controllers/mlController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);
router.get('/predict', mlController.getPrediction);
router.get('/anomalies', mlController.getAnomalyReport);
router.get('/recurring', mlController.getRecurringTransactions);

module.exports = router;
