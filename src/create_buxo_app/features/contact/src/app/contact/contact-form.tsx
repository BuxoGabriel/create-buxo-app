'use client';

import { useActionState, useId } from 'react';
import { contactAction } from '@/actions/contact-action';
import Button from '@/components/button';
import TextField from '@/components/text-field';
import { type ContactState, initialContactState, readContactValues } from '@/lib/contact';

// The request itself can fail before the action runs: no connection, or an ad blocker that stops
// BotID's script. Without the catch, that would replace the whole page with an error screen and lose
// what was typed.
async function submit(prev: ContactState, formData: FormData): Promise<ContactState> {
  try {
    return await contactAction(prev, formData);
  } catch {
    return {
      status: 'error',
      message:
        "The message didn't send. Check your connection, or pause your ad blocker for this page, and try again.",
      values: readContactValues(formData),
    };
  }
}

export default function ContactForm() {
  const [state, formAction, pending] = useActionState(submit, initialContactState);
  const messageId = useId();
  const messageErrorId = `${messageId}-error`;

  if (state.status === 'sent') {
    return (
      <p role="status" className="type-body-lg">
        Thanks, your message is on its way.
      </p>
    );
  }

  const errors = state.status === 'error' ? state.fieldErrors : undefined;
  const values = state.status === 'error' ? state.values : undefined;

  return (
    <form action={formAction} noValidate className="flex max-w-xl flex-col gap-5">
      {state.status === 'error' && (
        <p role="alert" className="message-error">
          {state.message}
        </p>
      )}
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        required
        defaultValue={values?.name}
        error={errors?.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={values?.email}
        error={errors?.email}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={messageId} className="field-label">
          Message
        </label>
        <textarea
          id={messageId}
          name="message"
          rows={6}
          required
          className="field resize-y"
          defaultValue={values?.message}
          aria-invalid={errors?.message ? true : undefined}
          aria-describedby={errors?.message ? messageErrorId : undefined}
        />
        {errors?.message && (
          <p id={messageErrorId} role="alert" className="message-error">
            {errors.message}
          </p>
        )}
      </div>
      {/* Honeypot: out of sight, and skipped by the keyboard and screen readers */}
      <div aria-hidden="true" className="sr-only">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  );
}
