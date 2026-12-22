'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';

const NOTICE_DURATION_MS = 3200;
const NOTICE_EXIT_MS = 220;
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable], [role="textbox"]';
const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'range',
  'file',
  'color',
  'image',
]);

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const element = target.closest(EDITABLE_SELECTOR);
  if (!element) return false;
  if (element.matches('input')) {
    const type = (element.getAttribute('type') || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return true;
}

function isInspectionShortcut(event) {
  if (event.key === 'F12' || event.code === 'F12') return true;

  const key = (event.key || '').toLowerCase();
  const ctrlOnly = event.ctrlKey && !event.metaKey && !event.altKey;
  const metaOnly = event.metaKey && !event.ctrlKey;
  if (!ctrlOnly && !metaOnly) return false;

  // Ctrl/Cmd + Shift + I / J / C
  if (event.shiftKey && !event.altKey && ['i', 'j', 'c'].includes(key)) return true;
  // Ctrl/Cmd + U (view source)
  if (!event.shiftKey && !event.altKey && key === 'u') return true;
  // macOS Cmd + Option + I / J / C / U
  if (metaOnly && event.altKey && !event.shiftKey && ['i', 'j', 'c', 'u'].includes(key)) return true;

  return false;
}

export default function ContentProtection() {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const hideTimer = useRef(null);
  const unmountTimer = useRef(null);

  const showNotice = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(unmountTimer.current);
    setClosing(false);
    setNonce((value) => value + 1);
    setVisible(true);

    hideTimer.current = window.setTimeout(() => {
      setClosing(true);
      unmountTimer.current = window.setTimeout(() => {
        setVisible(false);
        setClosing(false);
      }, NOTICE_EXIT_MS);
    }, NOTICE_DURATION_MS);
  }, []);

  useEffect(() => {
    const handleContextMenu = (event) => {
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
      showNotice();
    };

    const handleKeyDown = (event) => {
      if (!isInspectionShortcut(event)) return;
      event.preventDefault();
      showNotice();
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(hideTimer.current);
      window.clearTimeout(unmountTimer.current);
    };
  }, [showNotice]);

  return (
    <div
      className="wm-content-guard"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {visible && (
        <div
          key={nonce}
          className={`wm-content-guard-card esports-card${closing ? ' is-leaving' : ''}`}
          role="alert"
        >
          <div className="wm-content-guard-icon" aria-hidden="true">
            <ShieldAlert className="h-6 w-6" strokeWidth={2} />
          </div>
          <p className="esports-eyebrow wm-content-guard-brand">WEBMASTERS ESPORTS BANILAD</p>
          <p className="wm-content-guard-title font-display">PROTECTED CONTENT!</p>
          <p className="wm-content-guard-copy font-body-wm">
            Content inspection through the context menu is disabled on this website.
          </p>
        </div>
      )}
    </div>
  );
}
