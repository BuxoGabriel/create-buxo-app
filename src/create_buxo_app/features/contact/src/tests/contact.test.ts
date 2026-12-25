import { beforeEach, describe, expect, test, vi } from 'vitest';
import { contactAction } from '@/actions/contact-action';
import { initialContactState } from '@/lib/contact';

const { send, checkBotId } = vi.hoisted(() => ({ send: vi.fn(), checkBotId: vi.fn() }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));
vi.mock('botid/server', () => ({ checkBotId }));

const VALID = { name: 'Ada', email: 'ada@example.com', message: 'Do you deliver on Sundays?' };

function submit(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return contactAction(initialContactState, data);
}

describe('contactAction', () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ error: null });
    checkBotId.mockReset().mockResolvedValue({ isBot: false });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('CONTACT_FROM', 'Site <site@example.com>');
    vi.stubEnv('CONTACT_EMAIL', 'owner@example.com');
  });

  test('sends to the owner, with the visitor as reply-to only', async () => {
    expect(await submit(VALID)).toEqual({ status: 'sent' });
    expect(send).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        from: 'Site <site@example.com>',
        to: 'owner@example.com',
        replyTo: 'ada@example.com',
      })
    );
  });

  test('returns an error per field and keeps what was typed', async () => {
    const typed = { name: '', email: 'not-an-email', message: 'hi' };
    expect(await submit(typed)).toMatchObject({
      status: 'error',
      fieldErrors: {
        name: expect.any(String),
        email: expect.any(String),
        message: expect.any(String),
      },
      values: typed,
    });
    expect(send).not.toHaveBeenCalled();
  });

  test.each([
    ['a line break', 'Ada\nBcc: everyone@example.com'],
    ['angle brackets', 'Ada <evil@example.com>'],
  ])('refuses a name containing %s', async (_label, name) => {
    const result = await submit({ ...VALID, name });
    expect(result).toMatchObject({ status: 'error', fieldErrors: { name: expect.any(String) } });
    expect(send).not.toHaveBeenCalled();
  });

  test('stops a flagged browser, and offers the email address instead', async () => {
    checkBotId.mockResolvedValue({ isBot: true });
    const result = await submit(VALID);
    expect(result).toMatchObject({
      status: 'error',
      message: expect.stringContaining('owner@example.com'),
    });
    expect(send).not.toHaveBeenCalled();
  });

  test('pretends to succeed when the honeypot is filled', async () => {
    expect(await submit({ ...VALID, company: 'Spam Inc' })).toEqual({ status: 'sent' });
    expect(send).not.toHaveBeenCalled();
  });

  test('reports a failure when Resend refuses the email', async () => {
    send.mockResolvedValue({ error: { message: 'boom' } });
    expect(await submit(VALID)).toMatchObject({ status: 'error', values: VALID });
  });

  test.each(['RESEND_API_KEY', 'CONTACT_FROM', 'CONTACT_EMAIL'])(
    'fails without sending when %s is not set',
    async (variable) => {
      vi.stubEnv(variable, '');
      expect(await submit(VALID)).toMatchObject({ status: 'error' });
      expect(send).not.toHaveBeenCalled();
    }
  );
});
