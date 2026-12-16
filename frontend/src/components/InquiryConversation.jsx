import React, { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const InquiryConversation = ({ inquiry, onUpdated }) => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const buyerId = String(inquiry.buyer?._id || inquiry.buyer);
  const ownerId = String(inquiry.owner?._id || inquiry.owner);
  const getSenderName = (sender) => {
    if (sender?.name) return sender.name;
    const senderId = String(sender?._id || sender);
    if (senderId === String(user?._id)) return 'You';
    if (senderId === buyerId) return 'Buyer';
    if (senderId === ownerId) return 'Property owner';
    return 'User';
  };
  const replies = [...(inquiry.replies || [])].sort(
    (first, second) => new Date(first.createdAt) - new Date(second.createdAt)
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!message.trim()) {
      setError('Reply message cannot be empty');
      return;
    }

    try {
      setSending(true);
      setError('');
      const response = await api.post(`/inquiries/${inquiry._id}/replies`, { message });
      onUpdated(response.data);
      setMessage('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-2">
      <div className="p-2 bg-light border rounded">
        <div className="d-flex justify-content-between gap-2 small text-muted">
          <strong>{getSenderName(inquiry.buyer)}</strong>
          <span>{new Date(inquiry.createdAt).toLocaleString()}</span>
        </div>
        <div className="small text-secondary" style={{ whiteSpace: 'pre-wrap' }}>{inquiry.message}</div>
      </div>
      {replies.map((reply, index) => (
        <div className="p-2 bg-white border rounded" key={`${reply.createdAt}-${index}`}>
          <div className="d-flex justify-content-between gap-2 small text-muted">
            <strong>{getSenderName(reply.sender)}</strong>
            <span>{new Date(reply.createdAt).toLocaleString()}</span>
          </div>
          <div className="small text-secondary" style={{ whiteSpace: 'pre-wrap' }}>{reply.message}</div>
        </div>
      ))}
      {inquiry.status === 'Closed' ? (
        <div className="small text-muted">This inquiry is closed; replies are disabled.</div>
      ) : (
        <form onSubmit={handleSubmit}>
          <textarea
            className="form-control form-control-sm mb-2"
            rows="2"
            maxLength="1000"
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setError('');
            }}
            placeholder="Write a reply..."
            aria-label="Reply to inquiry"
          />
          {error && <div className="text-danger small mb-2" role="alert">{error}</div>}
          <button type="submit" className="btn btn-outline-green btn-sm" disabled={sending || !message.trim()}>
            {sending ? 'Sending...' : 'Reply'}
          </button>
        </form>
      )}
    </div>
  );
};

export default InquiryConversation;
