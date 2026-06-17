import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, User, MessageSquare, AlertCircle } from 'lucide-react';
import api, { getApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from './Toast';
import { useSocket } from '../../context/SocketContext';

export default function Chat() {
  const { user: currentUser } = useAuth();
  const { pushToast } = useToast();
  const socket = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  // Selected other user id
  const targetUserId = searchParams.get('userId');
  const initialPropertyId = searchParams.get('propertyId') || '';

  const [threads, setThreads] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [inputText, setInputText] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const messagesEndRef = useRef(null);

  // Load threads
  const loadThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/chat/active');
      setThreads(data.threads || []);
      
      // If we have a target user from URL, find or fetch their profile
      if (targetUserId) {
        const existingThread = data.threads.find(t => String(t.user._id) === String(targetUserId));
        if (existingThread) {
          setActiveUser(existingThread.user);
        } else {
          // Fetch user info since we don't have an existing thread
          api.get(`/users/profile/${targetUserId}`)
            .then(res => {
              if (res.data?.success) {
                setActiveUser(res.data.user);
              }
            })
            .catch(() => null);
        }
      }
    } catch (err) {
      pushToast(getApiError(err, 'Failed to load conversations'), 'error');
    } finally {
      setLoadingThreads(false);
    }
  }, [targetUserId, pushToast]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Load messages for the selected conversation
  const loadMessages = useCallback(async () => {
    if (!targetUserId) return;
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/chat/conversations/${targetUserId}`);
      setMessages(data.messages || []);
      
      // Try to determine the active user profile from messages if not already set
      if (!activeUser && data.messages.length > 0) {
        const sampleMsg = data.messages[0];
        const peer = String(sampleMsg.from._id) === String(currentUser.id) ? sampleMsg.to : sampleMsg.from;
        setActiveUser(peer);
      }
    } catch (err) {
      pushToast(getApiError(err, 'Failed to load messages'), 'error');
    } finally {
      setLoadingMessages(false);
    }
  }, [targetUserId, activeUser, currentUser.id, pushToast]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Handle socket rooms join & incoming messages
  useEffect(() => {
    if (!socket || !targetUserId) return;

    // Join room on backend
    socket.emit('join', { otherUserId: targetUserId });

    const handleNewMessage = (msg) => {
      // Check if message belongs to current conversation
      const isFromTarget = String(msg.from._id) === String(targetUserId) || String(msg.from) === String(targetUserId);
      const isToTarget = String(msg.to._id) === String(targetUserId) || String(msg.to) === String(targetUserId);
      
      if (isFromTarget || isToTarget) {
        setMessages((prev) => [...prev, msg]);
      }
      loadThreads(); // Refresh thread list last message preview
    };

    socket.on('message', handleNewMessage);

    return () => {
      socket.off('message', handleNewMessage);
    };
  }, [socket, targetUserId, loadThreads]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle sending messages
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !targetUserId || !socket) return;

    const payload = {
      to: targetUserId,
      content: inputText.trim(),
      propertyId: initialPropertyId || undefined
    };

    // Emit message to backend
    socket.emit('private_message', payload);
    setInputText('');
  };

  const handleSelectThread = (userId) => {
    setSearchParams({ userId });
    // Find user in threads
    const th = threads.find(t => String(t.user._id) === String(userId));
    if (th) {
      setActiveUser(th.user);
    } else {
      setActiveUser(null);
    }
  };

  return (
    <div className="panel chat-wrapper" style={{ display: 'grid', gridTemplateColumns: '300px 1fr', height: 'calc(100vh - 150px)', padding: 0, overflow: 'hidden' }}>
      
      {/* Sidebar - Threads list */}
      <div className="chat-sidebar" style={{ borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--line)', background: 'var(--surface-2)' }}>
          <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={18} /> Chats
          </h2>
        </div>

        <div style={{ flex: 1 }}>
          {loadingThreads ? (
            <div style={{ padding: '16px', color: 'var(--muted)', textAlign: 'center' }}>Loading chats...</div>
          ) : threads.length > 0 ? (
            threads.map((t) => {
              const isActive = String(t.user._id) === String(targetUserId);
              return (
                <div
                  key={t.user._id}
                  onClick={() => handleSelectThread(t.user._id)}
                  style={{
                    padding: '14px 16px',
                    borderBottom: '1px solid var(--line)',
                    cursor: 'pointer',
                    background: isActive ? 'var(--green-soft)' : 'transparent',
                    borderLeft: isActive ? '4px solid var(--green)' : '4px solid transparent',
                    transition: 'all 0.2s ease'
                  }}
                  className="chat-thread-item"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                    <strong style={{ color: isActive ? 'var(--green-2)' : 'var(--text)', fontSize: '14px' }}>{t.user.name}</strong>
                    <span style={{ fontSize: '10px', color: 'var(--muted)' }}>
                      {t.lastMessage ? new Date(t.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.lastMessage?.content || 'No messages yet'}
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--muted)' }}>
              <AlertCircle size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.5 }} />
              No active conversations yet. Visit a property details page to start chatting!
            </div>
          )}
        </div>
      </div>

      {/* Main chat window */}
      <div className="chat-window" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#fcfdfe' }}>
        {targetUserId ? (
          <>
            {/* Header */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--line)', background: 'var(--text)', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--green)', display: 'grid', placeItems: 'center', color: '#fff' }}>
                <User size={18} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '16px' }}>{activeUser?.name || 'Loading user...'}</strong>
                <small style={{ color: '#b5c0d0', textTransform: 'capitalize' }}>{activeUser?.role || 'User'}</small>
              </div>
            </div>

            {/* Message Area */}
            <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {loadingMessages ? (
                <div style={{ color: 'var(--muted)', textAlign: 'center', margin: 'auto' }}>Loading conversation...</div>
              ) : messages.length > 0 ? (
                messages.map((msg, index) => {
                  const isMe = String(msg.from._id || msg.from) === String(currentUser.id);
                  return (
                    <div
                      key={msg._id || index}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '70%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isMe ? 'flex-end' : 'flex-start'
                      }}
                    >
                      {msg.property?.title && (
                        <span style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '3px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          🏠 Regarding: {msg.property.title}
                        </span>
                      )}
                      <div
                        style={{
                          background: isMe ? 'var(--green)' : 'var(--surface-2)',
                          color: isMe ? '#ffffff' : 'var(--text)',
                          padding: '10px 14px',
                          borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                          fontSize: '14px',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                          lineHeight: '1.4'
                        }}
                      >
                        {msg.content}
                      </div>
                      <span style={{ fontSize: '9px', color: 'var(--muted)', marginTop: '4px', padding: '0 4px' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div style={{ color: 'var(--muted)', textAlign: 'center', margin: 'auto' }}>
                  No messages yet. Say hello to start the conversation!
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <form onSubmit={handleSendMessage} style={{ padding: '16px 20px', borderTop: '1px solid var(--line)', background: '#ffffff', display: 'flex', gap: '10px' }}>
              <input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your message here..."
                style={{ flex: 1, border: '1px solid var(--line)', borderRadius: '8px', padding: '10px 14px', outline: 'none' }}
              />
              <button type="submit" className="button primary" disabled={!inputText.trim()} style={{ height: '42px', width: '42px', padding: 0 }}>
                <Send size={18} />
              </button>
            </form>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)', gap: '12px' }}>
            <MessageSquare size={48} style={{ opacity: 0.3 }} />
            <span>Select a conversation to start messaging</span>
          </div>
        )}
      </div>
    </div>
  );
}
