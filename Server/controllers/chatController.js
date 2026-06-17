const Chat = require('../models/ChatSchema');
const createError = require('http-errors');

const getConversation = async (req, res, next) => {
  try {
    const otherId = req.params.userId;
    const me = req.user._id;

    const messages = await Chat.find({
      $or: [
        { from: me, to: otherId },
        { from: otherId, to: me }
      ]
    }).sort({ createdAt: 1 })
      .populate('from to', 'name avatar')
      .populate('property', 'title');

    res.json({ success: true, count: messages.length, messages });
  } catch (err) {
    next(err);
  }
};

const getActiveChats = async (req, res, next) => {
  try {
    const me = req.user._id;

    // Find all unique users I have sent messages to or received messages from
    const chats = await Chat.find({
      $or: [{ from: me }, { to: me }]
    }).sort({ createdAt: -1 });

    const userIds = new Set();
    const lastMessages = {};

    chats.forEach(chat => {
      const otherId = String(chat.from) === String(me) ? String(chat.to) : String(chat.from);
      userIds.add(otherId);
      if (!lastMessages[otherId]) {
        lastMessages[otherId] = chat;
      }
    });

    const User = require('../models/UserSchema');
    const users = await User.find({ _id: { $in: Array.from(userIds) } }).select('name email phone avatar role');

    const threads = users.map(user => ({
      user,
      lastMessage: lastMessages[String(user._id)]
    }));

    // Sort threads by last message time descending
    threads.sort((a, b) => {
      const timeA = new Date(a.lastMessage.createdAt).getTime();
      const timeB = new Date(b.lastMessage.createdAt).getTime();
      return timeB - timeA;
    });

    res.json({ success: true, count: threads.length, threads });
  } catch (err) {
    next(err);
  }
};

module.exports = { getConversation, getActiveChats };
