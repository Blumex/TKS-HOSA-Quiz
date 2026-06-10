import React, { useState, useEffect, useRef } from "react";

// ============================================================
// TKS x HOSA: "What Type of Innovator Are You?" - v1
// Single-page flow: Landing -> Quiz (9 Qs) -> Capture -> Result
// Scoring: +1 per answer to mapped archetype.
// Tie-break: archetype of the final answer (per quiz spec).
// Submission: fire-and-forget POST to /api/submit (wired in
// step 2 as a Vercel serverless function -> Airtable).
// ============================================================

const GREEN = "#00E64D";

const ARCHETYPES = {
  Visionary: {
    glyph: "✦",
    tagline: "You see it before anyone else does.",
    body: [
      "You see the world ten years ahead of everyone else, and you're not afraid to say it out loud. While others are stuck on what's possible today, you're already drafting the next chapter. Where most people see limits, you see launchpads. You ask \"what if?\" the way other people ask \"what's for lunch?\" - instinctively, all day, every day.",
      "Visionaries at TKS lean into Moonshot Thinking. They imagine futures where we cure diseases that don't have cures, where teenagers redesign systems adults haven't been able to fix, where the next century looks nothing like the last. If this is you, the future you picture isn't a daydream. It's a roadmap, and you're the one drawing it.",
    ],
    famous:
      "Elon Musk, Marie Curie, the kid in your class who keeps talking about a Mars colony.",
  },
  Explorer: {
    glyph: "◎",
    tagline: "Curiosity is your default setting.",
    body: [
      "You ask \"but why?\" and \"how does that actually work?\" until you find the answer, and then you find three more questions. You'd rather know a little about everything than a lot about one thing - until something really hooks you, and then you go deep. Knowledge isn't a school subject for you. It's a treasure hunt, and you can't help yourself.",
      "Explorers at TKS thrive across the 40+ frontier industries students dig into, from connectomics and gene editing to quantum computing and brain-computer interfaces. They pull a lesson from biology to crack a problem in AI, or use something they learned about ancient cities to rethink modern climate solutions. Your superpower is connecting dots nobody else even noticed were there.",
    ],
    famous:
      "Leonardo da Vinci, Jane Goodall, the friend whose search history is a delight.",
  },
  Catalyst: {
    glyph: "⚡",
    tagline: "You make things happen with people.",
    body: [
      "You're the spark that makes things happen with people, not just for them. You see potential in others before they see it in themselves, and you rally the right humans around the right problem at the right time. You don't have to be the loudest one in the room. You just have to be the one who says, \"let's actually go.\" And somehow, people do.",
      "Catalysts at TKS come alive in the team challenges where students partner with organizations like the UN, Shell, and Microsoft to solve real problems. They turn a group of strangers into a unit, and ideas into action. You already know the secret most people miss: the future doesn't get built alone.",
    ],
    famous:
      "Malala Yousafzai, MLK, the friend whose group chat always turns into something real.",
  },
  Builder: {
    glyph: "▲",
    tagline: "While they're talking, you've started.",
    body: [
      "While other people are still talking about it, you've already started. You don't wait for permission, perfect conditions, or the final spec. You believe Done > Perfect, and you'd rather ship a messy v1 than write a polished plan that never leaves the doc. Theory is fine. Building is better. You learn by making, breaking, and remaking.",
      "Builders at TKS are the ones who turn \"what if?\" into prototypes, products, and (eventually) real companies. They follow in the footsteps of alumni who, as teens, built things like Synex Medical (non-invasive glucose detection) and Axiome (next-generation molecular diagnostics). The best thing you can do tomorrow morning is just start.",
    ],
    famous:
      "Ada Lovelace, the Wright brothers, the kid who 3D-printed a prosthetic in their garage.",
  },
};

const ARCHETYPE_NAMES = Object.keys(ARCHETYPES);

