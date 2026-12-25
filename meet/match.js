// Works out what to show from the words being said. Holds no names: those come in with the private link.
(function (root) {
  const norm = s => " " + String(s == null ? "" : s).toLowerCase().replace(/\[[^\]]*\]/g, " ").replace(/&/g, " and ").replace(/[’']s\b/g, "s").replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim() + " ";
  // Items named in the text, in the order they were first said. idx is a list of [phrase, [ids]].
  function find(idx, text) {
    const t = norm(text), at = new Map();
    for (const [k, ids] of idx) { const i = t.indexOf(" " + k + " "); if (i >= 0) for (const id of ids) if (!at.has(id) || at.get(id) > i) at.set(id, i); }
    return [...at].sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  const TOPICS = [
    ["pipeline", /\b(pipeline|every deal|deals? (stand|stuck|moving)|whats (moving|stuck)|gone quiet|sixty ?\w* (deals|leads))\b/],
    ["leads", /\b((top|best|hottest|strongest|new|three|highest) (\w+ )?leads?|leads? (first|list)|lead (list|scores?)|rank (my|the|your) leads|whats new|(my|your|show|see|the) leads)\b/],
    ["score", /\b(the score|scoreboard|where do we stand|where we stand)\b/],
    ["todos", /\b(to ?dos?|to ?do list|my list|your list|the list|commitments?|needs you|need from me|due (soon|next|this week)|whats (late|due|next)|deadlines?|on (track|time))\b/]
  ];
  const WORDS = /\b(script|exact words|what (do|should|would) i say|give me (the|a) (words|line|lines|pitch|opening|questions)|pitch (it|me)|the questions|key points|talking points|write (me|down)|rehearse|story|introduction|introduce)\b/;
  // extra: phrases that mean a topic, skip: phrases to ignore. Both come in with the private link.
  function topic(text, extra, skip) {
    let t = norm(text), best = null, at = -1;
    for (const s of skip || []) t = t.split(" " + s + " ").join(" ");
    const hit = (k, i) => { if (i > at) { at = i; best = k; } };
    for (const [k, re] of TOPICS) for (const m of t.matchAll(new RegExp(re.source, "g"))) hit(k, m.index);
    for (const [k, p] of extra || []) hit(k, t.lastIndexOf(" " + p + " "));
    return best;
  }
  const wantsWords = text => WORDS.test(norm(text));
  root.RoomMatch = { find, topic, wantsWords };
})(typeof window === "undefined" ? globalThis : window);
