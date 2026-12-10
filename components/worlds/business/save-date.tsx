'use client';

import { CalendarPlus, Car, Clock, Download, MapPin, Shirt } from 'lucide-react';
import d from '../shared/details.module.css';

const TITLE = 'Kopi Senja launch night';
const PLACE = 'Kopi Senja Roastery, Senopati, Jakarta Selatan';
/** Thursday 22 April 2027, 18:30 to 22:00 WIB (UTC+7). */
const START = '20270422T113000Z';
const END = '20270422T150000Z';
const DETAILS = 'A sample invitation from Invitesion. Doors 18:30, programme from 19:00.';

const GOOGLE_URL =
  'https://calendar.google.com/calendar/render?action=TEMPLATE' +
  `&text=${encodeURIComponent(TITLE)}&dates=${START}/${END}` +
  `&details=${encodeURIComponent(DETAILS)}&location=${encodeURIComponent(PLACE)}`;

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Senopati, Jakarta Selatan')}`;

const escapeIcs = (text: string) => text.replace(/[\\;,]/g, (char) => `\\${char}`);

function downloadIcs() {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Invitesion//Sample invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:sample-kopi-senja-launch@invitesion',
    'DTSTAMP:20270101T000000Z',
    `DTSTART:${START}`,
    `DTEND:${END}`,
    `SUMMARY:${escapeIcs(TITLE)}`,
    `LOCATION:${escapeIcs(PLACE)}`,
    `DESCRIPTION:${escapeIcs(DETAILS)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kopi-senja-launch-night.ics';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * The save-the-date every event page needs and few get right: one tap into Google Calendar, a real .ics file for
 * Apple and Outlook, and the three things guests ask the night before (when, where to park, what to wear).
 */
export function BusinessSaveDate() {
  return (
    <div className={d.cal}>
      <div className={d.calCard}>
        <div className={d.calTile} aria-hidden="true">
          <span className={d.calMonth}>APR</span>
          <span className={d.calDay}>22</span>
          <span className={d.calWeek}>Thursday</span>
        </div>
        <div className={d.calWhat}>
          <b>{TITLE}</b>
          <span>Thursday 22 April 2027, 18:30 to 22:00 WIB</span>
          <span>{PLACE}</span>
        </div>
      </div>

      <div className={d.calActions}>
        <a className={`${d.calBtn} ${d.calBtnSolid}`} href={GOOGLE_URL} target="_blank" rel="noopener noreferrer">
          <CalendarPlus aria-hidden="true" /> Google Calendar
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <button type="button" className={d.calBtn} onClick={downloadIcs}>
          <Download aria-hidden="true" /> Apple or Outlook (.ics)
        </button>
      </div>

      <ul className={d.route}>
        <li>
          <Clock aria-hidden="true" />
          <span>
            <b>Doors 18:30, programme 19:00</b>
            Name badges at the door; the pass on your phone is enough.
          </span>
        </li>
        <li>
          <Car aria-hidden="true" />
          <span>
            <b>Valet at the front</b>
            Motorbikes and ride-hailing drop-offs round the side entrance.
          </span>
        </li>
        <li>
          <Shirt aria-hidden="true" />
          <span>
            <b>Smart casual</b>
            Something brown if you like a theme; the roastery is warm.
          </span>
        </li>
        <li>
          <MapPin aria-hidden="true" />
          <span>
            <b>Senopati, Jakarta Selatan</b>
            <a href={MAP_URL} target="_blank" rel="noopener noreferrer">
              Open in Maps<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </span>
        </li>
      </ul>
    </div>
  );
}
