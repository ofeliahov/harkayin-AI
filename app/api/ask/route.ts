import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ARLIS_URL = 'https://www.arlis.am/hy/acts/127335';
const CACHE_MS = 30 * 60 * 1000;
let cached: { at: number; text: string } | null = null;

function normalize(s: string) {
  return s.toLocaleLowerCase('hy-AM').replace(/[«»“”"'՝՛՞։.,;:()\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function getLawText() {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.text;
  const res = await fetch(ARLIS_URL, { headers: { 'User-Agent': 'HarkayinAI/1.0 (legal research assistant)' }, cache: 'no-store' });
  if (!res.ok) throw new Error('ARLIS պաշտոնական էջը այս պահին հասանելի չէ։ Փորձեք մի փոքր ուշ։');
  const html = await res.text();
  const $ = cheerio.load(html);
  $('script, style, nav, footer, header').remove();
  const text = $('body').text().replace(/\u00a0/g, ' ').replace(/[\t ]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  if (text.length < 5000) throw new Error('Չհաջողվեց կարդալ օրենսգրքի ամբողջական տեքստը ARLIS-ից։');
  cached = { at: Date.now(), text };
  return text;
}

function findRelevantSections(fullText: string, question: string) {
  const lines = fullText.split(/(?=Հոդված\s+\d+\.)/g).filter((x) => /^Հոդված\s+\d+\./.test(x.trim()));
  const qWords = normalize(question).split(' ').filter((w) => w.length > 2);
  const ranked = lines.map((section) => {
    const body = normalize(section);
    const score = qWords.reduce((sum, word) => sum + (body.includes(word) ? 1 : 0), 0);
    return { section, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 7);
  return ranked.map((x) => x.section.slice(0, 6500)).join('\n\n--- ՀԱՋՈՐԴ ՀՈԴՎԱԾ ---\n\n');
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'API Key-ը դեռ կարգավորված չէ։ Տեղադրեք այն .env.local ֆայլում և վերագործարկեք կայքը։' }, { status: 503 });
    const body = await req.json();
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question || question.length > 1200) return NextResponse.json({ error: 'Մուտքագրեք հարց՝ առավելագույնը 1200 նիշ։' }, { status: 400 });

    const law = await getLawText();
    const evidence = findRelevantSections(law, question);
    if (!evidence) return NextResponse.json({ answer: 'Չկարողացա հարցին համապատասխան դրույթ գտնել տրամադրված օրենսգրքի տեքստում։ Փորձեք հարցը ձևակերպել այլ կերպ կամ ստուգեք ARLIS-ի ամբողջական տեքստը։', sources: [ARLIS_URL] });

    const apiRes = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-6.2-astra',
        instructions: `Դու ՀՀ հարկային օրենսգրքի հարցերին պատասխանող հայերեն իրավական տեղեկատվական օգնական ես։ Պատասխանիր ՄԻԱՅՆ ներքևում տրված ARLIS օրենսգրքի հատվածների հիման վրա։ Մի հորինիր դրույքաչափեր, ժամկետներ, հոդվածներ կամ բացառություններ։ Պատասխանիր պարզ, կառուցվածքային հայերենով։ Յուրաքանչյուր իրավական պնդման համար նշիր հոդվածը և հնարավորության դեպքում մասը։ Եթե հատվածները բավարար չեն, հստակ ասա, որ տրամադրված հատվածներով հնարավոր չէ վստահելի պատասխան տալ, և առաջարկիր ստուգել պաշտոնական ARLIS էջը։ Մի ներկայացրու պատասխանը որպես անհատական հարկային կամ իրավաբանական խորհրդատվություն։ Նշիր, որ պետք է ստուգել դրույթի գործող խմբագրությունը հարցի/գործարքի համապատասխան ամսաթվի դրությամբ։`,
        input: `Օգտատիրոջ հարցը՝ ${question}\n\nARLIS-ից ստացված օրենսգրքի համապատասխան հատվածներ՝\n${evidence}`,
      }),
    });
    const result = await apiRes.json();
    if (!apiRes.ok) return NextResponse.json({ error: result.error?.message || 'AI ծառայության հարցումը չհաջողվեց։' }, { status: 502 });
    const answer = result.output_text || result.output?.flatMap((item: any) => item.content || []).map((c: any) => c.text || '').join('\n') || 'Պատասխան չստացվեց։';
    return NextResponse.json({ answer, sources: [ARLIS_URL] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Անսպասելի սխալ։' }, { status: 500 });
  }
}
