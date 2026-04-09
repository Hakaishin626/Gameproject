import { useState } from "react";

// ── RNG Name Generator ──────────────────────────────────────────────────────
const prefixes = ["Al","Bor","Cal","Drak","El","Fen","Gal","Hal","Ir","Jal","Kor","Lun","Mar","Nar","Or","Pel","Qar","Ran","Sol","Tar","Ul","Val","Wyr","Xan","Yor","Zan"];
const middles  = ["an","eth","or","ia","un","ar","el","om","ir","as","en","ul","ath","on","is"];
const suffixes = ["ia","or","um","eth","ar","on","eld","ath","un","is","oria","dor","heim","vale","mark","fell","moor","hold","wyn","mire"];
const titles   = ["The Kingdom of","The Empire of","The Republic of","The Realm of","The Dominion of","The Confederation of","The Sovereign State of","The Grand Duchy of"];

function generateName() {
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const m = Math.random() > 0.5 ? middles[Math.floor(Math.random() * middles.length)] : "";
  const s = suffixes[Math.floor(Math.random() * suffixes.length)];
  const t = titles[Math.floor(Math.random() * titles.length)];
  return `${t} ${p}${m}${s}`;
}

// ── Events ───────────────────────────────────────────────────────────────────
// auto: true  → fires immediately with no player input
// auto: false → player must pick a choice before the turn resolves

const EVENTS = [
  // --- Auto events ---
  { id:"harvest",    auto:true, msg:"A bountiful harvest blesses your fields!",         delta:{ food:30 } },
  { id:"merchants",  auto:true, msg:"Merchants arrive — trade flourishes!",              delta:{ gold:25 } },
  { id:"general",    auto:true, msg:"A general rises from the ranks.",                  delta:{ mil:10 } },
  { id:"veins",      auto:true, msg:"Gold veins discovered in the mountains!",          delta:{ gold:40 } },
  { id:"festival",   auto:true, msg:"Festival season boosts the economy.",              delta:{ gold:10, food:10, pop:5 } },
  { id:"immigrants", auto:true, msg:"Immigrants arrive seeking a new life.",            delta:{ pop:15, food:-10 } },
  { id:"deserters",  auto:true, msg:"Deserters flee the military.",                     delta:{ mil:-10 } },
  { id:"philosopher",auto:true, msg:"A philosopher inspires the people!",               delta:{ gold:5, food:5, pop:5, mil:5 } },
  { id:"goodwill",   auto:true, msg:"Neighboring nation sends a gift of goodwill.",     delta:{ gold:15, food:15 } },

  // --- Choice events ---
  {
    id: "bandits",
    auto: false,
    msg: "Bandits raid the treasury! How do you respond?",
    choices: [
      { label:"Pay them off",  desc:"They leave peacefully.",          delta:{ gold:-20 } },
      { label:"Send the army", desc:"Costly, but recover some gold.",  delta:{ mil:-10, gold:10 } },
      { label:"Ignore them",   desc:"They take everything they want.", delta:{ gold:-35 } },
    ],
  },
  {
    id: "tribute",
    auto: false,
    msg: "A neighboring nation demands tribute. What do you do?",
    choices: [
      { label:"Pay the tribute",  desc:"Avoid conflict for now.",           delta:{ gold:-25 } },
      { label:"Refuse",           desc:"They retaliate — military clash.",   delta:{ mil:-15, pop:-5 } },
      { label:"Negotiate",        desc:"Settle for a modest compromise.",    delta:{ gold:-10, mil:-5 } },
    ],
  },
  {
    id: "famine_warning",
    auto: false,
    msg: "Scouts warn of an incoming famine. How do you prepare?",
    choices: [
      { label:"Distribute reserves", desc:"Spend food now to save lives later.", delta:{ food:-20, pop:10 } },
      { label:"Import at a price",   desc:"Buy grain from abroad.",              delta:{ gold:-30, food:25 } },
      { label:"Do nothing",          desc:"Hope the crops recover on their own.", delta:{ pop:-15 } },
    ],
  },
  {
    id: "rebellion",
    auto: false,
    msg: "Rebels rise up in the eastern provinces! How do you handle it?",
    choices: [
      { label:"Crush the rebellion", desc:"Costly but decisive.",              delta:{ mil:-20, gold:-15 } },
      { label:"Negotiate",           desc:"Grant concessions to calm them.",   delta:{ gold:-15, pop:10 } },
      { label:"Ignore it",           desc:"Dissent spreads.",                  delta:{ pop:-20, mil:-5 } },
    ],
  },
  {
    id: "plague",
    auto: false,
    msg: "A plague breaks out in the capital! What is your response?",
    choices: [
      { label:"Quarantine the city",    desc:"Contain spread, some losses.",      delta:{ pop:-10, food:-10 } },
      { label:"Fund medicine",          desc:"Expensive but effective treatment.", delta:{ gold:-30, pop:5 } },
      { label:"Do nothing",             desc:"The plague runs unchecked.",         delta:{ pop:-30 } },
    ],
  },
  {
    id: "caravan",
    auto: false,
    msg: "A wealthy merchant caravan passes through. How do you treat them?",
    choices: [
      { label:"Tax them heavily", desc:"Gain a lot of gold, but word spreads.", delta:{ gold:35, pop:-5 } },
      { label:"Fair trade",       desc:"Moderate gain and goodwill.",            delta:{ gold:20, food:10 } },
      { label:"Let them pass",    desc:"No gain, but they may return.",          delta:{} },
    ],
  },
];

