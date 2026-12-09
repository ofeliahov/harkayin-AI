'use client';

import { FormEvent, useState } from 'react';

type Source = { title: string; url: string };

const taxRates: Record<string, string> = {
  vat: '20',
  profit: '18',
  income: '20',
  turnover: '5',
};

type Message = {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
};

const suggestions = [
  'Ո՞վ է համարվում ԱԱՀ վճարող',
  'Ինչպե՞ս է հաշվարկվում շահութահարկը',
  'Ի՞նչ է հարկային պարտավորության ապառքը',
  'Որո՞նք են հարկային հաշվարկ ներկայացնելու ժամկետները',
];

export default function Home() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [taxType, setTaxType] = useState('vat');
  const [taxAmount, setTaxAmount] = useState('');
  const [taxResult, setTaxResult] = useState<number | null>(null);
  const [taxRate, setTaxRate] = useState('20');

  function calculateTax() {
    const amount = Number(taxAmount);
    const rate = Number(taxRate);

    if (!Number.isFinite(amount) || !Number.isFinite(rate) || amount <= 0 || rate < 0) {
      setTaxResult(null);
      return;
    }

    setTaxResult((amount * rate) / 100);
  }

  async function submit(e?: FormEvent, preset?: string) {
    e?.preventDefault();
    const q = (preset ?? question).trim();
    if (!q || loading) return;
    setMessages((old) => [...old, { role: 'user', content: q }]);
    setQuestion('');
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Հարցումը չհաջողվեց։');
      setMessages((old) => [...old, { role: 'assistant', content: data.answer, sources: data.sources }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Անսպասելի սխալ։');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">Հ</div>
          <div>
            <b>ՀԱՐԿԱՅԻՆ AI</b>
            <span>Իրավական օգնական</span>
          </div>
        </div>
        <div className="side-label">ԱՇԽԱՏԱՆՔԱՅԻՆ ՏԱՐԱԾՔ</div>
        <button className="new-chat" onClick={() => setMessages([])}>
          ＋ Նոր հարցում
        </button>
        <div className="side-note">
          <div className="note-icon">§</div>
          <div>
            <b>Իրավական հիմք</b>
            <p>ՀՀ հարկային օրենսգիրք</p>
            <a href="https://www.arlis.am/hy/acts/127335" target="_blank" rel="noreferrer">
              Դիտել ARLIS-ում ↗
            </a>
          </div>
        </div>
        <div className="sidebar-bottom">
          <span className="status-dot" /> Պաշտոնական աղբյուրի ռեժիմ
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="crumb">
            Գլխավոր <span>/</span> Հարց ու պատասխան
          </div>
          <div className="top-right">
            <span className="secure">
              <i /> Գաղտնի կապ
            </span>
            <div className="avatar">ՕԳ</div>
          </div>
        </header>

        <div className="content">
          <div className="prompt-card" style={{ marginBottom: '24px' }}>
            <div className="prompt-head">
              <div className="bot-icon">%</div>
              <div>
                <b>Հարկային հաշվիչ</b>
                <span>Կատարեք նախնական հարկային հաշվարկ</span>
              </div>
            </div>

            <label>Հարկատեսակ</label>
            <select
              value={taxType}
              onChange={(e) => {
                const selected = e.target.value;
                setTaxType(selected);
                setTaxRate(taxRates[selected] ?? '20');
                setTaxResult(null);
              }}
              style={{ width: '100%', padding: '12px', margin: '10px 0' }}
            >
              <option value="vat">ԱԱՀ</option>
              <option value="profit">Շահութահարկ</option>
              <option value="income">Եկամտային հարկ</option>
              <option value="turnover">Շրջանառության հարկ</option>
            </select>

            <label>Հարկման բազա (դրամ)</label>
            <input
              type="number"
              value={taxAmount}
              onChange={(e) => {
                setTaxAmount(e.target.value);
                setTaxResult(null);
              }}
              placeholder="Օրինակ՝ 1000000"
              style={{ width: '100%', padding: '12px', margin: '10px 0' }}
            />

            <label>Դրույքաչափ (%)</label>
            <input
              type="number"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              style={{ width: '100%', padding: '12px', margin: '10px 0' }}
            />

            <button type="button" onClick={calculateTax}>
              Հաշվարկել
            </button>

            {taxResult !== null && (
              <div style={{ marginTop: '20px' }}>
                <b>Նախնական հաշվարկի արդյունքը</b>
                <h2>{taxResult.toLocaleString('hy-AM')} դրամ</h2>
                <p>Հաշվարկը կատարվել է նշված բազայի և դրույքաչափի հիման վրա։</p>
              </div>
            )}
          </div>

          <div className="eyebrow">
            <span className="spark">✳</span> ՀԱՅԱՍՏԱՆԻ ՀԱՆՐԱՊԵՏՈՒԹՅՈՒՆ
          </div>
          <h1>
            Հարկային հարցերի
            <br />
            <em>խելացի պատասխաններ։</em>
          </h1>
          <p className="intro">
            Տվեք ձեր հարցը ՀՀ հարկային օրենսգրքի վերաբերյալ։ Օգնականը կփորձի գտնել համապատասխան իրավական դրույթը և ներկայացնել այն պարզ ու հասկանալի ձևով։
          </p>

          {messages.length === 0 ? (
            <>
              <div className="prompt-card">
                <div className="prompt-head">
                  <div className="bot-icon">✳</div>
                  <div>
                    <b>Ինչո՞վ կարող եմ օգնել</b>
                    <span>Հարցրեք հարկերի, հաշվարկների և հարկային պարտավորությունների մասին</span>
                  </div>
                </div>
                <form className="composer" onSubmit={(e) => submit(e)}>
                  <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Օրինակ՝ ինչպե՞ս է հաշվարկվում ԱԱՀ-ն..."
                    rows={2}
                  />
                  <button type="submit" disabled={!question.trim() || loading} aria-label="Ուղարկել">
                    ↑
                  </button>
                </form>
                <div className="composer-foot">
                  <span>↵ Ուղարկել հարցը</span>
                  <span>Պատասխանները հիմնվում են իրավական աղբյուրների վրա</span>
                </div>
              </div>
              <div className="suggest-title">ՀԱՐՑԵՐԻ ՕՐԻՆԱԿՆԵՐ</div>
              <div className="suggestions">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => submit(undefined, s)}>
                    {s}
                    <span>↗</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="conversation">
              {messages.map((m, i) => (
                <div className={`message ${m.role}`} key={i}>
                  <div className="message-avatar">{m.role === 'user' ? 'ԴՈՒ' : '§'}</div>
                  <div className="message-body">
                    <b>{m.role === 'user' ? 'Ձեր հարցը' : 'Հարկային AI'}</b>
                    <p>{m.content}</p>
                    {m.sources?.length ? (
                      <div className="sources">
                        <b>Իրավական աղբյուրներ</b>
                        {m.sources.map((s, index) => (
                          <a key={`${s.title}-${index}`} href={s.url} target="_blank" rel="noreferrer">
                            {s.title} — Դիտել ARLIS-ում ↗
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="loading">
                  <span />
                  <span />
                  <span /> Պատասխանը պատրաստվում է…
                </div>
              )}
              <form className="composer followup" onSubmit={(e) => submit(e)}>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Տվեք հաջորդ հարցը…"
                  rows={2}
                />
                <button type="submit" disabled={!question.trim() || loading}>
                  ↑
                </button>
              </form>
            </div>
          )}

          {error && <div className="error">{error}</div>}
          <div className="disclaimer">
            Ուշադրություն․ AI-ի պատասխանը տեղեկատվական բնույթ ունի և չի փոխարինում մասնագիտական իրավաբանական կամ հարկային խորհրդատվությանը։ Կարևոր որոշումներից առաջ ստուգեք գործող իրավական ակտի ամբողջական տեքստը։
          </div>
        </div>
        <footer>
          <span>© 2026 ՀԱՐԿԱՅԻՆ AI</span>
          <span>Տեղեկատվական համակարգ • Հայաստան</span>
        </footer>
      </section>
    </main>
  );
}
