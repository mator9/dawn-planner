import React, { useState } from 'react';
import { BriefingResponse } from '../types';
import { Play, Square, Sparkles, Clock, Compass, AlertCircle, CheckCircle, Calendar, Coffee } from 'lucide-react';
import { motion } from 'motion/react';

interface DailyBriefingProps {
  briefing: BriefingResponse;
}

export const DailyBriefing: React.FC<DailyBriefingProps> = ({ briefing }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [synth, setSynth] = useState<SpeechSynthesis | null>(
    typeof window !== 'undefined' ? window.speechSynthesis : null
  );

  const handleSpeak = () => {
    if (!synth) return;

    if (isPlaying) {
      synth.cancel();
      setIsPlaying(false);
      return;
    }

    const textToSpeak = `
      ${briefing.greeting}. 
      Your focus theme for today is: ${briefing.metrics.primaryFocus}. 
      Here is your morning coaching advice: ${briefing.coachingBrief}. 
      Today's motivational quote is: ${briefing.motivationalQuote}.
    `;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    const voices = synth.getVoices();
    const naturalVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || voices[0];
    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    setIsPlaying(true);
    synth.speak(utterance);
  };

  const getIntensityColor = (score: number) => {
    if (score <= 3) return 'bg-[#A0A0A0]';
    if (score <= 7) return 'bg-[#707070]';
    return 'bg-black';
  };

  return (
    <div id="morning-briefing-card" className="space-y-10">
      {/* Greeting & Voice Feature */}
      <div className="p-8 bg-[#FDFDFD] border border-[#F0F0F0] rounded-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#A0A0A0] font-medium text-[11px] tracking-[0.2em] uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Sunrise Briefing
            </div>
            <h1 className="text-3xl font-light text-[#1A1A1A] tracking-tight leading-snug">
              {briefing.greeting}
            </h1>
          </div>

          {synth && (
            <button
              onClick={handleSpeak}
              id="audio-briefing-btn"
              className="flex items-center gap-2 px-5 py-2.5 bg-black text-white hover:bg-[#333] font-bold text-[10px] tracking-widest uppercase transition-all duration-200 rounded-sm cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  Stop Brief
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  Listen Brief
                </>
              )}
            </button>
          )}
        </div>

        <p className="mt-6 text-[#1A1A1A] font-light leading-relaxed max-w-3xl text-base">
          {briefing.coachingBrief}
        </p>

        {/* Motivational Quote Accent */}
        <div className="mt-8 pt-6 border-t border-[#F0F0F0]">
          <p className="text-[13px] italic text-[#707070] font-light">
            "{briefing.motivationalQuote}"
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Metric 1: Focus Theme */}
        <div className="p-6 bg-[#FDFDFD] border border-[#E5E5E5] rounded-lg flex items-center gap-4">
          <div className="p-2.5 border border-[#F0F0F0] text-[#707070] rounded-sm bg-white">
            <Compass className="w-4.5 h-4.5" />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#A0A0A0]">Primary Focus Theme</p>
            <p className="text-base font-light text-[#1A1A1A]">
              {briefing.metrics.primaryFocus}
            </p>
          </div>
        </div>

        {/* Metric 2: Focus Score */}
        <div className="p-6 bg-[#FDFDFD] border border-[#E5E5E5] rounded-lg flex items-center gap-4">
          <div className="p-2.5 border border-[#F0F0F0] text-[#707070] rounded-sm bg-white">
            <Clock className="w-4.5 h-4.5" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#A0A0A0]">Intensity Index</p>
              <span className="text-xs font-semibold text-[#1A1A1A]">
                {briefing.metrics.focusScore} / 10
              </span>
            </div>
            <div className="w-full bg-[#F0F0F0] h-1 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${getIntensityColor(
                  parseInt(briefing.metrics.focusScore) || 5
                )}`}
                style={{ width: `${(parseInt(briefing.metrics.focusScore) || 5) * 10}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Optimized Schedule Timeline */}
      <div className="bg-[#FDFDFD] p-8 border border-[#F0F0F0] rounded-lg space-y-8">
        <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
            AI-Optimized Daily Agenda
          </h2>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-black"></div>
            <span className="text-[10px] font-medium uppercase tracking-widest text-[#A0A0A0]">Chronological</span>
          </div>
        </div>

        <div className="relative border-l border-[#F0F0F0] ml-3 pl-8 space-y-8">
          {briefing.optimizedSchedule && briefing.optimizedSchedule.length > 0 ? (
            briefing.optimizedSchedule.map((item, index) => {
              const getTypeBorder = (type: string) => {
                switch (type) {
                  case 'event':
                    return 'border-l-black';
                  case 'task':
                    return 'border-l-[#A0A0A0]';
                  case 'break':
                    return 'border-l-emerald-500';
                  default:
                    return 'border-l-[#D1D1D1]';
                }
              };

              const borderClass = getTypeBorder(item.type);

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="relative group"
                >
                  {/* Timeline Bullet */}
                  <div className="absolute -left-[37px] top-1.5 flex items-center justify-center w-4 h-4 bg-[#FDFDFD] border border-[#D1D1D1] rounded-full z-10 group-hover:border-black transition-colors">
                    <div className="w-1.5 h-1.5 rounded-full bg-black opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  {/* Schedule Card */}
                  <div className={`p-5 bg-white border border-[#E5E5E5] border-l-2 ${borderClass} rounded-lg hover:border-black/30 transition-all duration-200`}>
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-[#1A1A1A] font-mono tracking-wider">
                          {item.time}
                        </span>
                        <span className="text-[#D1D1D1] text-[10px]">•</span>
                        <span className="text-[11px] text-[#A0A0A0] uppercase tracking-widest">
                          {item.duration}
                        </span>
                      </div>
                      <span className="self-start sm:self-auto text-[9px] font-semibold uppercase tracking-widest text-[#707070]">
                        {item.type}
                      </span>
                    </div>

                    <h3 className="mt-2 text-[15px] font-medium text-[#1A1A1A] leading-snug">
                      {item.title}
                    </h3>
                    
                    {item.notes && (
                      <p className="mt-1 text-xs text-[#707070] leading-relaxed font-light">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="text-center py-6 text-[#A0A0A0] text-xs uppercase tracking-widest">
              No schedule items
            </div>
          )}
        </div>
      </div>

      {/* Task Priority Breakdown */}
      <div className="space-y-6">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
          Strategic Task Breakdown
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Do First */}
          <div className="p-6 bg-[#FDFDFD] border border-[#E5E5E5] rounded-lg flex flex-col justify-between space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-black font-semibold text-[10px] tracking-widest uppercase">
                <AlertCircle className="w-3.5 h-3.5" />
                Tackle First
              </div>
              <p className="text-xs text-[#707070] font-light leading-relaxed">
                Execute during prime high cognitive hours.
              </p>
            </div>
            <ul className="space-y-2 pt-4 border-t border-[#F0F0F0]">
              {briefing.taskCategorization.doFirst && briefing.taskCategorization.doFirst.length > 0 ? (
                briefing.taskCategorization.doFirst.map((task, i) => (
                  <li key={i} className="text-[13px] font-medium text-[#1A1A1A] flex items-baseline gap-2">
                    <span className="text-black">•</span>
                    <span className="truncate">{task}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#A0A0A0] italic">No critical tasks</li>
              )}
            </ul>
          </div>

          {/* Quick Wins */}
          <div className="p-6 bg-[#FDFDFD] border border-[#E5E5E5] rounded-lg flex flex-col justify-between space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-black font-semibold text-[10px] tracking-widest uppercase">
                <CheckCircle className="w-3.5 h-3.5" />
                Quick Wins
              </div>
              <p className="text-xs text-[#707070] font-light leading-relaxed">
                Simple, fast actions to gain mental velocity.
              </p>
            </div>
            <ul className="space-y-2 pt-4 border-t border-[#F0F0F0]">
              {briefing.taskCategorization.quickWins && briefing.taskCategorization.quickWins.length > 0 ? (
                briefing.taskCategorization.quickWins.map((task, i) => (
                  <li key={i} className="text-[13px] font-medium text-[#1A1A1A] flex items-baseline gap-2">
                    <span className="text-black">•</span>
                    <span className="truncate">{task}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#A0A0A0] italic">No quick wins today</li>
              )}
            </ul>
          </div>

          {/* Postpone */}
          <div className="p-6 bg-[#FDFDFD] border border-[#E5E5E5] rounded-lg flex flex-col justify-between space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-black font-semibold text-[10px] tracking-widest uppercase">
                <Coffee className="w-3.5 h-3.5" />
                Defer / Postpone
              </div>
              <p className="text-xs text-[#707070] font-light leading-relaxed">
                Can wait or handle in low energy blocks.
              </p>
            </div>
            <ul className="space-y-2 pt-4 border-t border-[#F0F0F0]">
              {briefing.taskCategorization.delegateOrPostpone && briefing.taskCategorization.delegateOrPostpone.length > 0 ? (
                briefing.taskCategorization.delegateOrPostpone.map((task, i) => (
                  <li key={i} className="text-[13px] font-medium text-[#1A1A1A] flex items-baseline gap-2">
                    <span className="text-[#A0A0A0]">•</span>
                    <span className="truncate">{task}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#A0A0A0] italic">All items prioritized</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

