'use client';

import { useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import d from '../shared/details.module.css';

const ROWS = [
  { id: 'account', label: 'Nomor rekening', value: '7123 4567 89', copy: '7123456789', note: 'Bank Contoh Syariah' },
  { id: 'address', label: 'Kirim kado ke', value: 'Rumah Eyang, Jalan Kaliurang km 7, Sleman', copy: 'Rumah Eyang, Jalan Kaliurang km 7, Sleman', note: 'Diterima setiap hari' },
] as const;

type RowId = (typeof ROWS)[number]['id'];

/**
 * A gift the way a family invitation for a newborn asks for it: a savings book opened for the baby, with the account and the
 * address for parcels, each copied with one tap. Every number and address here is made up.
 */
export function FamilySavingsBook() {
  const [copied, setCopied] = useState<RowId | null>(null);
  const timer = useRef<number | null>(null);

  const copy = async (row: (typeof ROWS)[number]) => {
    try {
      await navigator.clipboard.writeText(row.copy);
      setCopied(row.id);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 2200);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className={d.book}>
      <div className={d.bookCover}>
        <span className={d.bookKicker}>Buku tabungan</span>
        <b className={d.bookName}>Alana Putri Pratama</b>
        <span className={d.bookKicker}>Tabungan pendidikan</span>
      </div>
      <div className={d.bookPage}>
        <dl className="m-0">
          {ROWS.map((row) => (
            <div key={row.id} className={d.bookRow}>
              <dt>{row.label}</dt>
              <dd>
                <span className={d.bookText}>
                  <span className={d.bookValue}>{row.value}</span>
                  <small>{row.note}</small>
                </span>
                <button type="button" className={d.copyBtn} onClick={() => copy(row)} aria-label={`Copy ${row.label.toLowerCase()}`}>
                  {copied === row.id ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  <span aria-hidden="true">{copied === row.id ? 'Disalin' : 'Salin'}</span>
                </button>
              </dd>
            </div>
          ))}
        </dl>
        <p className={d.bookThanks} role="status">
          {copied ? 'Disalin. Terima kasih atas tanda kasihnya.' : 'Doa restu Bapak/Ibu sudah lebih dari cukup.'}
        </p>
      </div>
    </div>
  );
}
