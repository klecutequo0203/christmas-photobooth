import React, { useEffect, useState } from 'react';
import { fetchSavedPrint } from '../api/client';
import { SavedPrint } from '../types/photobooth';
import { PaperCanvas } from '../components/PaperCanvas';
import { TiltPolishCard } from '../components/TiltPolishCard';

interface SharedPrintPageProps {
  printId: string;
}

export const SharedPrintPage: React.FC<SharedPrintPageProps> = ({ printId }) => {
  const [record, setRecord] = useState<SavedPrint | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSavedPrint(printId)
      .then((data) => {
        if (active) setRecord(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Print not found');
      });
    return () => {
      active = false;
    };
  }, [printId]);

  return (
    <PaperCanvas stepLabel="SHARED KEEPSAKE" className="justify-center">
      <div className="w-full max-w-2xl flex flex-col items-center gap-7 text-center">
        <h1 className="font-display font-extrabold text-[34px] sm:text-[46px] uppercase tracking-tight text-[#111a2e] leading-[1.08]">
          {record?.caption || 'Merry Christmas 🎄'}
        </h1>

        {error ? (
          <div className="y2k-window p-8 max-w-md space-y-5">
            <p className="font-serif italic text-2xl text-[#1e2634]">{error}</p>
            <a href="/" className="btn-solid inline-block px-6 py-2.5 text-[11px]">
              CREATE YOUR OWN
            </a>
          </div>
        ) : !record ? (
          <span className="mono-label text-prussian animate-defrost-pulse">Loading print...</span>
        ) : (
          <>
            <TiltPolishCard
              imageDataUrl={record.imageUrl}
              alt={record.caption || 'Shared winter photobooth print'}
            />
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={`${record.imageUrl}?download=1`}
                className="btn-solid px-7 py-3 text-[11px]"
              >
                SAVE IMAGE
              </a>
              <a href="/" className="btn-outline px-6 py-3 text-[11px]">
                CREATE YOUR OWN
              </a>
            </div>
          </>
        )}
      </div>
    </PaperCanvas>
  );
};
