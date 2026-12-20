'use client';

import { useState, type FC, type KeyboardEvent } from 'react';
import { PiPaperPlaneRight, PiSmiley } from 'react-icons/pi';
import type { ChatState } from '@/lib/useChat';

interface ComposerProps {
  state: ChatState;
}

const Composer: FC<ComposerProps> = ({ state }) => {
  const [draft, setDraft] = useState('');

  const submit = () => {
    state.sendMessage(state.activeId, draft);
    setDraft('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      className="border-base-300 px-5 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}>
      <div className="border-base-300 bg-base-100 flex items-end gap-2 rounded-xl border px-3 py-2 shadow-sm">
        <button
          type="button"
          aria-label="Add emoji"
          className="text-base-content/40 hover:text-base-content pb-1">
          <PiSmiley className="h-5 w-5" />
        </button>
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Message the channel"
          aria-label="Message"
          className="textarea-ghost grow resize-none py-1 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send message"
          className="btn btn-primary btn-sm btn-circle">
          <PiPaperPlaneRight className="h-4 w-4" />
        </button>
      </div>
      <p className="text-base-content/40 mt-1.5 px-1 text-xs">
        <kbd className="kbd kbd-xs">Enter</kbd> to send ·{' '}
        <kbd className="kbd kbd-xs">Shift</kbd>+
        <kbd className="kbd kbd-xs">Enter</kbd> for a new line
      </p>
    </form>
  );
};

export default Composer;
