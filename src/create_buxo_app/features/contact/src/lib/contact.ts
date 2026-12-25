import { z } from 'zod';

// The page the form is on. src/instrumentation-client.ts protects this path, so the two can't drift.
export const CONTACT_PATH = '/contact';

// Control characters and angle brackets have no place in a name, and refusing them means a name can
// never break the email's subject or headers.
const SAFE_NAME = /^[^\p{Cc}<>]+$/u;

// The limits keep a single submission to a sane size.
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100, 'Keep your name under 100 characters.')
    .regex(SAFE_NAME, 'Use only letters, numbers, and ordinary punctuation in your name.'),
  email: z
    .string()
    .trim()
    .max(254, 'Enter a shorter email address.')
    .pipe(z.email('Enter an email address like name@example.com.')),
  message: z
    .string()
    .trim()
    .min(10, 'Write a little more (at least 10 characters).')
    .max(5000, 'Keep the message under 5,000 characters.'),
});

export type ContactValues = z.infer<typeof contactSchema>;

/** The form's fields as typed, before validation */
export function readContactValues(formData: FormData): ContactValues {
  const text = (name: string) => String(formData.get(name) ?? '');
  return { name: text('name'), email: text('email'), message: text('message') };
}

export type ContactState =
  | { status: 'idle' }
  | { status: 'sent' }
  | {
      status: 'error';
      message: string;
      fieldErrors?: Partial<Record<keyof ContactValues, string>>;
      /** What was typed, so the form can show it again */
      values: ContactValues;
    };

export const initialContactState: ContactState = { status: 'idle' };
