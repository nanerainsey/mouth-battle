import React, { useState, useEffect } from 'react';
import { chatCompletion } from '../lib/ai';

const STYLE_MAP = {
  calm: { label: '沉稳型选手', emoji: '🧘', color: 'from-blue-500 to-cyan-400', tagBg: 'bg-blue-50 text-blue-700' },
  aggressive: { label: '火力全开型', emoji: '🔥', color: 'from-red-500 to-orange-400', tagBg: 'bg-red-50 text-red-700' },
  funny: { label: '幽默大师', emoji: '😂', color: 'from-yellow-400 to-amber-500', tagBg: 'bg-amber-50 text-amber-700' },
  weak: { label: '佛系忍者', emoji: '🐢', color: 'from-slate-400 to-slate-500', tagBg: 'bg-slate-100 text-slate-600' },
  savage: { label: '毒舌王者', emoji: '👑', color: 'from-purple-500 to-pink-500', tagBg: 'bg-purple-50 text-purple-700' },
  wise: { label: '人间清醒', emoji: '🦉', color: 'from-emerald-500 to-teal-400', tagBg: 'bg-emerald-50 text-emerald-700' },
};

function buildReviewPrompt(scenario, chatHistory) {
  const dialogue = chatHistory
    .filter(m => m.role !== 'system')
    .map(m => m.role === 'assistant' ? `对手：${m.content}` : `用户：${m.content}`)
    .join('\n');

  return [
    {
      role: 'system',
      content: `你是一个幽默毒舌的对话点评专家。用户刚刚完成了一场「${scenario.title}」的嘴替模拟对话。

请根据完整对话内容，生成一份JSON格式的点评报告。重要：你只需要点评「用户」的表现，不要点评对手说了什么。对手的话只是背景上下文。

要求：
1. style: 从以下风格中选一个最匹配用户表现的: calm(沉稳理性), aggressive(火力全开), funny(幽默化解), weak(佛系退让), savage(毒舌反杀), wise(人间清醒)
2. summary: 一段幽默、有梗的总结点评（2-4句话），要具体引用用户说过的话来点评，不要泛泛而谈。风格参考脱口秀/吐槽大会的点评方式。不要用数字评分。不要评价对手的表现。
3. tips: 一个数组，包含2-3条针对这个场景的高情商参考回复建议，每条包含tag(简短标签如"温柔反杀""以退为进")和text(具体的参考话术)

严格返回JSON，不要markdown代码块，不要多余文字：
{"style":"...","summary":"...","tips":[{"tag":"...","text":"..."},{"tag":"...","text":"..."}]}`
    },
    {
      role: 'user',
      content: `场景：${scenario.title}\n对手角色：${scenario.opponent.name}\n\n对话记录：\n${dialogue}`
    }
  ];
}