const QUESTIONS = [
  {
    prompt: "It's a free Saturday morning. Your weekend brain is up to...",
    options: [
      { text: "Sketching out a wild idea for something that doesn't exist yet", type: "Visionary" },
      { text: "Falling down a Wikipedia hole about, like, why octopuses have nine brains", type: "Explorer" },
      { text: "Texting six friends to plan something together", type: "Catalyst" },
      { text: "Finally finishing the thing you've been tinkering with on your desk", type: "Builder" },
    ],
  },
  {
    prompt: 'A teacher says: "Pick any topic and present on it next week." Your first thought is...',
    options: [
      { text: '"What\'s something nobody is talking about yet?"', type: "Visionary" },
      { text: '"Time to research three topics and pick the most interesting one."', type: "Explorer" },
      { text: '"Can I make this a group project? I\'ll lead it."', type: "Catalyst" },
      { text: '"I\'m building a working demo, not making slides."', type: "Builder" },
      { text: '"Pass. Can I do a TED Talk style performance instead?"', type: "Visionary" },
    ],
  },
  {
    prompt: "Your favorite kind of conversation sounds like...",
    options: [
      { text: '"Here\'s a wild prediction about the next 50 years."', type: "Visionary" },
      { text: '"Wait, but WHY does that actually work?"', type: "Explorer" },
      { text: '"Okay everyone, let\'s actually do this thing."', type: "Catalyst" },
      { text: '"Let me show you what I\'ve been working on."', type: "Builder" },
    ],
  },
  {
    prompt: "It's 11pm and you're stuck on a tough problem. What do you do?",
    options: [
      { text: "Stare at the ceiling and imagine 12 totally different ways to solve it", type: "Visionary" },
      { text: "Read four articles and a Reddit thread until you really get it", type: "Explorer" },
      { text: "Text someone smarter than you and ask if they want to brainstorm", type: "Catalyst" },
      { text: "Try the messiest possible version just to see if it works", type: "Builder" },
    ],
  },
  {
    prompt: "Your friend dreams up a billion-dollar idea. Your first reaction is...",
    options: [
      { text: '"Yes - and here\'s how we 10x it."', type: "Visionary" },
      { text: '"Cool. How does the underlying tech actually work?"', type: "Explorer" },
      { text: '"We need to introduce you to my friend\'s cousin who\'s an investor."', type: "Catalyst" },
      { text: '"Let\'s prototype this on the weekend."', type: "Builder" },
    ],
  },
  {
    prompt: "Pick the kind of problem that makes your brain light up:",
    options: [
      { text: "Helping humans live longer, healthier lives", type: "Visionary" },
      { text: "Mapping the brain so we finally understand how thinking actually works", type: "Explorer" },
      { text: "Getting clean water and healthcare to the billion people who don't have it", type: "Catalyst" },
      { text: "Building affordable medical devices for hospitals that can't afford fancy ones", type: "Builder" },
      { text: "Honestly? Depends on the day. I'd want to learn more first.", type: "Explorer" },
    ],
  },
  {
    prompt: "Your dream first internship looks like...",
    options: [
      { text: "A moonshot lab figuring out how to terraform Mars", type: "Visionary" },
      { text: "A top research lab cracking a problem no one has solved yet", type: "Explorer" },
      { text: "Founding a startup and pulling together the first team", type: "Catalyst" },
      { text: "Engineer #2 at an early-stage company actually shipping the product", type: "Builder" },
    ],
  },
  {
    prompt: "How do you feel about being wrong?",
    options: [
      { text: "Fine, honestly. Even the wildest ideas teach you something.", type: "Visionary" },
      { text: "I want to know exactly WHY I was wrong so I can update my thinking.", type: "Explorer" },
      { text: "I'd rather have the team push back early than be wrong in public.", type: "Catalyst" },
      { text: "Better to be wrong fast and fix it than right slowly.", type: "Builder" },
    ],
  },
  {
    prompt: "Someone hands you $100K and 6 months. You...",
    options: [
      { text: "Try to start something that doesn't exist yet", type: "Visionary" },
      { text: "Take a deep dive into a field no one around you cares about and become a low-key expert", type: "Explorer" },
      { text: "Bring together the smartest people you know and tackle a real problem with them", type: "Catalyst" },
      { text: "Build the thing. Then build the next thing. Then maybe sleep.", type: "Builder" },
      { text: "Travel the world meeting interesting people, then decide.", type: "Catalyst" },
    ],
  },
];

// Scoring per the quiz spec: most points wins; ties default to
// the archetype of the final answer.
function computeResult(answers) {
  const scores = { Visionary: 0, Explorer: 0, Catalyst: 0, Builder: 0 };
  answers.forEach((a) => {
    scores[a.type] += 1;
  });
  const max = Math.max(...Object.values(scores));
  const tied = ARCHETYPE_NAMES.filter((t) => scores[t] === max);
  if (tied.length === 1) return { type: tied[0], scores };
  const lastType = answers[answers.length - 1].type;
  return { type: tied.includes(lastType) ? lastType : tied[0], scores };
}

