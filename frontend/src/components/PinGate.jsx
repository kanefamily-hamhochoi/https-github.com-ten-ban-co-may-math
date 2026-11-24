import React, { useEffect, useState } from 'react';
import { checkPin, fetchAuthStatus, getStoredPin, storePin } from '../services/api';

/**
 * Màn hình nhập mã PIN gia đình. Chỉ hiện khi server bật APP_PIN và thiết bị chưa lưu PIN đúng.
 * Nếu không hỏi được server (mất mạng), cho vào app luôn để các màn hình tự báo lỗi kết nối.
 */
export default function PinGate({ children }) {
  const [state, setState] = useState('checking'); // checking | locked | open
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const status = await fetchAuthStatus();
        if (!status.pin_required) {
          if (mounted) setState('open');
          return;
        }
        const saved = getStoredPin();
        if (saved) {
          try {
            await checkPin(saved);
            if (mounted) setState('open');
            return;
          } catch {
            // PIN đã lưu không còn đúng (đã đổi): hỏi lại.
          }
        }
        if (mounted) setState('locked');
      } catch {
        if (mounted) setState('open');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await checkPin(pin.trim());
      storePin(pin.trim());
      setState('open');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Mã PIN chưa đúng, con nhờ bố mẹ nhập lại nhé.');
    } finally {
      setSubmitting(false);
    }
  };

  if (state === 'open') return children;
  if (state === 'checking') {
    return <div className="min-h-screen bg-[#F0F8FF]" data-testid="pin-checking" />;
  }

  return (
    <div className="min-h-screen bg-[#F0F8FF] flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        data-testid="pin-gate"
        className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm border border-sky-100 text-center"
      >
        <div className="text-4xl mb-2" aria-hidden="true">☁️</div>
        <h1 className="text-xl font-extrabold text-slate-800">Gia Sư Toán 7 - Cô Mây</h1>
        <p className="text-sm text-slate-500 mt-1 mb-4">Bố mẹ nhập mã PIN gia đình để mở ứng dụng nhé.</p>
        <label htmlFor="app-pin" className="sr-only">Mã PIN gia đình</label>
        <input
          id="app-pin"
          name="app-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="w-full text-center tracking-[0.5em] text-lg px-4 py-3 rounded-2xl bg-slate-50 border border-sky-200 focus:outline-none focus:border-sky-400"
          placeholder="••••"
        />
        {error && <p className="text-sm text-rose-600 mt-2" role="alert">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="mt-4 w-full px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold transition-colors disabled:opacity-50"
        >
          Mở ứng dụng
        </button>
      </form>
    </div>
  );
}
