import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  MessageSquareCode, 
  Send, 
  Sparkles, 
  Bot, 
  User as UserIcon,
  Loader2,
  Terminal
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

const quickPrompts = [
  "Which laptops require replacement this quarter?",
  "Which devices have outdated Windows versions?",
  "List security non-compliant devices.",
  "Show support ticket summaries."
];

export default function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { 
      id: 'welcome', 
      sender: 'bot', 
      text: "### Hello! I am the CotokaX Workspace Intelligence Agent.\n\nAsk me details about your device inventory, expiring warranties, security policies, active Helpdesk tickets, or OS software levels. Click any of the quick prompt suggestions below to see me analyze the database in real-time!", 
      timestamp: new Date().toLocaleTimeString() 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleAskQuestion = async (questionText: string) => {
    if (!questionText.trim() || loading) return;

    // User message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: questionText,
      timestamp: new Date().toLocaleTimeString()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/ai/ask', { question: questionText });
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: response.data.answer,
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: "**Failed to compile response.** System was unable to contact the local database analyzer. Please ensure the backend server is running.",
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Helper to render markdown table/headers as JSX safely
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    let inTable = false;
    let tableHeaders: string[] = [];
    let tableRows: string[][] = [];

    const jsxElements: React.ReactNode[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      // Table parsing
      if (trimmed.startsWith('|')) {
        inTable = true;
        const cols = trimmed.split('|').map(c => c.trim()).filter((c, i, arr) => i > 0 && i < arr.length - 1);
        
        // Skip separator line |---|---|
        if (cols.every(c => c.startsWith('-') || c === '')) {
          return;
        }

        if (tableHeaders.length === 0) {
          tableHeaders = cols;
        } else {
          tableRows.push(cols);
        }
        return;
      }

      // If table ended, render table accumulated
      if (inTable && !trimmed.startsWith('|')) {
        inTable = false;
        jsxElements.push(renderTableJsx(idx.toString(), tableHeaders, tableRows));
        tableHeaders = [];
        tableRows = [];
      }

      // Headers ###
      if (trimmed.startsWith('###')) {
        jsxElements.push(<h3 key={idx} className="font-display text-sm font-bold text-indigo-300 mt-4 mb-2">{trimmed.replace('###', '').trim()}</h3>);
      } 
      // Bullet points *
      else if (trimmed.startsWith('*') || trimmed.startsWith('-')) {
        // Handle bolding in bullets e.g. * **Title:** details
        const content = trimmed.substring(1).trim();
        jsxElements.push(
          <li key={idx} className="list-disc ml-5 text-xs text-slate-300 py-0.5">
            {renderInlineMarkdown(content)}
          </li>
        );
      } 
      // Paragraph text
      else if (trimmed !== '') {
        jsxElements.push(
          <p key={idx} className="text-xs text-slate-300 leading-relaxed py-1">
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      }
    });

    // Cleanup final table if still in progress
    if (inTable && tableHeaders.length > 0) {
      jsxElements.push(renderTableJsx('final-table', tableHeaders, tableRows));
    }

    return <div className="space-y-1">{jsxElements}</div>;
  };

  const renderTableJsx = (key: string, headers: string[], rows: string[][]) => {
    return (
      <div key={key} className="overflow-x-auto my-3 border border-white/5 rounded-xl bg-slate-950/40">
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr className="border-b border-white/5 bg-slate-900/60 font-bold text-slate-400">
              {headers.map((h, i) => (
                <th key={i} className="px-3 py-2 font-display uppercase tracking-wider">{h.replace(/\*\*/g, '')}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03] text-slate-300 font-medium">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-white/[0.01]">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2 leading-relaxed">
                    {renderInlineMarkdown(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderInlineMarkdown = (text: string) => {
    // Basic inline code replacement `code`
    let parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono text-[10px]">{part.slice(1, -1)}</code>;
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="text-slate-100 font-bold">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="max-w-4xl mx-auto h-[78vh] flex flex-col glass-panel rounded-3xl overflow-hidden shadow-2xl animate-slide-in border border-white/5 relative">
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
      
      {/* Header bar */}
      <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between bg-slate-900/40 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-200">CotokaX Intelligent Agent</h3>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Enterprise Copilot</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold bg-emerald-500/5 px-2.5 py-1 rounded-full border border-emerald-500/15">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Local Engine Active</span>
        </div>
      </div>

      {/* Chat scroll workspace */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-[#080b11]/80 to-[#0e1423]/80">
        {messages.map((m) => {
          const isBot = m.sender === 'bot';
          return (
            <div key={m.id} className={`flex gap-4 ${isBot ? '' : 'flex-row-reverse'}`}>
              {/* Avatar */}
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                isBot 
                  ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' 
                  : 'bg-slate-800 border-white/10 text-slate-300'
              }`}>
                {isBot ? <Bot size={18} /> : <UserIcon size={18} />}
              </div>

              {/* Message Bubble */}
              <div className={`p-4 rounded-2xl max-w-[85%] border shadow-md ${
                isBot 
                  ? 'bg-[#0f172a]/70 border-white/5 text-slate-200' 
                  : 'bg-indigo-600/10 border-indigo-500/20 text-slate-100'
              }`}>
                {isBot ? renderMarkdown(m.text) : <p className="text-xs leading-relaxed font-medium">{m.text}</p>}
                <span className="block text-[8px] text-slate-500 mt-2 font-bold text-right tracking-widest">{m.timestamp}</span>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center border bg-indigo-600/10 border-indigo-500/20 text-indigo-400 shrink-0">
              <Bot size={18} />
            </div>
            <div className="p-4 rounded-2xl bg-[#0f172a]/70 border border-white/5 flex items-center gap-2">
              <Loader2 className="animate-spin text-indigo-400" size={14} />
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Analyzing SQLite inventory database...</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggestion Chips & Form Input wrapper */}
      <div className="p-4 border-t border-white/5 bg-slate-900/40 shrink-0 space-y-4">
        {/* Sugesstion list */}
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleAskQuestion(q)}
              disabled={loading}
              className="px-3 py-1.5 text-[10px] font-bold text-slate-400 hover:text-slate-200 bg-white/[0.02] border border-white/5 hover:border-white/15 rounded-lg transition cursor-pointer disabled:opacity-30"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input prompt Form */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleAskQuestion(input); }} 
          className="flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Ask me: 'Which laptops require replacement this quarter?'"
            className="flex-1 px-4 py-3 rounded-xl text-xs font-medium glass-input"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-3 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-30 cursor-pointer shadow-lg shadow-indigo-500/15 shrink-0 transition"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
