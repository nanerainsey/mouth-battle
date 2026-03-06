import React from 'react';
import { scenarios } from '../data/scenarios';

const DIFFICULTY_CONFIG = {
  beginner: { label: '初级', color: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-200', accent: 'text-emerald-600', stars: '⭐' },
  intermediate: { label: '中级', color: 'bg-amber-100 text-amber-700', border: 'border-amber-200', accent: 'text-amber-600', stars: '⭐⭐' },
  advanced: { label: '高级', color: 'bg-red-100 text-red-700', border: 'border-red-200', accent: 'text-red-600', stars: '⭐⭐⭐' },
};

const GROUPS = [
  { key: 'beginner', title: '初级挑战', subtitle: '热身局，先练练手感' },
  { key: 'intermediate', title: '中级挑战', subtitle: '对手开始用套路了，小心别上当' },
  { key: 'advanced', title: '高级挑战', subtitle: '地狱难度，对方是操控术大师' },
];

export default function HomePage({ onSelectScenario }) {
  const grouped = GROUPS.map(g => ({
    ...g,
    scenarios: scenarios.filter(s => s.difficulty === g.key),
    config: DIFFICULTY_CONFIG[g.key],
  }));

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-10 pt-8">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-800 mb-3 tracking-tight">
            嘴替模拟器
            <span className="text-2xl ml-2">💬</span>
          </h1>
          <p className="text-slate-500 text-lg">
            练就一张高情商的嘴，优雅回怼尴尬瞬间
          </p>
        </header>

        <nav className="flex justify-center gap-3 mb-8">
          {GROUPS.map(g => {
            const cfg = DIFFICULTY_CONFIG[g.key];
            return (
              <button
                key={g.key}
                onClick={() => document.getElementById(`section-${g.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 border ${cfg.color} ${cfg.border} hover:scale-105 hover:shadow-sm active:scale-95`}
              >
                {cfg.stars} {cfg.label}
              </button>
            );
          })}
        </nav>

        {grouped.map(group => (
          <section key={group.key} id={`section-${group.key}`} className="mb-10 scroll-mt-4">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-lg">{group.config.stars}</span>
              <div>
                <h2 className="text-xl font-bold text-slate-800">{group.title}</h2>
                <p className="text-xs text-slate-400">{group.subtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {group.scenarios.map((scenario) => (
                <div
                  key={scenario.id}
                  onClick={() => onSelectScenario(scenario)}
                  className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer border border-slate-100 hover:-translate-y-1 group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-4xl filter drop-shadow-sm group-hover:scale-110 transition-transform duration-300">
                      {scenario.emoji}
                    </span>
                    <div className="flex gap-1.5 items-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${group.config.color}`}>
                        {group.config.label}
                      </span>
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                        {scenario.category}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors">
                    {scenario.title}
                  </h3>

                  <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed">
                    {scenario.description}
                  </p>

                  <div className="mt-4 flex items-center text-blue-500 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    开始挑战 <span className="ml-1">→</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <footer className="text-center mt-12 text-slate-400 text-sm pb-8">
          © 2024 嘴替模拟器 • 提升你的沟通艺术
        </footer>
      </div>
    </div>
  );
}
