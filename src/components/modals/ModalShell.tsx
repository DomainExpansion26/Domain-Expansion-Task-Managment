"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Track active portaled modals so nested modals preserve scroll lock and Escape ordering.
const modalStack: symbol[] = [];
let savedOverflowState: {
  body: string;
  html: string;
  main: string | null;
  mainEl: HTMLElement | null;
} | null = null;

function lockBackgroundScroll() {
  if (typeof document === "undefined") return;
  if (!savedOverflowState) {
    const mainEl = document.querySelector("main");
    savedOverflowState = {
      body: document.body.style.overflow,
      html: document.documentElement.style.overflow,
      main: mainEl ? mainEl.style.overflow : null,
      mainEl,
    };
  }
  document.body.style.overflow = "hidden";
  document.documentElement.style.overflow = "hidden";
  if (savedOverflowState.mainEl) {
    savedOverflowState.mainEl.style.overflow = "hidden";
  }
}

function restoreBackgroundScroll() {
  if (typeof document === "undefined" || !savedOverflowState) return;
  document.body.style.overflow = savedOverflowState.body;
  document.documentElement.style.overflow = savedOverflowState.html;
  if (savedOverflowState.mainEl && savedOverflowState.main !== null) {
    savedOverflowState.mainEl.style.overflow = savedOverflowState.main;
  }
  savedOverflowState = null;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
  );
}

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  titleId: string;
  maxWidthClass?: string;
  roundedClass?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Shared viewport-contained modal shell rendered via a body portal.
 * Enforces fixed positioning, 90vh/90dvh height containment, background scroll locking,
 * Escape-to-close, and keyboard focus trapping across nested modals.
 */
export function ModalShell({
  isOpen,
  onClose,
  titleId,
  maxWidthClass = "max-w-2xl",
  roundedClass = "rounded-2xl",
  className = "",
  children,
}: ModalShellProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !mounted) return;

    const modalId = Symbol("modal");
    modalStack.push(modalId);
    lockBackgroundScroll();

    const previousActive = document.activeElement as HTMLElement | null;

    // Move initial focus inside the modal container for keyboard navigation
    const rafId = window.requestAnimationFrame(() => {
      if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        dialogRef.current.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only the topmost modal handles Escape and Tab trapping
      if (modalStack[modalStack.length - 1] !== modalId) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !dialogRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown, true);

      const idx = modalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
      if (modalStack.length === 0) {
        restoreBackgroundScroll();
      }
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, [isOpen, mounted]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/40 backdrop-blur-sm overflow-hidden overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`relative w-full ${maxWidthClass} max-h-[90vh] supports-[height:100dvh]:max-h-[90dvh] bg-white border border-slate-200 ${roundedClass} shadow-2xl overflow-hidden flex flex-col min-h-0 animate-fade-in outline-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
