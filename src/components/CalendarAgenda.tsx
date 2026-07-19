import React from 'react';
import { CalendarEvent } from '../types';
import { Calendar, Clock, MapPin, AlignLeft } from 'lucide-react';

interface CalendarAgendaProps {
  events: CalendarEvent[];
  isLoading: boolean;
}

export const CalendarAgenda: React.FC<CalendarAgendaProps> = ({ events, isLoading }) => {
  const formatTime = (timeStr?: string) => {
    if (!timeStr) return 'All Day';
    const date = new Date(timeStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isAllDay = (event: CalendarEvent) => {
    return event.start?.date && !event.start?.dateTime;
  };

  return (
    <div id="calendar-agenda-container" className="bg-[#FDFDFD] p-8 border border-[#F0F0F0] rounded-lg space-y-8">
      <div className="space-y-1 border-b border-[#F0F0F0] pb-6">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">Today's Google Calendar</h2>
        <p className="text-xs text-[#707070] font-light">Your schedule as registered in Google Calendar</p>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <div className="w-5 h-5 border border-black border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0A0A0]">Retrieving events...</p>
        </div>
      ) : events.length > 0 ? (
        <div className="space-y-5">
          {events.map((event) => (
            <div
              key={event.id}
              className="p-5 bg-white border border-[#E5E5E5] border-l-2 border-black rounded-sm hover:border-black/30 transition-all duration-200 space-y-3"
            >
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase font-bold tracking-widest text-[#A0A0A0] flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-[#A0A0A0]" />
                  <span>
                    {isAllDay(event)
                      ? 'All Day'
                      : `${formatTime(event.start?.dateTime)} — ${formatTime(event.end?.dateTime)}`}
                  </span>
                </p>

                <h3 className="text-[15px] font-medium text-[#1A1A1A] leading-snug">
                  {event.summary || '(No Title)'}
                </h3>
              </div>

              {(event.location || event.description) && (
                <div className="space-y-1.5 pt-3 border-t border-[#F0F0F0] text-xs text-[#707070] font-light">
                  {event.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#A0A0A0] shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </div>
                  )}
                  {event.description && (
                    <div className="flex items-start gap-1.5 pt-0.5">
                      <AlignLeft className="w-3.5 h-3.5 text-[#A0A0A0] shrink-0 mt-0.5" />
                      <p className="line-clamp-2 leading-relaxed">{event.description}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 bg-white border border-dashed border-[#E5E5E5] rounded-lg text-center text-[#A0A0A0] text-xs font-light tracking-wider uppercase flex flex-col items-center justify-center gap-3">
          <Calendar className="w-5 h-5 text-[#A0A0A0]" />
          <p className="max-w-xs leading-relaxed">No calendar events scheduled for today</p>
        </div>
      )}
    </div>
  );
};

