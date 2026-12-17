import React, { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { getTodayBrParts, maskDateBR } from '../utils/brDate';
import { BrandTheme } from '../utils/brandTheme';

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS_PT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

interface BrazilianDatePickerProps {
  value: string; // DD/MM/AAAA
  onChange: (nextBrDate: string) => void;
  theme: BrandTheme;
  required?: boolean;
  placeholder?: string;
}

export const BrazilianDatePicker: React.FC<BrazilianDatePickerProps> = ({
  value,
  onChange,
  theme,
  required,
  placeholder = 'DD/MM/AAAA',
}) => {
  const today = getTodayBrParts();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.month);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync calendar view month/year when a full valid date is typed
  useEffect(() => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((value || '').trim());
    if (m) {
      const mm = Number(m[2]) - 1;
      const yy = Number(m[3]);
      if (mm >= 0 && mm <= 11 && yy >= 1900 && yy <= 2100) {
        setViewMonth(mm);
        setViewYear(yy);
      }
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const selectedMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((value || '').trim());
  const selectedDay = selectedMatch ? Number(selectedMatch[1]) : -1;
  const selectedMonth = selectedMatch ? Number(selectedMatch[2]) - 1 : -1;
  const selectedYear = selectedMatch ? Number(selectedMatch[3]) : -1;

  const selectDate = (day: number, month: number, year: number) => {
    const dd = String(day).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    onChange(`${dd}/${mm}/${year}`);
    setOpen(false);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          required={required}
          maxLength={10}
          value={value}
          onChange={(e) => onChange(maskDateBR(e.target.value))}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border text-sm outline-none font-mono"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Abrir calendário brasileiro"
          className="absolute right-2.5 p-1.5 rounded-lg opacity-80 hover:opacity-100 cursor-pointer"
          style={{ color: theme.primary }}
        >
          <CalendarIcon size={16} />
        </button>
      </div>

      {open && (
        <div
          className="absolute left-0 mt-2 z-50 w-72 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl space-y-3"
          style={{
            backgroundColor: theme.modalBg,
            borderColor: theme.primaryBorder,
            color: theme.text,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: theme.primaryBorder }}
              aria-label="Mês anterior"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="text-xs font-bold tracking-wide">
              {MONTHS_PT[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{ borderColor: theme.primaryBorder }}
              aria-label="Próximo mês"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_PT.map((wd, idx) => (
              <span key={idx} className="text-[10px] font-bold opacity-60 py-1">
                {wd}
              </span>
            ))}
            {cells.map((day, idx) => {
              if (!day) return <span key={`e-${idx}`} />;
              const isSelected =
                day === selectedDay && viewMonth === selectedMonth && viewYear === selectedYear;
              const isToday =
                day === today.day && viewMonth === today.month && viewYear === today.year;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDate(day, viewMonth, viewYear)}
                  className="h-8 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
                  style={
                    isSelected
                      ? { backgroundColor: theme.buttonBg, color: theme.buttonContrast }
                      : isToday
                        ? {
                            border: `1px solid ${theme.primary}`,
                            color: theme.primary,
                          }
                        : { color: theme.text }
                  }
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div
            className="pt-2 border-t flex items-center justify-between text-[11px]"
            style={{ borderColor: theme.primaryBorder }}
          >
            <button
              type="button"
              onClick={() => {
                setViewMonth(today.month);
                setViewYear(today.year);
                selectDate(today.day, today.month, today.year);
              }}
              className="font-bold cursor-pointer hover:underline"
              style={{ color: theme.primary }}
            >
              Hoje ({String(today.day).padStart(2, '0')}/{String(today.month + 1).padStart(2, '0')}/{today.year})
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
