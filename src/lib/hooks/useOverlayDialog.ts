'use client';

import { useEffect, useRef } from 'react';

let openOverlayCount = 0;
let previousBodyOverflow: string | null = null;

/**
 * Shared modal/drawer behavior:
 * - Binds Escape key dismissal while open (via ref so inline handlers never flicker)
 * - Locks document.body scroll cleanly with reference counting
 */
export function useOverlayDialog(isOpen: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    if (openOverlayCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openOverlayCount += 1;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openOverlayCount = Math.max(0, openOverlayCount - 1);
      if (openOverlayCount === 0) {
        document.body.style.overflow = previousBodyOverflow ?? '';
        previousBodyOverflow = null;
      }
    };
  }, [isOpen]);
}
