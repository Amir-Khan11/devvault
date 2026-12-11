import { useEffect } from 'react';

interface ShortcutHandlers {
  onNewNote: () => void;
  onSave: () => void;
  onTogglePreview: () => void;
  onFocusSearch: () => void;
  onTogglePalette: () => void;
  onToggleHelpModal: () => void;
  isPaletteOpen: boolean;
}

export function useKeyboardShortcuts({
  onNewNote,
  onSave,
  onTogglePreview,
  onFocusSearch,
  onTogglePalette,
  onToggleHelpModal,
  isPaletteOpen,
}: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      const isShift = e.shiftKey;
      const key = e.key.toLowerCase();

      const target = e.target as HTMLElement;
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      // Ctrl+Shift+H – help modal (always)
      if (isCtrl && isShift && key === 'h') {
        e.preventDefault();
        e.stopPropagation();
        onToggleHelpModal();
        return;
      }

      // Ctrl+K – command palette (always)
      if (isCtrl && key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        onTogglePalette();
        return;
      }

      // If palette is open, ignore other shortcuts
      if (isPaletteOpen) return;

      // Ctrl+S – save
      if (isCtrl && key === 's') {
        e.preventDefault();
        e.stopPropagation();
        onSave();
        return;
      }

      // Ctrl+E – toggle preview
      if (isCtrl && key === 'e') {
        e.preventDefault();
        e.stopPropagation();
        onTogglePreview();
        return;
      }

      // Ctrl+N – new note
      if (isCtrl && key === 'n') {
        e.preventDefault();
        e.stopPropagation();
        onNewNote();
        return;
      }

      // "/" – focus search (only when not already typing)
      if (key === '/' && !isTyping && !isCtrl) {
        e.preventDefault();
        onFocusSearch();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [onNewNote, onSave, onTogglePreview, onFocusSearch, onTogglePalette, onToggleHelpModal, isPaletteOpen]);
}
