const express = require('express');
const { getConversation, getActiveChats } = require('../controllers/chatController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/active', protect, getActiveChats);
router.get('/conversations/:userId', protect, getConversation);

module.exports = router;
