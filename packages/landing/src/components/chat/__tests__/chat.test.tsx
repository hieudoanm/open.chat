import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ChatApp from '@/components/chat/ChatApp';

afterEach(cleanup);

describe('ChatApp', () => {
  it('renders the default channel with seeded messages', () => {
    render(<ChatApp />);
    expect(screen.getByRole('heading', { name: '#general' })).toBeTruthy();
    expect(screen.getByText(/Morning all/)).toBeTruthy();
    expect(screen.getAllByText('Ana Souza').length).toBeGreaterThan(0);
  });

  it('switches conversations from the sidebar', () => {
    render(<ChatApp />);
    fireEvent.click(screen.getByRole('button', { name: 'random' }));
    expect(screen.getByText(/cat walked across the keyboard/)).toBeTruthy();
    expect(screen.queryByText(/Morning all/)).toBeNull();
  });

  it('sends a message with Enter', () => {
    render(<ChatApp />);
    const input = screen.getByPlaceholderText('Message the channel');
    fireEvent.change(input, { target: { value: 'Hello team' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText('Hello team')).toBeTruthy();
  });

  it('switches to a direct message conversation', () => {
    render(<ChatApp />);
    fireEvent.click(screen.getByRole('button', { name: 'Ana Souza' }));
    expect(screen.getByText(/Did you see the roadmap doc/)).toBeTruthy();
  });

  it('shows the private channel lock and topic', () => {
    render(<ChatApp />);
    fireEvent.click(screen.getByRole('button', { name: 'leads-private' }));
    expect(screen.getByText(/hiring loop/)).toBeTruthy();
  });

  it('keeps Shift+Enter as a newline instead of sending', () => {
    render(<ChatApp />);
    const input = screen.getByPlaceholderText(
      'Message the channel'
    ) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: 'line one' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(input.value).toBe('line one');
  });

  it('does not send an empty message', () => {
    render(<ChatApp />);
    const input = screen.getByPlaceholderText(
      'Message the channel'
    ) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('');
    expect(screen.queryByText('   ')).toBeNull();
  });
  it('sends a message with the submit button', () => {
    render(<ChatApp />);
    const input = screen.getByPlaceholderText('Message the channel');
    fireEvent.change(input, { target: { value: 'Submitted by click' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByText('Submitted by click')).toBeTruthy();
  });
});
