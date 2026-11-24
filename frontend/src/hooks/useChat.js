import { useState, useCallback } from 'react';
import { startChatSession, sendChatMessage, triggerParentReport } from '../services/api';

const CONNECTION_ERROR = 'Cô Mây chưa kết nối được tới máy chủ ☁️💦 Con kiểm tra mạng rồi thử lại nhé!';

function errorMessage(err) {
  return err?.response?.data?.detail || CONNECTION_ERROR;
}

function systemNotice(content) {
  return {
    id: `notice-${Date.now()}`,
    role: 'model',
    content,
    created_at: new Date().toISOString(),
  };
}

export function useChat(initialUserId = 1) {
  const [sessionId, setSessionId] = useState(null);
  const [sessionToken, setSessionToken] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reportResult, setReportResult] = useState(null);
  const [sessionEnded, setSessionEnded] = useState(false);

  const initSession = useCallback(async (mode = 'ask_homework') => {
    setLoading(true);
    try {
      const data = await startChatSession(initialUserId, mode);
      setSessionId(data.session_id);
      setSessionToken(data.session_token);
      setSessionEnded(false);
      setReportResult(null);
      setMessages([
        {
          id: 'welcome-0',
          role: 'model',
          content: data.welcome_message,
          created_at: new Date().toISOString(),
        },
      ]);
      return data;
    } catch (err) {
      setMessages([systemNotice(errorMessage(err))]);
      return null;
    } finally {
      setLoading(false);
    }
  }, [initialUserId]);

  const handleSendMessage = useCallback(async (overrideText, overrideImage) => {
    const textToSend = overrideText !== undefined ? overrideText : inputText;
    const imageToSend = overrideImage !== undefined ? overrideImage : selectedImage;

    if (!textToSend.trim() && !imageToSend) return null;
    if (!sessionId || sessionEnded) return null;

    const optimisticUserMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend || '[Đã gửi ảnh giấy nháp]',
      imagePreview: imageToSend ? (typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(imageToSend) : imageToSend.name) : null,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInputText('');
    setSelectedImage(null);
    setLoading(true);

    try {
      const data = await sendChatMessage({
        sessionId,
        sessionToken,
        text: textToSend,
        imageFile: imageToSend,
      });
      const modelMsg = {
        id: data.model_message?.id || `model-${Date.now()}`,
        role: 'model',
        content: data.reply,
        created_at: data.model_message?.created_at || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, modelMsg]);
      return data;
    } catch (err) {
      setMessages((prev) => [...prev, systemNotice(errorMessage(err))]);
      return null;
    } finally {
      setLoading(false);
    }
  }, [inputText, selectedImage, sessionId, sessionToken, sessionEnded]);

  const endSessionAndReport = useCallback(async () => {
    if (!sessionId) return null;
    setLoading(true);
    try {
      const result = await triggerParentReport({ sessionId, sessionToken });
      setReportResult(result);
      setSessionEnded(true);
      return result;
    } catch (err) {
      setMessages((prev) => [...prev, systemNotice(errorMessage(err))]);
      return null;
    } finally {
      setLoading(false);
    }
  }, [sessionId, sessionToken]);

  return {
    sessionId,
    messages,
    inputText,
    setInputText,
    selectedImage,
    setSelectedImage,
    loading,
    reportResult,
    sessionEnded,
    initSession,
    handleSendMessage,
    endSessionAndReport,
  };
}
