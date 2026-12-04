import { notFound } from 'next/navigation';

/** Unknown console addresses 404 inside the console. The layout above has already checked the entry and the admin session. */
export default function MissingConsolePage(): never {
  notFound();
}