// ── Actions ──────────────────────────────────────────────────────────────────
const ACTIONS = [
  { id:"farm",    label:"Farm the Land",    icon:"🌾", cost:{ gold:5 },           gain:{ food:20 } },
  { id:"mine",    label:"Mine for Gold",    icon:"⛏️",  cost:{ food:5 },           gain:{ gold:20 } },
  { id:"recruit", label:"Recruit Soldiers", icon:"⚔️",  cost:{ gold:15, food:10 }, gain:{ mil:15 }  },
  { id:"expand",  label:"Expand Territory", icon:"🗺️",  cost:{ gold:20, mil:10 },  gain:{ pop:20 }  },
  { id:"feast",   label:"Host a Feast",     icon:"🍖",  cost:{ food:30, gold:10 }, gain:{ pop:25 }  },
  { id:"fortify", label:"Fortify Borders",  icon:"🏰",  cost:{ gold:25 },          gain:{ mil:20 }  },
];

const INITIAL_STATE = { gold:100, food:80, pop:50, mil:20 };

function clamp(v) { return Math.max(0, v); }

function applyDelta(res, delta) {
  return {
    gold: clamp(res.gold + (delta.gold || 0)),
    food: clamp(res.food + (delta.food || 0)),
    pop:  clamp(res.pop  + (delta.pop  || 0)),
    mil:  clamp(res.mil  + (delta.mil  || 0)),
  };
}

