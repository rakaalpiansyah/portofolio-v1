import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { startPet } from './petController';

export default function PortfolioPet({ stopped, hidden, ready }) {
  const ref = useRef(null);
  const { lang } = useLanguage();
  const label = lang === 'id' ? 'Sapa Mini Raka. Seret ke tulisan atau tombol untuk duduk.' : 'Greet Mini Raka. Drag onto text or a button to sit.';

  useEffect(() => {
    if (ready) return startPet(ref.current, stopped, hidden);
  }, [ready, hidden, stopped]);

  return (
    <button ref={ref} type="button" draggable={false} hidden={hidden} className="raka-pet"
      aria-label={label} title={label} data-still={stopped || undefined}>
      <span aria-hidden="true" />
    </button>
  );
}
