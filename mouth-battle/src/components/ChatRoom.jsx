import React, { useState, useEffect, useRef, useCallback } from 'react';
import { chatCompletion } from '../lib/ai';

const TOTAL_ROUNDS = 3;

const DIFFICULTY_PROMPTS = {
  beginner: `规则：
1. 始终保持角色，用口语化、生活化的语气说话
2. 根据对方的回复动态调整你的反应：
   - 如果对方很凶→你也会气急或缩一缩
   - 如果对方很幽默→你可能会被逗笑或不甘示弱
   - 如果对方很理性→你会开始讲道理或找新的角度追击
   - 如果对方很软弱→你会变本加厉
   可以使用现实中的交涉技巧，如转移话题，避重就轻等等，可以刻薄锐利一些
3. 每次回复1-2句话，简短有力，像微信聊天一样
4. 可以用语气词、口头禅、表情，让对话更真实
5. 不要用括号描述动作，直接说话就行`,
  intermediate: `规则：
1. 始终保持角色，用口语化、生活化的语气说话，要有明显的性格特征和口头禅
2. 你是一个难缠的对手，擅长使用以下话术技巧：
   - 道德绑架："我这都是为你好""你怎么这么不懂事"
   - 偷换概念：把对方的合理诉求歪曲成"小气""计较""不懂感恩"
   - 拉帮结伙："大家都觉得...""别人都说你..."
   - 翻旧账：突然提起不相关的旧事来转移话题
3. 根据对方的回复动态调整策略：
   - 对方很凶→你先示弱再反咬一口，扮演受害者
   - 对方很幽默→你假装没听懂或者说"别转移话题"
   - 对方很理性→你用情感攻势，说"你就是太冷血了"
   - 对方很软弱→你立刻得寸进尺，提出更过分的要求
4. 每次回复1-3句话，语气要有压迫感但不能太离谱
5. 不要用括号描述动作，直接说话就行`,
  advanced: `规则：
1. 始终保持角色，你是一个极其难缠、城府很深的对手
2. 你精通以下高级操控术，每轮至少组合使用2种：
   - 煤气灯效应(Gaslighting)："你想多了""根本没这回事""是你太敏感了"
   - 双重束缚：给对方设套，无论怎么回答都能被你抓住把柄
   - 权威压制：用身份、资历、年龄、关系来压人
   - 情感绑架+道德审判："你的良心不会痛吗""做人要有底线"
   - 舆论绑架：拉拢旁观者，制造群体压力
   - 装可怜反杀：先示弱博同情，再倒打一耙
   - 移花接木：故意曲解对方的话，引导到对你有利的方向
3. 根据对方回复精准反击：
   - 对方很凶→你冷静反问，用逻辑陷阱让对方自相矛盾，或者装无辜博取围观者同情
   - 对方很幽默→你突然严肃起来说"这不是开玩笑的事"，把气氛拉回紧张
   - 对方很理性→你用"你说这些有什么用？"来否定，或者抓住某个细节穷追猛打
   - 对方很软弱→你彻底拿捏住，提出极端要求，不给台阶下
4. 每次回复2-3句话，要有城府、有攻击性，但表面上可以很客气
5. 绝不轻易认输或松口，就算被说中了也要强行圆回来
6. 不要用括号描述动作，直接说话就行`,
};

function buildSystemPrompt(scenario) {
  const diff = scenario.difficulty || 'beginner';
  const rules = DIFFICULTY_PROMPTS[diff] || DIFFICULTY_PROMPTS.beginner;
  return `你现在要扮演"${scenario.opponent.name}"这个角色，场景是「${scenario.title}」。
背景：${scenario.description}
你的性格特点：根据场景设定，你是一个${scenario.title}的角色。

${rules}`;
}

