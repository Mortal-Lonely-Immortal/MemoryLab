import React, { useEffect, useRef, useState } from 'react';
import { Renderer } from '@openuidev/react-lang';
import { openuiChatLibrary } from '@openuidev/react-ui/genui-lib';
import { docs, errorText } from '../api';
import { PageHead, Surface, Btn, ErrorBox, Loading, TextAreaInput } from '../components';

function toOpenUILang(text) {
  // OpenUI Lang's TextContent is the safest rendering target for a plain
  // assistant answer. JSON.stringify gives a valid quoted string including
  // newlines and quotes.
  return `root = TextContent(${JSON.stringify(String(text || ''))})`;
}

function AssistantText({ text }) {
  let fallback = false;
  return (
    <div>
      <Renderer
        response={toOpenUILang(text)}
        library={openuiChatLibrary}
        onError={() => { fallback = true; }}
      />
      {fallback ? <div style={{ whiteSpace: 'pre-wrap' }}>{text}</div> : null}
    </div>
  );
}

export default function TutorPage() {
  const demo = import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo');
  const [messages, setMessages] = useState(() => demo ? [{ role: 'assistant', text: '虚拟内存是操作系统给每个进程的一张“地址空间地图”。程序看到的是连续可用的地址，真正的物理页由页表映射，缺页时再从磁盘换入。这样每个进程都以为自己独占内存，系统也能把有限物理内存分给更多进程。' }] : []);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const logRef = useRef(null);

  async function loadHistory() {
    setLoading(true);
    setError('');
    try {
      const data = await docs('/tutor/history?user_id=1', { timeout: 15000 });
      const rows = Array.isArray(data) ? data : (data?.history || []);
      setMessages(rows.map((r) => ({ role: r.role === 'user' ? 'user' : 'assistant', text: r.content || r.text || '' })));
    } catch (e) {
      // An empty history is acceptable; the tutor endpoint may be unavailable.
      setError(errorText(e));
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (demo) { setLoading(false); return; }
    loadHistory();
  }, [demo]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setError('');
    setSending(true);
    setMessages((rows) => [...rows, { role: 'user', text }]);
    try {
      const data = await docs('/tutor/chat', {
        method: 'POST',
        body: { question: text, user_id: 1 },
        timeout: 120000,
      });
      const answer = data?.answer || data?.content || data?.message || '（没有返回内容）';
      setMessages((rows) => [...rows, { role: 'assistant', text: String(answer) }]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }

  async function clearHistory() {
    if (!window.confirm('清空导师对话历史？')) return;
    try {
      await docs('/tutor/history/clear', { method: 'POST', body: { user_id: 1 }, timeout: 15000 });
      setMessages([]);
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <div>
      <PageHead kicker="DEEPTUTOR / OPENUI RENDERER" title="AI 导师" sub="回答通过 OpenUI 运行时渲染；模型仍使用现有 DeepTutor 接口。" >
        <Btn onClick={loadHistory} disabled={loading || sending}>读取历史</Btn>
      </PageHead>

      {error ? <ErrorBox>{error}</ErrorBox> : null}

      <div className="ml-chat">
        <div className="ml-chat-panel">
          <div className="ml-chat-head">
            <span className="ml-chip">DEEPTUTOR · {sending ? '思考中' : '就绪'}</span>
            <Btn onClick={clearHistory} disabled={sending}>清空历史</Btn>
          </div>
          <div className="ml-chat-log" ref={logRef}>
            {loading ? <Loading text="正在读取历史" /> : null}
            {!loading && !messages.length ? (
              <div className="ml-empty">
                <b>开始一段对话</b>
                <p>问课程概念、题目或学习路径。回答会通过 OpenUI 的 Renderer 呈现。</p>
              </div>
            ) : null}
            {messages.map((m, i) => (
              <div className={`ml-chat-msg ${m.role}`} key={`${m.role}-${i}`}>
                <div className="ml-chat-msg-label">{m.role === 'user' ? 'YOU' : 'DEEPTUTOR · OPENUI'}</div>
                <div className="ml-chat-bubble">
                  {m.role === 'assistant' ? <AssistantText text={m.text} /> : m.text}
                </div>
              </div>
            ))}
            {sending ? (
              <div className="ml-chat-msg assistant">
                <div className="ml-chat-msg-label">DEEPTUTOR · OPENUI</div>
                <div className="ml-chat-bubble"><span className="ml-spinner" /></div>
              </div>
            ) : null}
          </div>
          <div className="ml-chat-input">
            <TextAreaInput
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
              }}
              placeholder="问课程、题目或学习路径…（Enter 发送，Shift+Enter 换行）"
              disabled={sending}
            />
            <Btn primary onClick={send} disabled={sending || !input.trim()}>发送</Btn>
          </div>
        </div>

        <aside className="ml-chat-side">
          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">运行方式</h2>
            <p className="ml-card-sub">
              这里使用 OpenUI Renderer + openuiChatLibrary 渲染回答。DeepTutor 仍通过现有的 HTTP 接口返回内容。
            </p>
          </Surface>
          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">快捷问题</h2>
            <div className="ml-list">
              {['解释一下虚拟内存', '进程和线程的区别', '给我一道文件系统练习题'].map((q) => (
                <button
                  type="button"
                  key={q}
                  className="ml-list-row"
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => { setInput(q); }}
                >
                  <span className="ml-list-front">{q}</span>
                  <span className="ml-list-meta">填入</span>
                </button>
              ))}
            </div>
          </Surface>
        </aside>
      </div>
    </div>
  );
}
