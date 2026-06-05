const QUOTES = [
  { text: '学而不思则罔，思而不学则殆。', author: '孔子' },
  { text: '知识就是力量。', author: '培根' },
  { text: '活到老，学到老。', author: '谚语' },
  { text: '读书破万卷，下笔如有神。', author: '杜甫' },
  { text: '业精于勤，荒于嬉；行成于思，毁于随。', author: '韩愈' },
  { text: '不积跬步，无以至千里；不积小流，无以成江海。', author: '荀子' },
  { text: '天行健，君子以自强不息。', author: '周易' },
  { text: '宝剑锋从磨砺出，梅花香自苦寒来。', author: '警世贤文' },
  { text: '千里之行，始于足下。', author: '老子' },
  { text: '温故而知新，可以为师矣。', author: '孔子' },
  { text: '知之为知之，不知为不知，是知也。', author: '孔子' },
  { text: '敏而好学，不耻下问。', author: '孔子' },
  { text: '学而不厌，诲人不倦。', author: '孔子' },
  { text: '三人行，必有我师焉。', author: '孔子' },
  { text: '博学之，审问之，慎思之，明辨之，笃行之。', author: '中庸' },
  { text: '少壮不努力，老大徒伤悲。', author: '乐府诗集' },
  { text: '书山有路勤为径，学海无涯苦作舟。', author: '韩愈' },
  { text: '学而时习之，不亦说乎。', author: '孔子' },
  { text: '路漫漫其修远兮，吾将上下而求索。', author: '屈原' },
  { text: '志当存高远。', author: '诸葛亮' },
];

function getTodayQuote() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now - start;
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return QUOTES[dayOfYear % QUOTES.length];
}

export default function DailyQuote() {
  const quote = getTodayQuote();

  return (
    <section className="card quote-card">
      <p className="eyebrow">Daily Quote</p>
      <h2>每日一言</h2>
      <blockquote className="quote-text">"{quote.text}"</blockquote>
      <span className="quote-author">—— {quote.author}</span>
    </section>
  );
}
