// Every word a guest reads in the welcome room. The people who sit down here are AI, and each one says so.
window.WORDS = {
  team: [
    { n: "Maya", she: "She", her: "Her", does: "Helps you find what fits", job: "She asks what you're hoping for and tells you what Kalombo.club offers. If it isn't right for you, she says so." },
    { n: "Coach", she: "He", her: "His", does: "Coaches you, one step at a time", job: "He's Kalombo's AI coach, built on how Kalombo coaches. You're not talking to Kalombo himself." },
    { n: "Ruth", she: "She", her: "Her", does: "Keeps members on track", job: "She looks after members once they've joined, and helps when life gets in the way." },
    { n: "Eve", she: "She", her: "Her", does: "Brings Kalombo to your group", job: "She arranges Kalombo's talks for companies, clubs and groups." },
    { n: "Adam", she: "He", her: "His", does: "Tells members' stories", job: "He helps you tell yours, if you'd like to. Nothing is shared until you've agreed in writing." },
  ],
  // How soon she meets the team, by her own answer.
  paces: {
    love: { button: "I love it", open: ["Maya", "Coach", "Ruth", "Eve", "Adam"], title: "Who would you like to sit with?", line: "The whole team is here. Pick anyone you like." },
    open: { button: "I'm open to it", open: ["Maya", "Coach"], also: true, title: "Two of them are ready for you", line: "Start with either one. When you need somebody else, they'll introduce you." },
    slow: { button: "I'm not so sure", open: ["Maya", "Coach"], title: "Then let's keep it small", line: "There are just two to meet. Nobody else joins unless you ask." },
  },
  kept: {
    Coach: "The talk is recorded and written down. The Kalombo.club team can hear and read it for 30 days, and then it's deleted.",
    other: "Your words are written down. The Kalombo.club team can read them for 30 days, and then they're deleted. The sound of your voice isn't kept.",
  },
  samples: {
    Maya: ["Hi, I'm Maya. I'm an AI on the Kalombo.club team. What made you open this door today?", "I used to feel strong. I'd like that back.", "That's a good reason to be here. When did you last feel that way?", "Before I retired, I think.", "Then let's find out where you're starting from. The Halftime Score is free, and you can do it at home. Would you like that, or would you rather sit with Coach first?"],
    Coach: ["Hey, welcome in. I'm Coach, Kalombo's AI. I'm not Kalombo in person, and I'm not a doctor. Did you want to get started today, or see what this is like?", "Just see what it's like.", "Good, then there's no workout today. What would a coach have to do to be worth your time?", "Not make me feel behind.", "Fair enough. We'd take one step at a time, at your pace. If you come back, that's how we'd start."],
    Ruth: ["Hi, I'm Ruth. I'm an AI, and I look after members once they've joined. What usually knocks you off track?", "Travel. One trip and I stop.", "Then we'd plan for the trip before it comes. Some members like a partner to check in with. Would you?", "Maybe.", "Maybe is fine. Nobody gets paired until both of them say yes."],
    Eve: ["Hello, I'm Eve. I'm an AI, and I arrange Kalombo's talks. Is this for a company, a club or a group of friends?", "My book club.", "Lovely. How many of you are there, and when do you meet?", "About twenty, on the first Thursday.", "Thank you. I'll put that in front of Kalombo, because the yes is always his."],
    Adam: ["Hi, I'm Adam. I'm an AI, and I help members tell their stories. Is there one you'd like to tell?", "Not yet.", "That's all right. When there is, nothing goes anywhere until you've agreed in writing.", "Good to know.", "Most people start with Maya or Coach. Shall I show you over to one of them?"],
  },
  // The written okay to be called. Change the version whenever a word of it changes, so each saved form matches what she read.
  okay: {
    version: "Draft 2, December 27, 2026",
    call: ["Calls from an AI voice.", "I agree that Kalombo.club may call me at the number above with an artificial, AI-generated voice. The calls are about Kalombo.club coaching and may invite me to buy. I don't have to agree in order to talk here, join or buy anything. I can stop the calls at any time by saying “stop” on a call or by emailing Kalombo.Club@gmail.com."],
    notes: ["AI listening and notes.", "I agree that AI services will listen to these calls and turn them into written notes for Kalombo.club. That includes the companies that run the voice and the phone line."],
  },
  mail: "Kalombo.Club@gmail.com",
};
