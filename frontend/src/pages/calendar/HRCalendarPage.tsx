import React, { useState, useEffect, useCallback } from 'react';
import { 
  CalendarDays, Plus, Filter, Sparkles, ChevronLeft, ChevronRight, 
  PartyPopper, UserCheck, Briefcase, Info, CheckCircle2, Building2, List, LayoutGrid
} from 'lucide-react';
import { calendarService, UnifiedCalendarEvent, CalendarMonthResponse } from '@/services/calendarService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const HRCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR';

  const [currentMonth, setCurrentMonth] = useState<string>('2026-08');
  const [data, setData] = useState<CalendarMonthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // View Mode: 'GRID' or 'LIST'
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Category Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Add Event Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventType, setEventType] = useState('Company Event');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Event Inspector Modal State
  const [selectedEvent, setSelectedEvent] = useState<UnifiedCalendarEvent | null>(null);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await calendarService.getEvents(currentMonth);
      setData(res);
    } catch (err: any) {
      console.error('Failed to load calendar events:', err);
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    fetchCalendar();
  }, [fetchCalendar]);

  const handleMonthChange = (delta: number) => {
    const [y, m] = currentMonth.split('-').map(Number);
    let newM = m + delta;
    let newY = y;
    if (newM > 12) {
      newM = 1;
      newY += 1;
    } else if (newM < 1) {
      newM = 12;
      newY -= 1;
    }
    const formatted = `${newY}-${String(newM).padStart(2, '0')}`;
    setCurrentMonth(formatted);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await calendarService.createEvent({
        title: eventTitle,
        event_type: eventType,
        start_date: startDate,
        end_date: endDate || startDate,
        description
      });
      toast('success', 'Event Scheduled', `Successfully added '${eventTitle}' to HR Calendar.`);
      setIsAddModalOpen(false);
      setEventTitle('');
      setStartDate('');
      setEndDate('');
      setDescription('');
      await fetchCalendar();
    } catch (err: any) {
      toast('error', 'Schedule Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered Events List for current category filter
  const filteredEvents = data?.events.filter((e) => {
    if (selectedCategory === 'ALL') return true;
    return e.category === selectedCategory;
  }) || [];

  // Build Calendar Month Grid Days
  const renderCalendarGrid = () => {
    if (!data) return null;

    const [year, month] = currentMonth.split('-').map(Number);
    const firstDayIndex = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const days = [];
    // Blank padding cells for days before the 1st
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`pad-${i}`} className="bg-slate-50/50 p-2 min-h-32 border border-slate-100/60" />);
    }

    // Days 1 through daysInMonth
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      // Filter matching events for this date
      const matchingEvents = data.events.filter((e) => {
        if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
        return e.start_date <= dateStr && e.end_date >= dateStr;
      });

      days.push(
        <div key={dateStr} className="bg-white p-2 min-h-32 border border-slate-200/60 flex flex-col justify-start hover:bg-slate-50/50 transition-colors group">
          <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800">{day}</span>
            {matchingEvents.length > 0 && (
              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-indigo-100 text-indigo-800 rounded-full">
                {matchingEvents.length}
              </span>
            )}
          </div>

          <div className="space-y-1 overflow-y-auto flex-1 max-h-24">
            {matchingEvents.map((ev) => {
              const categoryColors: Record<string, string> = {
                Company: 'bg-indigo-600 text-white font-medium',
                Holiday: 'bg-emerald-600 text-white font-bold',
                HR: 'bg-purple-600 text-white font-medium',
                Personal: 'bg-amber-600 text-white font-medium'
              };

              return (
                <div
                  key={ev.id}
                  onClick={() => setSelectedEvent(ev)}
                  className={`px-2 py-1 rounded text-[10px] cursor-pointer truncate transition-transform hover:scale-[1.02] shadow-xs ${categoryColors[ev.category] || 'bg-slate-700 text-white'}`}
                  title={ev.title}
                >
                  {ev.title}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return days;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER COMMAND BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest">
                OPERATIONS CALENDAR
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Corporate HR Calendar & Event Intelligence Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Unified schedule integrating statutory holidays, employee leaves, candidate onboarding, and company all-hands events.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            {/* Month Navigation Controls */}
            <div className="flex items-center space-x-1 bg-slate-800 p-1.5 rounded-xl border border-slate-700">
              <button
                onClick={() => handleMonthChange(-1)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-extrabold text-white uppercase tracking-wider font-mono">
                {currentMonth}
              </span>
              <button
                onClick={() => handleMonthChange(1)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {isAdminOrHR && (
              <Button
                variant="primary"
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30"
                onClick={() => setIsAddModalOpen(true)}
                leftIcon={<Plus className="w-5 h-5" />}
              >
                SCHEDULE EVENT
              </Button>
            )}
          </div>
        </div>

        {/* CALENDAR CATEGORY COUNTER SUMMARY CARDS */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Statutory Holidays</span>
              <div className="flex items-center space-x-2 mt-1">
                <PartyPopper className="w-4 h-4 text-emerald-400" />
                <span className="text-xl font-bold text-white">{data.holidays_count} Events</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Company Events</span>
              <div className="flex items-center space-x-2 mt-1">
                <Briefcase className="w-4 h-4 text-indigo-400" />
                <span className="text-xl font-bold text-white">{data.company_events_count} Events</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Candidate Onboarding</span>
              <div className="flex items-center space-x-2 mt-1">
                <UserCheck className="w-4 h-4 text-purple-400" />
                <span className="text-xl font-bold text-white">{data.onboarding_count} Joining</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Approved Employee Leaves</span>
              <div className="flex items-center space-x-2 mt-1">
                <CalendarDays className="w-4 h-4 text-amber-400" />
                <span className="text-xl font-bold text-white">{data.leaves_count} On Leave</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CONTROLS BAR: FILTER & VIEW TOGGLE */}
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">Filter Stream:</span>
            {[
              { key: 'ALL', label: 'All Events' },
              { key: 'Company', label: 'Company Events' },
              { key: 'Holiday', label: 'Statutory Holidays' },
              { key: 'HR', label: 'Onboarding' },
              { key: 'Personal', label: 'Employee Leaves' }
            ].map((cat) => (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  selectedCategory === cat.key
                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Grid vs Agenda List */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('GRID')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                viewMode === 'GRID' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Month Grid</span>
            </button>
            <button
              onClick={() => setViewMode('LIST')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                viewMode === 'LIST' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Agenda List ({filteredEvents.length})</span>
            </button>
          </div>
        </div>

        {/* VIEW TYPE 1: MONTH GRID VIEW */}
        {viewMode === 'GRID' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
            {/* Day Headers */}
            <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center font-bold text-xs text-slate-600 py-3">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {loading ? (
              <div className="p-8 space-y-4">
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
            ) : (
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {renderCalendarGrid()}
              </div>
            )}
          </div>
        )}

        {/* VIEW TYPE 2: AGENDA LIST VIEW */}
        {viewMode === 'LIST' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Agenda Event Stream ({currentMonth})
              </h3>
              <span className="text-xs text-slate-500">Showing {filteredEvents.length} events</span>
            </div>

            {loading ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : filteredEvents.length === 0 ? (
              <EmptyState
                title="No Events Found"
                description={`No calendar events match the category filter '${selectedCategory}' for ${currentMonth}.`}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 p-3 rounded-2xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-3 rounded-2xl ${
                        ev.category === 'Holiday' ? 'bg-emerald-100 text-emerald-700' :
                        ev.category === 'Company' ? 'bg-indigo-100 text-indigo-700' :
                        ev.category === 'HR' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {ev.category === 'Holiday' ? <PartyPopper className="w-5 h-5" /> :
                         ev.category === 'Company' ? <Briefcase className="w-5 h-5" /> :
                         ev.category === 'HR' ? <UserCheck className="w-5 h-5" /> : <CalendarDays className="w-5 h-5" />}
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{ev.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.description || 'No description provided.'}
                        </p>
                        {ev.employee_name && (
                          <span className="inline-block mt-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            Person: {ev.employee_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end">
                      <Badge variant={
                        ev.category === 'Holiday' ? 'success' :
                        ev.category === 'Company' ? 'info' :
                        ev.category === 'HR' ? 'neutral' : 'warning'
                      }>
                        {ev.category}
                      </Badge>
                      <span className="text-xs font-mono text-slate-500 mt-1">
                        {ev.start_date === ev.end_date ? ev.start_date : `${ev.start_date} → ${ev.end_date}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: SCHEDULE COMPANY EVENT MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Schedule Corporate Event"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Event Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Q3 All-Hands Company Town Hall"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Event Category</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Company Event">Company Event</option>
                <option value="Holiday">Statutory Holiday</option>
                <option value="Onboarding">Onboarding Workshop</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Notes</label>
            <textarea
              rows={3}
              placeholder="Provide details or location for attendees..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting}>
              Schedule Event
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: EVENT DETAIL INSPECTOR MODAL */}
      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title="Event Details & Context"
      >
        {selectedEvent && (
          <div className="space-y-4 text-slate-800 p-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">{selectedEvent.title}</h3>
              <Badge variant={
                selectedEvent.category === 'Holiday' ? 'success' : 
                selectedEvent.category === 'Company' ? 'info' : 
                selectedEvent.category === 'HR' ? 'neutral' : 'warning'
              }>
                {selectedEvent.category}
              </Badge>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div><span className="text-slate-500">Event Type:</span> <strong className="text-slate-900">{selectedEvent.event_type}</strong></div>
              <div><span className="text-slate-500">Start Date:</span> <strong className="text-slate-900">{selectedEvent.start_date}</strong></div>
              <div><span className="text-slate-500">End Date:</span> <strong className="text-slate-900">{selectedEvent.end_date}</strong></div>
              {selectedEvent.employee_name && (
                <div><span className="text-slate-500">Associated Person:</span> <strong className="text-slate-900">{selectedEvent.employee_name}</strong></div>
              )}
              {selectedEvent.department_name && (
                <div><span className="text-slate-500">Department:</span> <strong className="text-slate-900">{selectedEvent.department_name}</strong></div>
              )}
            </div>

            <div className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">Description:</span>
              <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 leading-relaxed">
                {selectedEvent.description || 'No additional notes provided.'}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setSelectedEvent(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
