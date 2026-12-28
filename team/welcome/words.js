// Every word a guest reads in the welcome room. The people who sit down here are AI, and each one says so.
window.WORDS = {
  team: [
    { n: "Maya", id: "maya", live: true, she: "She", her: "Her", does: "Helps you find what fits", job: "She asks what you're hoping for and tells you what Kalombo.club offers. If it isn't right for you, she says so." },
    { n: "Kalombo ai", id: "coach", live: true, she: "He", her: "His", is: "Kalombo ai is an AI, not Kalombo in person.", voice: "The voice is a computer's version of Kalombo's.", does: "An AI that coaches the way Kalombo does", job: "He asks a question, shows you where you're starting from, and helps you pick one small step." },
    { n: "Ruth", id: "ruth", she: "She", her: "Her", does: "Keeps members on track", job: "She looks after members once they've joined, and helps when life gets in the way." },
    { n: "Eve", id: "eve", she: "She", her: "Her", does: "Brings Kalombo to your group", job: "She arranges Kalombo's talks for companies, clubs and groups." },
    { n: "Adam", id: "adam", she: "He", her: "His", does: "Tells members' stories", job: "He helps you tell yours, if you'd like to. Nothing is shared until you've agreed in writing." },
  ],
  // How soon she meets the team, by her own answer.
  paces: {
    love: { button: "I love it", open: ["Maya", "Kalombo ai"], also: true, title: "Who would you like to sit with?", line: "Two of them are here now, and the rest of the team is coming soon." },
    open: { button: "I'm open to it", open: ["Maya", "Kalombo ai"], also: true, title: "Two of them are ready for you", line: "Start with either one. The rest of the team is coming soon." },
    slow: { button: "I'm not so sure", open: ["Maya", "Kalombo ai"], title: "Then let's keep it small", line: "There are just two to meet. Nobody else joins unless you ask." },
  },
  kept: {
    other: "Your words are written down. The Kalombo.club team can read them for 30 days, and then they're deleted. The sound of your voice isn't kept.",
  },
  samples: {
    Maya: ["Hi, I'm Maya. I'm an AI on the Kalombo.club team. What made you open this door today?", "I used to feel strong. I'd like that back.", "That's a good reason to be here. When did you last feel that way?", "Before I retired, I think.", "Then let's find out where you're starting from. The Halftime Score is free, and you can do it at home. Would you like that, or would you rather sit with Kalombo ai first?"],
    "Kalombo ai": ["Hey, welcome in. I'm Kalombo ai. I'm not Kalombo in person, I'm the AI he built to coach the way he does, and I'm not a doctor. So, what brought you in today?", "I want to feel strong again.", "You want to feel strong again. Before I'd coach you on anything, I'd want to know where you're starting from, and that's the Halftime Score. It's free, and you do it at home. Would you like to know your starting point?", "I think so.", "Good. You'll find it on Kalombo.club. See you in the second half."],
  },
  // The written okay to be called. Change the version whenever a word of it changes, so each saved form matches what she read.
  okay: {
    version: "Draft 2, December 27, 2026",
    call: ["Calls from an AI voice.", "I agree that Kalombo.club may call me at the number above with an artificial, AI-generated voice. The calls are about Kalombo.club coaching and may invite me to buy. I don't have to agree in order to talk here, join or buy anything. I can stop the calls at any time by saying “stop” on a call or by emailing Kalombo.Club@gmail.com."],
    notes: ["AI listening and notes.", "I agree that AI services will listen to these calls and turn them into written notes for Kalombo.club. That includes the companies that run the voice and the phone line."],
  },
  // Why we ask for her email. A qualified person checks this wording, with the written okay above, before the room opens.
  recap: {
    version: "Draft 1, December 27, 2026",
    ask: "When your talk ends, we'll email you a recap: your goal, what you agreed to, and your next steps.",
    why: "Your recap is written by an AI from what you say, and that can include things about your health. We use your email for this recap, and for nothing else unless you say yes to it. You can leave the email out and still come in.",
    after: "Once this room is open, your recap would be on its way to your email. This is a draft, so no recap was sent, and your email wasn't saved.",
  },
  // For one guest at a time, with Kalombo there. Said before she talks, in plain words.
  visit: {
    sign: ["This is an AI.", "What you both say is written down."],
    kept: "You'll be talking with an AI, live, for up to five minutes. What you both say is written down, along with your first name. The Kalombo.club team can read it for 30 days, and then it's deleted. The sound of your voice isn't kept.",
    recap: "Would you like a written recap, with your goal and your next steps? An AI writes it from what you say, and that can include your health. Kalombo sends it to you himself.",
    send: "You asked for a recap. Give Kalombo the email address you'd like it sent to.",
    score: "The Halftime Score shows where you're starting from. It's free, and you do it at home.",
    doctor: "Show your doctor the five tests first if you have a heart or bone condition, a joint replacement, recent surgery, a recent fall, chest pain or dizziness, or anything a doctor is watching.",
    later: "Would you like Kalombo ai as your coach one day? There's no rush.",
    first: "Before you try anything here, please talk to your doctor today, or call the number you were given. Tell someone close to you, too. If it's happening now, call 911.",
    busy: "This room takes one talk at a time, and only a few each day. Wait a minute, then try again. If it still won't open, tell Kalombo.",
    care: /nine one one|nine eight eight|\b911\b|\b988\b|call your doctor|doctor today|hotline|helpline/i,
    // Her own words count too, because she can leave before the answer reaches her.
    said: /\bfaint|passed out|blacked out|black out|chest (pain|hurt|pressure|tight)|(can.?t|cannot|trouble|hard to) breath|dizz|\bi (just |recently )?fell\b(?! in love| asleep| behind| off)|had a fall|kill myself|suicid|end my life|want to die|(can.?t|cannot) go on|hurt myself|(hits|hitting|hurts|hurting) me\b/i,
  },
  // Before she meets the team, Kalombo says hello himself.
  film: { sign: "Kalombo himself, on video", title: "A hello from Kalombo", alt: "Kalombo says hello, about 30 seconds, with sound", wait: "Getting it ready...", play: "Play, with sound", skip: "Skip and meet the team" },
  mail: "Kalombo.Club@gmail.com",
};
