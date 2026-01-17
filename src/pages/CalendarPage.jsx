import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { calendarApi } from '../lib/api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

  const { data, isLoading } = useQuery({
    queryKey: ['calendar', monthKey],
    queryFn: () => calendarApi.getMonth(monthKey)
  });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Calculate calendar grid
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPadding = (firstDay.getDay() + 6) % 7; // Monday start
  const totalDays = lastDay.getDate();

  const days = [];
  for (let i = 0; i < startPadding; i++) {
    days.push({ day: null, padding: true });
  }
  for (let i = 1; i <= totalDays; i++) {
    days.push({ day: i, padding: false });
  }

  const today = new Date();
  const isToday = (day) =>
    day === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="btn-secondary px-3 py-1">←</button>
          <span className="font-medium min-w-[140px] text-center">
            {MONTHS[month]} {year}
          </span>
          <button onClick={nextMonth} className="btn-secondary px-3 py-1">→</button>
        </div>
      </div>

      {/* Summary */}
      {data?.summary && (
        <div className="grid grid-cols-2 gap-4">
          <div className="card p-4">
            <div className="text-sm text-white/60 mb-1">Expected this month</div>
            <div className="text-2xl font-semibold text-accent">
              ${data.summary.totalExpected.toFixed(2)}
            </div>
            <div className="text-xs text-white/40">
              {data.summary.subscriptionCount} subscriptions
            </div>
          </div>
          <div className="card p-4">
            <div className="text-sm text-white/60 mb-1">Already charged</div>
            <div className="text-2xl font-semibold">
              ${data.summary.totalPast.toFixed(2)}
            </div>
            <div className="text-xs text-white/40">
              {data.summary.receiptCount} receipts
            </div>
          </div>
        </div>
      )}

      {/* Calendar grid */}
      <div className="card overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-dark-border">
          {DAYS.map(day => (
            <div key={day} className="p-2 text-center text-sm text-white/40">
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7">
          {days.map((item, idx) => {
            const dayData = data?.days?.[item.day];
            const hasExpected = dayData?.expected?.length > 0;
            const hasPast = dayData?.past?.length > 0;

            return (
              <div
                key={idx}
                className={`min-h-[80px] p-2 border-b border-r border-dark-border last:border-r-0 ${
                  item.padding ? 'bg-white/[0.02]' : ''
                } ${isToday(item.day) ? 'bg-accent/10' : ''}`}
              >
                {!item.padding && (
                  <>
                    <div className={`text-sm mb-1 ${isToday(item.day) ? 'text-accent font-semibold' : 'text-white/60'}`}>
                      {item.day}
                    </div>

                    {isLoading && (
                      <div className="w-4 h-4 rounded-full bg-white/10 animate-pulse"></div>
                    )}

                    {hasExpected && dayData.expected.map((sub, i) => (
                      <div
                        key={i}
                        className="text-xs p-1 mb-1 rounded bg-accent/20 text-accent truncate"
                        title={`${sub.displayName} - $${sub.amount}`}
                      >
                        ${sub.amount}
                      </div>
                    ))}

                    {hasPast && dayData.past.map((rec, i) => (
                      <div
                        key={i}
                        className="text-xs p-1 mb-1 rounded bg-white/10 text-white/60 truncate"
                        title={`${rec.displayName} - $${rec.amount}`}
                      >
                        ${rec.amount}
                      </div>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