// Fire-and-forget submission. The kid always gets their result
// even if this fails; step 2 wires /api/submit -> Airtable.
function submitResponse(payload) {
  try {
    fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch (e) {
    // Never block the result screen on logging.
  }
}

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap');

  .tks-root {
    min-height: 100vh;
    background: #0A0A0A;
    color: #FFFFFF;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    position: relative;
    overflow-x: hidden;
  }
  .tks-grid-bg {
    position: fixed;
    inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
  }
  .tks-glow {
    position: fixed;
    width: 70vw;
    height: 70vw;
    max-width: 640px;
    max-height: 640px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0,230,77,0.10) 0%, transparent 65%);
    top: -20vw;
    right: -20vw;
    pointer-events: none;
  }
  .tks-stage {
    position: relative;
    max-width: 680px;
    margin: 0 auto;
    padding: 32px 24px 64px;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  .tks-topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #888;
    margin-bottom: 8px;
  }
  .tks-topbar strong { color: #FFF; font-weight: 700; }

  .tks-eyebrow {
    color: ${GREEN};
    font-size: 13px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    font-weight: 500;
    margin: 56px 0 20px;
  }
  .tks-hero {
    font-size: clamp(40px, 9vw, 72px);
    font-weight: 700;
    line-height: 1.04;
    letter-spacing: -0.02em;
    margin: 0 0 28px;
  }
  .tks-mark {
    position: relative;
    display: inline-block;
    padding: 0 8px;
    color: #0A0A0A;
  }
  .tks-mark::before {
    content: '';
    position: absolute;
    inset: 6% -2px 4% -2px;
    background: ${GREEN};
    transform: skew(-4deg) rotate(-1deg);
    z-index: -1;
  }
  .tks-rotator {
    display: inline-block;
    min-width: 5.2em;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .tks-rotator.out { opacity: 0; transform: translateY(8px); }
  .tks-sub {
    color: #AAA;
    font-size: 17px;
    line-height: 1.6;
    max-width: 46ch;
    margin: 0 0 40px;
  }
  .tks-meta {
    color: #666;
    font-size: 13px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-top: 20px;
  }

  .tks-btn {
    font-family: inherit;
    background: ${GREEN};
    color: #0A0A0A;
    border: none;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 18px 36px;
    cursor: pointer;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
    align-self: flex-start;
  }
  .tks-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0,230,77,0.35); }
  .tks-btn:focus-visible { outline: 3px solid #FFF; outline-offset: 3px; }
  .tks-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; box-shadow: none; }

  .tks-progress-track {
    height: 3px;
    background: rgba(255,255,255,0.12);
    margin: 28px 0 36px;
  }
  .tks-progress-fill {
    height: 100%;
    background: ${GREEN};
    transition: width 0.35s ease;
  }
  .tks-qnum {
    color: ${GREEN};
    font-size: 13px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 14px;
  }
  .tks-question {
    font-size: clamp(24px, 5.5vw, 34px);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.01em;
    margin: 0 0 32px;
  }
  .tks-options { display: flex; flex-direction: column; gap: 12px; }
  .tks-option {
    font-family: inherit;
    text-align: left;
    background: rgba(255,255,255,0.035);
    border: 1px solid rgba(255,255,255,0.14);
    color: #EAEAEA;
    font-size: 16px;
    line-height: 1.45;
    padding: 18px 20px;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
    animation: tks-rise 0.4s ease both;
  }
  .tks-option:nth-child(2) { animation-delay: 0.05s; }
  .tks-option:nth-child(3) { animation-delay: 0.10s; }
  .tks-option:nth-child(4) { animation-delay: 0.15s; }
  .tks-option:nth-child(5) { animation-delay: 0.20s; }
  .tks-option:hover { border-color: ${GREEN}; background: rgba(0,230,77,0.06); }
  .tks-option:focus-visible { outline: 2px solid ${GREEN}; outline-offset: 2px; }
  .tks-option.picked {
    border-color: ${GREEN};
    background: rgba(0,230,77,0.16);
    color: #FFF;
    transform: scale(0.99);
  }
  @keyframes tks-rise {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .tks-field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 22px; }
  .tks-field label {
    font-size: 12px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #888;
  }
  .tks-field input {
    font-family: inherit;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.18);
    color: #FFF;
    font-size: 17px;
    padding: 16px 18px;
  }
  .tks-field input:focus { outline: none; border-color: ${GREEN}; }

  .tks-glyph {
    font-size: 76px;
    color: ${GREEN};
    line-height: 1;
    margin: 48px 0 18px;
    animation: tks-pop 0.5s ease both;
  }
  @keyframes tks-pop {
    from { opacity: 0; transform: scale(0.6); }
    to { opacity: 1; transform: scale(1); }
  }
  .tks-result-kicker {
    color: #888;
    font-size: 13px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .tks-result-title {
    font-size: clamp(40px, 10vw, 64px);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin: 0 0 10px;
  }
  .tks-result-tagline { color: ${GREEN}; font-size: 18px; font-weight: 500; margin: 0 0 28px; }
  .tks-result-body { color: #BBB; font-size: 16px; line-height: 1.7; margin: 0 0 18px; }
  .tks-famous {
    border-left: 3px solid ${GREEN};
    padding: 4px 0 4px 16px;
    color: #DDD;
    font-size: 15px;
    line-height: 1.6;
    margin: 26px 0 34px;
  }
  .tks-pin {
    border: 1px dashed ${GREEN};
    background: rgba(0,230,77,0.07);
    padding: 22px;
    margin-bottom: 34px;
  }
  .tks-pin h3 {
    margin: 0 0 6px;
    font-size: 14px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: ${GREEN};
  }
  .tks-pin p { margin: 0; color: #CCC; font-size: 15px; line-height: 1.55; }
  .tks-closing {
    border-top: 1px solid rgba(255,255,255,0.14);
    padding-top: 28px;
    color: #999;
    font-size: 15px;
    line-height: 1.7;
  }
  .tks-closing a { color: ${GREEN}; text-decoration: none; font-weight: 700; }
  .tks-quote { color: #777; font-style: italic; font-size: 14px; margin-top: 18px; }
  .tks-retake {
    background: none;
    border: 1px solid rgba(255,255,255,0.25);
    color: #AAA;
    font-family: inherit;
    font-size: 14px;
    padding: 12px 22px;
    margin-top: 34px;
    cursor: pointer;
    align-self: flex-start;
  }
  .tks-retake:hover { border-color: #FFF; color: #FFF; }

  @media (prefers-reduced-motion: reduce) {
    .tks-option, .tks-glyph { animation: none; }
    .tks-rotator, .tks-progress-fill, .tks-btn { transition: none; }
  }
`;

function TopBar() {
  return (
    <div className="tks-topbar">
      <span><strong>TKS</strong></span>
      <span>HOSA 2026</span>
    </div>
  );
}

function Landing({ onStart }) {
  const [wordIndex, setWordIndex] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setWordIndex((i) => (i + 1) % ARCHETYPE_NAMES.length);
        setFading(false);
      }, 250);
    }, 1900);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="tks-stage">
      <TopBar />
      <p className="tks-eyebrow">A 3-minute quiz. One result. Maybe a pin.</p>
      <h1 className="tks-hero">
        What type of{" "}
        <span className={`tks-rotator ${fading ? "out" : ""}`}>
          <span className="tks-mark">{ARCHETYPE_NAMES[wordIndex]}</span>
        </span>{" "}
        are you?
      </h1>
      <p className="tks-sub">
        The world's biggest breakthroughs didn't come from people who fit the
        mold. They came from the curious, the bold, the makers, and the rallying
        cries that turned ideas into reality. Answer 9 quick questions and find
        out where your superpower lives.
      </p>
      <button className="tks-btn" onClick={onStart}>
        Find your type →
      </button>
      <p className="tks-meta">9 questions · 3-5 minutes · made by TKS</p>
    </div>
  );
}

function Quiz({ onComplete }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const lockRef = useRef(false);

  const question = QUESTIONS[index];

  function choose(optionIndex) {
    if (lockRef.current) return;
    lockRef.current = true;
    setPicked(optionIndex);
    const nextAnswers = [
      ...answers,
      { q: index + 1, choice: optionIndex, type: question.options[optionIndex].type },
    ];
    setTimeout(() => {
      lockRef.current = false;
      setPicked(null);
      if (index + 1 < QUESTIONS.length) {
        setAnswers(nextAnswers);
        setIndex(index + 1);
      } else {
        onComplete(nextAnswers);
      }
    }, 380);
  }

  return (
    <div className="tks-stage">
      <TopBar />
      <div className="tks-progress-track">
        <div
          className="tks-progress-fill"
          style={{ width: `${((index + 1) / QUESTIONS.length) * 100}%` }}
        />
      </div>
      <p className="tks-qnum">
        Question {index + 1} / {QUESTIONS.length}
      </p>
      <h2 className="tks-question">{question.prompt}</h2>
      <div className="tks-options" key={index}>
        {question.options.map((opt, i) => (
          <button
            key={i}
            className={`tks-option ${picked === i ? "picked" : ""}`}
            onClick={() => choose(i)}
          >
            {opt.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Capture({ onSubmit }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const valid = name.trim().length > 1 && /.+@.+\..+/.test(email);

  return (
    <div className="tks-stage">
      <TopBar />
      <p className="tks-eyebrow">One last thing</p>
      <h2 className="tks-question">
        Your result is ready. Who should we say it belongs to?
      </h2>
      <div className="tks-field">
        <label htmlFor="tks-name">First and last name</label>
        <input
          id="tks-name"
          type="text"
          value={name}
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
          placeholder="Alex Chen"
        />
      </div>
      <div className="tks-field">
        <label htmlFor="tks-email">Email</label>
        <input
          id="tks-email"
          type="email"
          value={email}
          autoComplete="email"
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
        />
      </div>
      <button
        className="tks-btn"
        disabled={!valid}
        onClick={() => onSubmit({ name: name.trim(), email: email.trim() })}
      >
        Reveal my type →
      </button>
    </div>
  );
}

function Result({ result, onRetake }) {
  const data = ARCHETYPES[result.type];
  return (
    <div className="tks-stage">
      <TopBar />
      <div className="tks-glyph">{data.glyph}</div>
      <p className="tks-result-kicker">Your innovator type</p>
      <h1 className="tks-result-title">
        <span className="tks-mark">{result.type}</span>
      </h1>
      <p className="tks-result-tagline">{data.tagline}</p>
      {data.body.map((paragraph, i) => (
        <p className="tks-result-body" key={i}>
          {paragraph}
        </p>
      ))}
      <p className="tks-famous">
        <strong>Famous {result.type}s:</strong> {data.famous}
      </p>
      <div className="tks-pin">
        <h3>Claim your pin</h3>
        <p>
          Show this screen at the TKS booth to claim the {result.type} pin.
          Limited supply. Builders, no, you cannot 3D-print your own.
        </p>
      </div>
      <div className="tks-closing">
        <p>
          Whatever type of innovator you are, the world needs more of you. TKS
          is a 10-month program for ages 13-17 that trains the next generation
          of entrepreneurs, scientists, and innovators - wherever your starting
          point is. Curious to see what's next? Visit{" "}
          <a href="https://tks.world" target="_blank" rel="noreferrer">
            tks.world
          </a>
          .
        </p>
        <p className="tks-quote">
          "The limit of human progress is the ambition of the most ambitious."
          - Navid Nathoo, TKS Co-Founder
        </p>
      </div>
      <button className="tks-retake" onClick={onRetake}>
        Retake the quiz
      </button>
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState("landing");
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  function handleQuizComplete(finalAnswers) {
    setAnswers(finalAnswers);
    setStage("capture");
  }

  function handleCaptureSubmit(person) {
    const computed = computeResult(answers);
    setResult(computed);
    submitResponse({
      name: person.name,
      email: person.email,
      answers: answers.map((a) => ({ question: a.q, choice: a.choice, type: a.type })),
      result: computed.type,
      scores: computed.scores,
      submittedAt: new Date().toISOString(),
    });
    setStage("result");
  }

  function handleRetake() {
    setAnswers([]);
    setResult(null);
    setStage("landing");
  }

  return (
    <div className="tks-root">
      <style>{STYLES}</style>
      <div className="tks-grid-bg" />
      <div className="tks-glow" />
      {stage === "landing" && <Landing onStart={() => setStage("quiz")} />}
      {stage === "quiz" && <Quiz onComplete={handleQuizComplete} />}
      {stage === "capture" && <Capture onSubmit={handleCaptureSubmit} />}
      {stage === "result" && result && <Result result={result} onRetake={handleRetake} />}
    </div>
  );
}
