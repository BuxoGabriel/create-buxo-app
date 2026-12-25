'use server';

import { checkBotId } from 'botid/server';
import { Resend } from 'resend';
import {
  contactSchema,
  type ContactState,
  type ContactValues,
  readContactValues,
} from '@/lib/contact';

// Each layer stops a request before anything is sent:
// 1. A rate limit in the host's firewall, set up outside the code (see TODO.md).
// 2. BotID: an invisible check that the request came from a real browser session.
// 3. Honeypot: a hidden field that simple bots fill in.
// 4. Validation: length limits, and a name that can't tamper with the email's headers.
// The email only ever goes to CONTACT_EMAIL, never to the address someone typed, so the form can't
// be used to send mail to other people.
export async function contactAction(
  _prev: ContactState,
  formData: FormData
): Promise<ContactState> {
  const values = readContactValues(formData);
  const to = process.env.CONTACT_EMAIL;
  const instead = to ? ` You can also email ${to}.` : '';

  // Always passes in local development. A person flagged by mistake still gets a way through.
  if ((await checkBotId()).isBot) {
    return {
      status: 'error',
      message: `This browser couldn't be verified, so the message wasn't sent.${instead}`,
      values,
    };
  }

  // A filled honeypot means a bot: report success so it moves on, and send nothing
  if (formData.get('company')) return { status: 'sent' };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ContactValues, string>> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[issue.path[0] as keyof ContactValues] ??= issue.message;
    }
    return {
      status: 'error',
      message: 'Check the highlighted fields and send it again.',
      fieldErrors,
      values,
    };
  }

  const failure: ContactState = {
    status: 'error',
    message: `The message didn't send. Try again in a moment.${instead}`,
    values,
  };
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  if (!apiKey || !from || !to) {
    console.error('Contact form: set RESEND_API_KEY, CONTACT_FROM, and CONTACT_EMAIL');
    return failure;
  }

  const { name, email, message } = parsed.data;
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    replyTo: email,
    subject: `New message from ${name}`,
    text: `${message}\n\n${name} <${email}>`,
  });
  if (error) {
    console.error('Contact form: Resend refused the email', error);
    return failure;
  }
  return { status: 'sent' };
}