function parseLLMReview(text) {
  try {
    // 尝试提取JSON（处理可能的markdown包裹）
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const data = JSON.parse(jsonMatch[0]);
    if (data.style && data.summary && Array.isArray(data.tips)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

// Fallback: 关键词分析（当LLM不可用时）
function analyzeStyleFallback(responses) {
  const allText = responses.join(' ');
  const scores = { calm: 0, aggressive: 0, funny: 0, weak: 0 };
  const wordSets = {
    calm: ['理解', '确实', '谢谢', '不过', '虽然', '建议', '觉得', '尊重'],
    aggressive: ['滚', '傻', '闭嘴', '废物', '垃圾', '怼', '卧槽'],
    funny: ['哈哈', '笑', '开玩笑', '逗', '搞笑', '嘿嘿'],
    weak: ['好吧', '算了', '随便', '嗯', '哦', '行吧', '无所谓'],
  };
  Object.entries(wordSets).forEach(([key, words]) => {
    words.forEach(w => { if (allText.includes(w)) scores[key] += 2; });
  });
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return best[0][1] === 0 ? 'calm' : best[0][0];
}

export default function ReviewPanel({ scenario, userResponse, onRetry, onHome }) {
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [meta, setMeta] = useState(STYLE_MAP.calm);
  const [tips, setTips] = useState([]);

  // 从 userResponse 提取数据
  const responses = userResponse?.responses || (Array.isArray(userResponse) ? userResponse : [userResponse]);
  const chatHistory = userResponse?.chatHistory || [];

  useEffect(() => {
    let cancelled = false;

    async function generateReview() {
      // 优先尝试 LLM
      if (chatHistory.length > 0) {
        try {
          const messages = buildReviewPrompt(scenario, chatHistory);
          const result = await chatCompletion(messages, { temperature: 0.95, maxTokens: 500 });
          const parsed = parseLLMReview(result);
          if (parsed && !cancelled) {
            const styleMeta = STYLE_MAP[parsed.style] || STYLE_MAP.calm;
            setMeta(styleMeta);
            setSummaryText(parsed.summary);
            setTips(parsed.tips);
            setLoading(false);
            setTimeout(() => !cancelled && setRevealed(true), 300);
            return;
          }
        } catch {
          // LLM 失败，使用 fallback
        }
      }

      // Fallback: 使用本地分析 + 预设数据
      if (!cancelled) {
        const style = analyzeStyleFallback(responses);
        const styleMeta = STYLE_MAP[style] || STYLE_MAP.calm;
        const pool = scenario.summaries?.[style] || ['对话结束了，你的表现...独一无二 🤷'];
        const text = pool[Math.floor(Math.random() * pool.length)];
        const fallbackTips = scenario.referenceReplies || [];
        setMeta(styleMeta);
        setSummaryText(text);
        setTips(fallbackTips);
        setLoading(false);
        setTimeout(() => !cancelled && setRevealed(true), 300);
      }
    }

    generateReview();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-6">
          <div className="relative w-24 h-24 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 to-pink-400 animate-pulse opacity-30"></div>
            <div className="absolute inset-2 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 animate-spin-slow flex items-center justify-center">
              <span className="text-4xl animate-bounce-slow">🤔</span>
            </div>
          </div>
          <div>
            <p className="text-lg font-bold text-slate-700">AI 正在憋大招...</p>
            <p className="text-sm text-slate-400 mt-1">正在认真审阅你的每一句回复</p>
          </div>
          <div className="flex justify-center gap-1.5">
            <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
            <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
            <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
          </div>
        </div>

        <style>{`
          @keyframes spin-slow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .animate-spin-slow { animation: spin-slow 3s linear infinite; }
          @keyframes bounce-slow {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-6px); }
          }
          .animate-bounce-slow { animation: bounce-slow 1.5s ease-in-out infinite; }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 pt-8">
      <div className="w-full max-w-md space-y-4">

        <div className={`bg-gradient-to-br ${meta.color} rounded-3xl p-8 text-white text-center shadow-xl relative overflow-hidden animate-fade-in`}>
          <div className="relative z-10">
            <div className="text-6xl mb-3 animate-bounce-slow">{meta.emoji}</div>
            <div className="text-2xl font-black mb-2">{meta.label}</div>
            <div className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-sm">
              {scenario.title}
            </div>
          </div>
          <div className="absolute top-0 left-0 w-full h-full opacity-10">
            <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle,white,transparent)] animate-spin-slow"></div>
          </div>
        </div>

        <div className={`bg-white rounded-2xl p-5 shadow-sm border border-slate-100 transition-all duration-500 ${revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-start gap-3">
            <span className="text-2xl flex-shrink-0 mt-0.5">📝</span>
            <div>
              <div className="text-xs font-bold text-slate-400 mb-1">AI 点评</div>
              <p className="text-slate-700 text-[15px] leading-relaxed">{summaryText}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="text-xs font-bold text-slate-400 mb-3">你的回复</div>
          <div className="space-y-2">
            {responses.map((r, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-[10px] font-bold text-slate-300 mt-1 flex-shrink-0">#{i + 1}</span>
                <div className="bg-[#95ec69]/20 px-3 py-2 rounded-xl rounded-tr-none text-sm text-slate-700 leading-relaxed">
                  {r}
                </div>
              </div>
            ))}
          </div>
        </div>

        {tips.length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="text-xs font-bold text-slate-400 mb-3 flex items-center">
              <span className="mr-1.5">✨</span> 高情商参考
            </div>
            <div className="space-y-3">
              {tips.map((tip, idx) => (
                <div key={idx} className="group border border-slate-100 rounded-xl p-3 hover:border-blue-200 hover:shadow-md transition-all">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.tagBg}`}>
                    {tip.tag}
                  </span>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1.5">{tip.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2 pb-8 animate-fade-in" style={{ animationDelay: '0.6s' }}>
          <button
            onClick={onRetry}
            className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-colors"
          >
            再来一次
          </button>
          <button
            onClick={onHome}
            className="flex-1 py-3 px-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
          >
            换个场景
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow { animation: spin-slow 20s linear infinite; }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow { animation: bounce-slow 2s ease-in-out infinite; }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out both;
        }
      `}</style>
    </div>
  );
}
