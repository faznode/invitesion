import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { enterFixtureIdentity } from '@/app/preview-access/actions';
import a from './auth.module.css';

const CHOICES = [
  {
    role: 'customer',
    tone: 'host',
    title: 'Look around as a host',
    text: 'Sari’s workspace: her invitations, guest lists and replies.',
    sticker: '/site/stickers/envelope.webp',
  },
  // B.14: the first-run state of the dashboard, for the owner's review.
  {
    role: 'new-host',
    tone: 'host',
    title: 'Start as a new host',
    text: 'Dewi has just signed in and has no invitation yet: the first-run view.',
    sticker: '/site/stickers/party-hat.webp',
  },
  {
    role: 'admin',
    tone: 'admin',
    title: 'Look around as an admin',
    text: 'The console: orders, templates, customers and coupons.',
    sticker: '/site/stickers/calendar.webp',
  },
] as const;

/**
 * The owner-review door. Only rendered when `isFixtureMode()` is true, and the action re-checks that on the server, so
 * the form is never the security boundary.
 */
export function PreviewAccessPanel() {
  return (
    <>
      <form action={enterFixtureIdentity} className={a.choices}>
        {CHOICES.map((choice) => (
          <button key={choice.role} type="submit" name="role" value={choice.role} className={a.choice} data-tone={choice.tone}>
            <span className={a.choiceArt} aria-hidden="true">
              <Image src={choice.sticker || '/placeholder.svg'} alt="" width={46} height={46} />
            </span>
            <span>
              <span className={a.choiceTitle}>{choice.title}</span>
              <span className={a.choiceText}>{choice.text}</span>
            </span>
            <span className={a.choiceGo} aria-hidden="true">
              <ArrowRight />
            </span>
          </button>
        ))}
      </form>
      <p className={a.fine}>Everything in here is made up, so click whatever you like. A real deployment uses normal sign-in.</p>
    </>
  );
}