function checkGameOver(r) {
  if (r.pop <= 0) return "💀 Your population has perished. Your nation falls.";
  if (r.food <= 0 && r.gold <= 0) return "💀 Famine and poverty consume your realm.";
  return null;
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function NationBuilder() {
  const [nationName, setNationName] = useState(() => generateName());
  const [resources, setResources]   = useState(INITIAL_STATE);
  const [turn, setTurn]             = useState(1);
  const [log, setLog]               = useState(["Your nation rises from the dust of history."]);
  const [gameOver, setGameOver]     = useState(false);
  const [actionUsed, setActionUsed] = useState(false);
  // pendingEvent is set when a choice event fires; null when none is pending
  const [pendingEvent, setPendingEvent] = useState(null);

  function addLog(msg) {
    setLog(prev => [msg, ...prev].slice(0, 12));
  }

  function doAction(action) {
    if (actionUsed || gameOver || pendingEvent) return;
    const { cost, gain, label } = action;
    const newRes = { ...resources };

    for (const [k, v] of Object.entries(cost || {})) {
      if (newRes[k] < v) { addLog(`⚠️ Not enough ${k} to ${label}.`); return; }
    }
    for (const [k, v] of Object.entries(cost || {})) newRes[k] -= v;
    for (const [k, v] of Object.entries(gain || {})) newRes[k] = clamp(newRes[k] + v);

    addLog(`✅ ${label} — ${Object.entries(gain).map(([k,v])=>`+${v} ${k}`).join(", ")}`);
    setResources(newRes);
    setActionUsed(true);
  }

  function endTurn() {
    if (gameOver || pendingEvent) return;

    let r = { ...resources };

    // Passive upkeep
    r.food = clamp(r.food - Math.floor(r.pop * 0.1));
    r.gold = clamp(r.gold - Math.floor(r.mil * 0.05));

    // Pick a random event
    const e = EVENTS[Math.floor(Math.random() * EVENTS.length)];

    if (e.auto) {
      // Apply immediately
      r = applyDelta(r, e.delta);
      addLog(`📜 Turn ${turn + 1}: ${e.msg}`);
      setResources(r);
      setTurn(t => t + 1);
      setActionUsed(false);

      const over = checkGameOver(r);
      if (over) { addLog(over); setGameOver(true); }
    } else {
      // Store intermediate resources (post-upkeep) and show the choice panel
      setResources(r);
      setTurn(t => t + 1);
      setPendingEvent(e);
      addLog(`⚠️ Turn ${turn + 1}: ${e.msg}`);
    }
  }

  function resolveChoice(choice) {
    const r = applyDelta(resources, choice.delta || {});
    const effects = Object.entries(choice.delta || {})
      .filter(([, v]) => v !== 0)
      .map(([k, v]) => `${v > 0 ? "+" : ""}${v} ${k}`)
      .join(", ");
    addLog(`👑 ${choice.label}${effects ? ` — ${effects}` : " — no change"}`);
    setResources(r);
    setPendingEvent(null);
    setActionUsed(false);

    const over = checkGameOver(r);
    if (over) { addLog(over); setGameOver(true); }
  }

  function restart() {
    setNationName(generateName());
    setResources(INITIAL_STATE);
    setTurn(1);
    setLog(["A new nation rises. History begins anew."]);
    setGameOver(false);
    setActionUsed(false);
    setPendingEvent(null);
  }

  return (
    <div>
      <h1>{nationName} — Year {turn}</h1>

      <section>
        <h2>Resources</h2>
        <p>🪙 Gold: {resources.gold}</p>
        <p>🌾 Food: {resources.food}</p>
        <p>👥 Population: {resources.pop}</p>
        <p>⚔️ Military: {resources.mil}</p>
      </section>

      <section>
        <h2>Actions {actionUsed && "(used this turn)"}</h2>
        {ACTIONS.map(a => {
          const canAfford = Object.entries(a.cost || {}).every(([k,v]) => resources[k] >= v);
          const disabled  = actionUsed || gameOver || !canAfford || !!pendingEvent;
          return (
            <button key={a.id} onClick={() => doAction(a)} disabled={disabled}>
              {a.icon} {a.label} (Cost: {Object.entries(a.cost||{}).map(([k,v])=>`${v} ${k}`).join(", ")})
            </button>
          );
        })}
      </section>

      {pendingEvent && (
        <section>
          <h2>⚠️ Crisis — Choose Your Response</h2>
          <p><strong>{pendingEvent.msg}</strong></p>
          {pendingEvent.choices.map((choice, i) => (
            <button key={i} onClick={() => resolveChoice(choice)}>
              {choice.label} — <em>{choice.desc}</em>
            </button>
          ))}
        </section>
      )}

      <section>
        <h2>Chronicle</h2>
        {log.map((entry, i) => <p key={i}>{entry}</p>)}
      </section>

      {!gameOver && (
        <button onClick={endTurn} disabled={!!pendingEvent}>
          {pendingEvent ? "Resolve the crisis first!" : "End Turn"}
        </button>
      )}
      <button onClick={restart}>New Nation</button>
      <button onClick={() => setNationName(generateName())}>🎲 Reroll Name</button>

      {gameOver && <h2>💀 Your nation has fallen after {turn} years.</h2>}
    </div>
  );
}
