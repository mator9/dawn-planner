export interface CalendarEvent {
  id: string;
  summary: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  description?: string;
  location?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'completed' | 'needsAction';
  updated?: string;
}

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface ScheduleItem {
  time: string;
  type: 'event' | 'task' | 'buffer' | 'break';
  title: string;
  duration: string;
  notes: string;
}

export interface BriefingResponse {
  greeting: string;
  coachingBrief: string;
  metrics: {
    focusScore: string;
    primaryFocus: string;
  };
  optimizedSchedule: ScheduleItem[];
  taskCategorization: {
    doFirst: string[];
    delegateOrPostpone: string[];
    quickWins: string[];
  };
  motivationalQuote: string;
}