export default function ChatRoom({ scenario, onBack, onSubmit }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [roundIndex, setRoundIndex] = useState(0);
  const [allResponses, setAllResponses] = useState([]);
  const [inputDisabled, setInputDisabled] = useState(true);
  const messagesEndRef = useRef(null);
  const chatHistoryRef = useRef([]);

  useEffect(() => {
    chatHistoryRef.current = [
      { role: 'system', content: buildSystemPrompt(scenario) },
      { role: 'assistant', content: scenario.opener },
    ];
    const timer = setTimeout(() => {
      setMessages([{ role: 'opponent', text: scenario.opener }]);
      setIsTyping(false);
      setInputDisabled(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [scenario]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || inputDisabled) return;
    const text = inputText.trim();
    setInputText('');
    setInputDisabled(true);

    setMessages(prev => [...prev, { role: 'user', text }]);
    setAllResponses(prev => [...prev, text]);
    chatHistoryRef.current.push({ role: 'user', content: text });

    const nextRound = roundIndex + 1;
    if (nextRound <= TOTAL_ROUNDS) {
      setIsTyping(true);
      try {
        const isLast = nextRound === TOTAL_ROUNDS;
        const hint = isLast
          ? '\n(这是最后一轮对话，请给一个收尾性的回复)'
          : '';
        const llmMessages = [
          ...chatHistoryRef.current,
          ...(hint ? [{ role: 'system', content: hint }] : []),
        ];
        const reply = await chatCompletion(llmMessages);
        chatHistoryRef.current.push({ role: 'assistant', content: reply });
        setMessages(prev => [...prev, { role: 'opponent', text: reply }]);
      } catch {
        const fallback = scenario.rounds?.[roundIndex];
        const fallbackText = typeof fallback === 'string'
          ? fallback
          : fallback?.calm || '哼，算你狠。';
        chatHistoryRef.current.push({ role: 'assistant', content: fallbackText });
        setMessages(prev => [...prev, { role: 'opponent', text: fallbackText }]);
      }
      setRoundIndex(nextRound);
      setIsTyping(false);
      setInputDisabled(false);
    } else {
      onSubmit({ responses: [...allResponses, text], chatHistory: chatHistoryRef.current });
    }
  }, [inputText, inputDisabled, roundIndex, scenario, allResponses, onSubmit]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const remaining = TOTAL_ROUNDS - roundIndex;
  const isLastRound = roundIndex >= TOTAL_ROUNDS;

  return (
    <div className="flex flex-col h-screen bg-slate-100 max-w-md mx-auto shadow-2xl overflow-hidden relative">
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>

        <div className="flex flex-col items-center">
          <span className="font-bold text-slate-800 text-base">{scenario.opponent.name}</span>
          <span className="text-[10px] text-slate-400 font-medium bg-slate-100 px-2 py-0.5 rounded-full mt-0.5">
            {scenario.title}
          </span>
        </div>

        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-lg">
          {scenario.opponent.avatar}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f5f5f5]">
        <div className="text-center text-xs text-slate-400 my-4">
          {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            {msg.role === 'opponent' && (
              <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xl mr-2 shadow-sm flex-shrink-0">
                {scenario.opponent.avatar}
              </div>
            )}

            <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl shadow-sm text-[15px] leading-relaxed break-words relative ${
              msg.role === 'user'
                ? 'bg-[#95ec69] text-slate-900 rounded-tr-none'
                : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
            }`}>
              {msg.text}
              <div className={`absolute top-0 w-0 h-0 border-[6px] border-transparent ${
                msg.role === 'user'
                  ? '-right-[6px] border-t-[#95ec69] border-l-[#95ec69]'
                  : '-left-[6px] border-t-white border-r-white'
              }`}></div>
            </div>

            {msg.role === 'user' && (
              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-sm ml-2 shadow-sm flex-shrink-0 text-indigo-600 font-bold border border-indigo-200">
                我
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start animate-fade-in">
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xl mr-2 shadow-sm">
              {scenario.opponent.avatar}
            </div>
            <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none shadow-sm border border-slate-100 flex items-center space-x-1">
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="bg-[#f7f7f7] border-t border-slate-200 p-3 pb-safe">
        <div className="flex items-end space-x-2 bg-white rounded-xl border border-slate-200 p-2 shadow-sm focus-within:ring-2 focus-within:ring-green-500/20 focus-within:border-green-500 transition-all">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={inputDisabled ? '对方正在输入...' : '输入你的神回复...'}
            disabled={inputDisabled}
            className="flex-1 max-h-32 min-h-[44px] bg-transparent border-none focus:ring-0 resize-none py-2.5 px-2 text-slate-800 placeholder:text-slate-400 text-[15px] disabled:opacity-50"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || inputDisabled}
            className={`mb-1 p-2 rounded-lg font-medium text-sm transition-all duration-200 flex-shrink-0 ${
              inputText.trim() && !inputDisabled
                ? 'bg-[#95ec69] text-green-900 hover:bg-[#89d961] shadow-sm'
                : 'bg-slate-100 text-slate-300 cursor-not-allowed'
            }`}
          >
            {isLastRound ? '结束对话' : '发送'}
          </button>
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 mt-1.5 px-1">
          <span>{isLastRound ? '最后一轮回复' : `还剩 ${remaining} 轮对话`}</span>
          <span>{inputText.length}/200</span>
        </div>
      </div>

      <style>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out forwards;
        }
        .pb-safe {
          padding-bottom: env(safe-area-inset-bottom, 20px);
        }
      `}</style>
    </div>
  );
}
