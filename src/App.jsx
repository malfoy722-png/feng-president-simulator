import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpenText,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  FileText,
  Gavel,
  History,
  RotateCcw,
  Scale,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from "lucide-react";
import projects from "./projects.json";

const INITIAL_STATS = {
  badLoans: 0,
  riskScore: 50,
  performanceScore: 50,
  reputation: 50,
};

const DECISIONS = {
  approve: {
    label: "同意",
    short: "批了",
    stamp: "通过",
    icon: CheckCircle2,
    tone: "approve",
    description: "放款落地，业绩增加，但风险敞口完整承担。",
  },
  reject: {
    label: "否决",
    short: "否了",
    stamp: "否决",
    icon: XCircle,
    tone: "reject",
    description: "不放款，风险下降，但业务规模和关系承压。",
  },
  conditional: {
    label: "附条件通过",
    short: "附条件",
    stamp: "附条件",
    icon: ShieldAlert,
    tone: "conditional",
    description: "降额度、加担保、提利率，少赚一点换稳一点。",
  },
};

const CHARACTERS = {
  president: {
    name: "冯行长",
    role: "审议席",
    mood: "calm",
    accent: "#d8a03f",
    position: "center",
  },
  reviewer: {
    name: "审查员",
    role: "项目汇报",
    mood: "focused",
    accent: "#4d8ca0",
    position: "left",
  },
  risk: {
    name: "风控派",
    role: "风险委员",
    mood: "stern",
    accent: "#c95447",
    position: "right",
  },
  business: {
    name: "业务派",
    role: "业务委员",
    mood: "bright",
    accent: "#2d9b6f",
    position: "right",
  },
  veteran: {
    name: "老油条",
    role: "资深委员",
    mood: "wry",
    accent: "#9b7a42",
    position: "right",
  },
  analyst: {
    name: "技术派",
    role: "模型委员",
    mood: "cool",
    accent: "#6379c9",
    position: "right",
  },
  follower: {
    name: "拍马屁型",
    role: "气氛委员",
    mood: "smile",
    accent: "#b46cac",
    position: "right",
  },
  clerk: {
    name: "会议秘书",
    role: "庭后消息",
    mood: "neutral",
    accent: "#5d7480",
    position: "left",
  },
};

const COMMITTEE_SPEAKER = {
  风控派: "risk",
  业务派: "business",
  老油条: "veteran",
  技术派: "analyst",
  拍马屁型: "follower",
};

const financialLabel = {
  revenueTrend: "收入趋势",
  debtRatio: "资产负债率",
  cashflow: "现金流",
  collateral: "抵质押 / 担保",
};

const financialDialoguePrefix = {
  revenueTrend: "收入这块先说结论：",
  debtRatio: "负债水平需要重点看一下，",
  cashflow: "现金流这里我多说一句，",
  collateral: "担保措施目前是这样：",
};

const SAVE_KEY = "feng-president-save";
const TUTORIAL_KEY = "feng-president-tutorial-dismissed";

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const safeDelta = (value) => (Number.isFinite(value) ? value : 0);
const safeStat = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* 无痕模式等环境静默失败 */ }
}

function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch { /* ignore */ }
}

function applyOutcome(stats, outcome) {
  return {
    badLoans: Math.max(0, safeStat(stats.badLoans) + safeDelta(outcome.badLoans)),
    riskScore: clamp(safeStat(stats.riskScore, INITIAL_STATS.riskScore) + safeDelta(outcome.riskScore)),
    performanceScore: clamp(
      safeStat(stats.performanceScore, INITIAL_STATS.performanceScore) +
        safeDelta(outcome.performanceScore),
    ),
    reputation: clamp(safeStat(stats.reputation, INITIAL_STATS.reputation) + safeDelta(outcome.reputation)),
  };
}

function getConclusion(stats, completedCount) {
  if (stats.badLoans >= 10) {
    return {
      title: "被莱商银行降职辞退！",
      tone: "danger",
      detail: "不良贷款数突破红线，会议纪要突然写得非常完整。冯行长从审批按钮旁边，被安排到了离按钮很远的地方。",
    };
  }

  if (completedCount < projects.length) return null;

  if (stats.badLoans === 0 && stats.riskScore <= 35) {
    return {
      title: "风控大师",
      tone: "success",
      detail: "几乎零不良，业务没冒进，风控部看你的眼神里出现了罕见的尊重。",
    };
  }

  if (stats.performanceScore >= 70 && stats.badLoans <= 4) {
    return {
      title: "进攻型行长",
      tone: "success",
      detail: "规模做起来了，风险也还摁得住。业务条线想给你做一页很大的 PPT。",
    };
  }

  if (stats.badLoans <= 3 && stats.performanceScore >= 45) {
    return {
      title: "稳健型行长",
      tone: "success",
      detail: "该做的做，该躲的躲。没有惊天动地，但年终述职能睡着前写完。",
    };
  }

  return {
    title: "谨慎但略显手抖",
    tone: "warning",
    detail: "风险没炸穿，但业务表现也有点冷。你保住了底线，也错过了一些掌声。",
  };
}

function formatAmount(amount) {
  return `${amount.toLocaleString("zh-CN")} 万元`;
}

function makeReviewerIntro(project) {
  return `这笔是${project.industry}客户，申请 ${formatAmount(project.amount)}。资金用途主要是${project.purpose}，材料上看业务背景是有的，但我建议后面重点听风险点。`;
}

function makeFinancialLine(key, value) {
  return `${financialDialoguePrefix[key] ?? ""}${value}`;
}

function makeRiskLine(project) {
  return `风险点我先摆在台面上：${project.riskHints.join("，")}。这些不是脚注，后面委员意见里也会反复绕到这里。`;
}

function buildSceneSteps(project, currentIndex, feedback) {
  const feedbackSteps = feedback.map((item) => ({
    type: "feedback",
    speaker: "clerk",
    title: item.label,
    text: `庭后消息：${item.projectName}，${item.message}`,
    emphasis: item.badLoans > 0 ? "risk" : "good",
  }));

  const hasFeedback = feedbackSteps.length > 0;

  const openingStep = {
    type: "opening",
    speaker: "president",
    title: `第 ${currentIndex + 1} 笔`,
    text: hasFeedback
      ? `开会。今天审议：${project.name}。秘书，先报一下前两笔的回访。`
      : `开会。今天审议：${project.name}。审查员，先把案情讲清楚，别把风险藏在脚注里。`,
    emphasis: "neutral",
  };

  const transitionStep = hasFeedback
    ? {
        type: "transition",
        speaker: "president",
        title: "回到正题",
        text: "好，回到正题。审查员，把这笔讲清楚，别把风险藏在脚注里。",
        emphasis: "neutral",
      }
    : null;

  const reportSteps = [
    {
      type: "casefile",
      speaker: "reviewer",
      title: "授信审查报告",
      text: makeReviewerIntro(project),
      emphasis: "file",
    },
    ...Object.entries(project.financials).map(([key, value]) => ({
      type: "casefile",
      speaker: "reviewer",
      title: financialLabel[key],
      focusKey: key,
      text: makeFinancialLine(key, value),
      emphasis: key === "debtRatio" || key === "collateral" ? "risk" : "file",
    })),
    {
      type: "risk-hints",
      speaker: "reviewer",
      title: "风险提示",
      text: makeRiskLine(project),
      emphasis: "risk",
    },
  ];

  const opinionSteps = project.committeeOpinions.map((opinion) => ({
    type: "opinion",
    speaker: COMMITTEE_SPEAKER[opinion.type] ?? "reviewer",
    title: `${opinion.type} · ${opinion.attitude}`,
    text: opinion.text,
    attitude: opinion.attitude,
    emphasis: opinion.attitude === "反对" ? "risk" : opinion.attitude === "支持" ? "good" : "file",
  }));

  return [
    openingStep,
    ...feedbackSteps,
    ...(transitionStep ? [transitionStep] : []),
    ...reportSteps,
    ...opinionSteps,
    {
      type: "decision",
      speaker: "president",
      title: "行长席",
      text: "各位意见已经记录。现在请冯行长拍板，这一单怎么定？",
      emphasis: "decision",
    },
  ];
}

function App() {
  const gameSessionRef = useRef(0);
  const [projectOrder, setProjectOrder] = useState(() => {
    const save = loadSave();
    return save?.projectOrder ?? shuffleArray(projects.map((p) => p.id));
  });
  const [currentIndex, setCurrentIndex] = useState(() => {
    const save = loadSave();
    return save?.currentIndex ?? 0;
  });
  const [stats, setStats] = useState(() => {
    const save = loadSave();
    return save?.stats ?? INITIAL_STATS;
  });
  const [pendingFeedback, setPendingFeedback] = useState(() => {
    const save = loadSave();
    return save?.pendingFeedback ?? [];
  });
  const [history, setHistory] = useState(() => {
    const save = loadSave();
    return save?.history ?? [];
  });
  const [lastFeedback, setLastFeedback] = useState(() => {
    const save = loadSave();
    return save?.lastFeedback ?? [];
  });
  const [lastDecision, setLastDecision] = useState(null);
  const [decisionLocked, setDecisionLocked] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [settlementActive, setSettlementActive] = useState(false);
  const [settlementBatch, setSettlementBatch] = useState([]);
  const [tutorialOpen, setTutorialOpen] = useState(() => {
    try {
      return localStorage.getItem(TUTORIAL_KEY) !== "true";
    } catch {
      return false;
    }
  });

  const projectMap = useMemo(() => {
    const map = {};
    projects.forEach((p) => (map[p.id] = p));
    return map;
  }, []);
  const currentProject = projectMap[projectOrder[currentIndex]];
  const completedCount = history.length;
  const conclusion = getConclusion(stats, completedCount);
  const gameOver = Boolean(conclusion) && !settlementActive;
  const visiblePending = useMemo(() => pendingFeedback, [pendingFeedback]);

  function makeLedgerEntry(project, decision, outcome, status) {
    return {
      id: `${project.id}-${decision}-${Date.now()}`,
      projectId: project.id,
      projectName: project.name,
      industry: project.industry,
      decision,
      label: outcome.label,
      message: outcome.message,
      status,
      badLoans: outcome.badLoans,
      riskScore: outcome.riskScore,
      performanceScore: outcome.performanceScore,
      reputation: outcome.reputation,
    };
  }

  function handleDecision(decision) {
    if (!currentProject || decisionLocked || gameOver) return;

    setDecisionLocked(true);
    setLastDecision(decision);

    const outcome = currentProject.outcomes[decision];
    const nextCompletedCount = completedCount + 1;
    const immediateEntry = makeLedgerEntry(currentProject, decision, outcome, "pending");
    const nextHistory = [immediateEntry, ...history];

    const queuedItem = {
      ...immediateEntry,
      turnDue: Math.ceil(nextCompletedCount / 2),
      status: "pending",
    };

    const batchAfterDecision = [...pendingFeedback, queuedItem];
    const shouldSettle = batchAfterDecision.length >= 2 || nextCompletedCount === projects.length;

    if (shouldSettle) {
      const settledBatch = batchAfterDecision.map((item) => ({ ...item, status: "resolved" }));
      const nextStats = settledBatch.reduce((acc, item) => applyOutcome(acc, item), stats);
      const settledIds = new Set(settledBatch.map((item) => item.id));

      setStats(nextStats);
      setPendingFeedback([]);
      setLastFeedback(settledBatch);
      setSettlementBatch(settledBatch);
      setSettlementActive(true);
      setHistory(
        nextHistory.map((entry) =>
          settledIds.has(entry.id) ? { ...entry, status: "resolved" } : entry,
        ),
      );
    } else {
      setPendingFeedback(batchAfterDecision);
      setLastFeedback([]);
      setHistory(nextHistory);
    }

    const sessionAtDecision = gameSessionRef.current;
    window.setTimeout(() => {
      if (gameSessionRef.current !== sessionAtDecision) return;
      const nextIndex = Math.min(nextCompletedCount, projects.length);
      setCurrentIndex(nextIndex);
      setDecisionLocked(false);
      setLastDecision(null);
      persistSave({
        projectOrder,
        currentIndex: nextIndex,
        stats: shouldSettle ? nextStats : stats,
        pendingFeedback: shouldSettle ? [] : batchAfterDecision,
        history: nextHistory,
        lastFeedback: shouldSettle ? settledBatch : [],
      });
    }, 760);
  }

  function continueAfterSettlement() {
    setSettlementActive(false);
    setSettlementBatch([]);
    persistSave({
      projectOrder,
      currentIndex,
      stats,
      pendingFeedback,
      history,
      lastFeedback,
    });
  }

  function handleFeedbackDone() {
    setLastFeedback([]);
    persistSave({
      projectOrder,
      currentIndex,
      stats,
      pendingFeedback,
      history,
      lastFeedback: [],
    });
  }

  function restart() {
    gameSessionRef.current += 1;
    const freshOrder = shuffleArray(projects.map((p) => p.id));
    clearSave();
    setProjectOrder(freshOrder);
    setCurrentIndex(0);
    setStats({ ...INITIAL_STATS });
    setPendingFeedback([]);
    setHistory([]);
    setLastFeedback([]);
    setLastDecision(null);
    setDecisionLocked(false);
    setLedgerOpen(false);
    setSettlementActive(false);
    setSettlementBatch([]);
    persistSave({
      projectOrder: freshOrder,
      currentIndex: 0,
      stats: { ...INITIAL_STATS },
      pendingFeedback: [],
      history: [],
      lastFeedback: [],
    });
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">莱商银行贷审会 · 剧场模式</p>
          <h1>冯行长模拟器</h1>
        </div>
        <div className="top-actions">
          <button className="icon-button help" type="button" onClick={() => setTutorialOpen(true)} aria-label="帮助">
            ?
          </button>
          <button className="icon-button" type="button" onClick={() => setLedgerOpen(true)}>
            <History size={18} />
            <span>台账</span>
          </button>
          <button className="icon-button" type="button" onClick={restart} aria-label="重新开始">
            <RotateCcw size={18} />
            <span>重开</span>
          </button>
        </div>
      </header>

      <HudBar stats={stats} pendingCount={visiblePending.length} completedCount={completedCount} />

      {settlementActive ? (
        <SettlementScene
          batch={settlementBatch}
          stats={stats}
          isFinal={completedCount >= projects.length}
          onContinue={continueAfterSettlement}
        />
      ) : gameOver ? (
        <EndScreen conclusion={conclusion} stats={stats} history={history} onRestart={restart} />
      ) : (
        <ScenePlayer
          key={currentProject.id}
          project={currentProject}
          currentIndex={currentIndex}
          feedback={lastFeedback}
          pending={visiblePending}
          decisionLocked={decisionLocked}
          lastDecision={lastDecision}
          onDecision={handleDecision}
          onFeedbackDone={handleFeedbackDone}
        />
      )}

      <LedgerDrawer
        open={ledgerOpen}
        pending={visiblePending}
        feedback={lastFeedback}
        history={history}
        onClose={() => setLedgerOpen(false)}
      />

      {tutorialOpen && (
        <TutorialModal
          onClose={() => setTutorialOpen(false)}
          onDismissPermanently={() => {
            try { localStorage.setItem(TUTORIAL_KEY, "true"); } catch { /* ignore */ }
            setTutorialOpen(false);
          }}
        />
      )}
    </main>
  );
}

function HudBar({ stats, pendingCount, completedCount }) {
  return (
    <section className="hud-bar" aria-label="行长指标">
      <StatPill icon={AlertTriangle} label="不良" value={stats.badLoans} suffix="/10" danger={stats.badLoans >= 7} />
      <StatPill icon={Scale} label="风险" value={stats.riskScore} suffix="/100" danger={stats.riskScore >= 75} />
      <StatPill icon={TrendingUp} label="业绩" value={stats.performanceScore} suffix="/100" danger={stats.performanceScore <= 25} />
      <StatPill icon={BriefcaseBusiness} label="声望" value={stats.reputation} suffix="/100" danger={stats.reputation <= 25} />
      <StatPill icon={Clock3} label="待回访" value={pendingCount} suffix="项" />
      <StatPill icon={BookOpenText} label="进度" value={completedCount} suffix={`/ ${projects.length}`} />
    </section>
  );
}

function StatPill({ icon: Icon, label, value, suffix, danger }) {
  const displayValue = Number.isFinite(value) ? value : 0;
  return (
    <article className={`stat-pill ${danger ? "is-danger" : ""}`}>
      <Icon size={17} />
      <span>{label}</span>
      <strong>
        {displayValue}
        <small>{suffix}</small>
      </strong>
    </article>
  );
}

function ScenePlayer({
  project,
  currentIndex,
  feedback,
  pending,
  decisionLocked,
  lastDecision,
  onDecision,
  onFeedbackDone,
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [feedbackCleared, setFeedbackCleared] = useState(false);
  const steps = useMemo(
    () => buildSceneSteps(project, currentIndex, feedback),
    [project, currentIndex, feedback],
  );
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const awaitingDecision = step.type === "decision";
  const feedbackCount = feedback.length;

  function advance() {
    if (awaitingDecision || decisionLocked) return;
    const next = Math.min(stepIndex + 1, steps.length - 1);
    setStepIndex(next);
    if (feedbackCount > 0 && !feedbackCleared && next > feedbackCount) {
      setFeedbackCleared(true);
      onFeedbackDone?.();
    }
  }

  return (
    <section className={`theater ${step.emphasis} scene-${step.type} speaker-${step.speaker}`} onClick={advance}>
      <CourtroomStage
        project={project}
        step={step}
        pending={pending}
        lastDecision={lastDecision}
        currentIndex={currentIndex}
      />
      <DialogueBox
        step={step}
        index={stepIndex}
        total={steps.length}
        awaitingDecision={awaitingDecision}
        decisionLocked={decisionLocked}
        onAdvance={advance}
      />
      {awaitingDecision && (
        <DecisionChoices locked={decisionLocked} lastDecision={lastDecision} onDecision={onDecision} />
      )}
    </section>
  );
}

function CourtroomStage({ project, step, pending, lastDecision, currentIndex }) {
  const speaker = CHARACTERS[step.speaker] ?? CHARACTERS.reviewer;
  const activeCommittee = ["risk", "business", "veteran", "analyst", "follower"].includes(step.speaker)
    ? step.speaker
    : null;

  return (
    <div className="courtroom-stage">
      <div className="stage-backdrop">
        <div className="case-counter">CASE {String(currentIndex + 1).padStart(2, "0")}</div>
        <div className="bank-emblem">
          <Scale size={42} />
          <span>贷审会</span>
        </div>
        <div className="ceiling-lights" />
      </div>

      <CaseFileScreen project={project} step={step} />
      <FollowupBoard pending={pending} step={step} />

      <div className="bench president-bench">
        <CharacterSprite id="president" active={step.speaker === "president"} />
        <div className="name-plate">冯行长 · 审议席</div>
      </div>

      <div className="bench reviewer-bench">
        <CharacterSprite id="reviewer" active={step.speaker === "reviewer" || step.speaker === "clerk"} />
        <div className="name-plate">{step.speaker === "clerk" ? "会议秘书 · 台账席" : "审查员 · 汇报席"}</div>
      </div>

      <div className="committee-desk">
        <div className="committee-label">
          <Gavel size={15} />
          <span>贷审委委员</span>
        </div>
        {["risk", "business", "veteran", "analyst", "follower"].map((id) => (
          <CharacterSprite key={id} id={id} active={activeCommittee === id} compact />
        ))}
      </div>

      <div className="speaker-card" style={{ "--accent": speaker.accent }}>
        <span>{speaker.role}</span>
        <strong>{speaker.name}</strong>
      </div>

      {lastDecision && <DecisionStamp decision={lastDecision} />}
    </div>
  );
}

function CharacterSprite({ id, active, compact }) {
  const character = CHARACTERS[id];
  return (
    <div
      className={`character-sprite ${character.mood} ${active ? "active" : ""} ${compact ? "compact" : ""}`}
      style={{ "--accent": character.accent }}
      aria-label={character.name}
    >
      <div className="sprite-head">
        <span className="eye left-eye" />
        <span className="eye right-eye" />
        <span className="mouth" />
      </div>
      <div className="sprite-body">
        <span />
      </div>
      <strong>{character.name}</strong>
    </div>
  );
}

function CaseFileScreen({ project, step }) {
  const activeFocus = step.speaker === "reviewer" ? step.focusKey : null;
  const slideBadge =
    step.speaker === "reviewer"
      ? step.title
      : step.type === "feedback"
        ? "客户基础信息"
        : "审查材料留屏";

  return (
    <aside className={`case-file-screen ${step.type !== "feedback" && step.emphasis === "risk" ? "shake" : ""}`}>
      <div className="screen-header">
        <FileText size={17} />
        <span>项目材料投屏 PPT</span>
      </div>
      <h2>{project.name}</h2>
      <dl>
        <div>
          <dt>行业</dt>
          <dd>{project.industry}</dd>
        </div>
        <div>
          <dt>金额</dt>
          <dd>{formatAmount(project.amount)}</dd>
        </div>
      </dl>
      <div>
        <dt>用途</dt>
        <dd>{project.purpose}</dd>
      </div>
      <p className="screen-current">{slideBadge}</p>
      <div className="ppt-financials">
        {Object.entries(project.financials).map(([key, value]) => (
          <div className={activeFocus === key ? "active" : ""} key={key}>
            <span>{financialLabel[key]}</span>
            <p>{value}</p>
          </div>
        ))}
      </div>
      <div className="screen-tags">
        {project.riskHints.map((hint) => (
          <span key={hint}>{hint}</span>
        ))}
      </div>
      {project.clues && project.clues.length > 0 && (
        <div className="clues-section">
          <div className="clues-label">
            <ShieldAlert size={13} />
            <span>尽调线索</span>
          </div>
          {project.clues.map((clue, i) => (
            <span className="clue-tag" key={i}>{clue}</span>
          ))}
        </div>
      )}
    </aside>
  );
}

function FollowupBoard({ pending, step }) {
  const isFeedbackStep = step.type === "feedback";

  return (
    <aside className="followup-board">
      <div className="screen-header">
        <Clock3 size={17} />
        <span>贷款后续观察</span>
      </div>
      {isFeedbackStep ? (
        <article className={`followup-feature ${step.emphasis}`}>
          <span>{step.title}</span>
          <p>{step.text.replace("庭后消息：", "")}</p>
        </article>
      ) : (
        <article className="followup-feature muted">
          <span>庭后消息</span>
          <p>旧案回收、逾期和不良变化会在这里单独提示，不混入本笔项目 PPT。</p>
        </article>
      )}
      <div className="followup-list">
        {pending.length === 0 ? (
          <p className="empty-followup">本轮暂无待回访业务</p>
        ) : (
          pending.map((item) => (
            <div key={item.id}>
              <strong>{item.projectName}</strong>
              <span>
                第 {item.turnDue} 轮回访 · {DECISIONS[item.decision].short}
              </span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

function DialogueBox({ step, index, total, awaitingDecision, decisionLocked, onAdvance }) {
  const speaker = CHARACTERS[step.speaker] ?? CHARACTERS.reviewer;
  return (
    <section className="dialogue-box" style={{ "--accent": speaker.accent }}>
      <div className="dialogue-speaker">
        <span>{speaker.name}</span>
        <strong>{step.title}</strong>
      </div>
      <p>{step.text}</p>
      <div className="dialogue-footer">
        <span>
          {index + 1} / {total}
        </span>
        {!awaitingDecision && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAdvance();
            }}
            disabled={decisionLocked}
          >
            继续
            <ChevronRight size={17} />
          </button>
        )}
      </div>
    </section>
  );
}

function DecisionChoices({ locked, lastDecision, onDecision }) {
  return (
    <section className="decision-choices" aria-label="决策选项">
      {Object.entries(DECISIONS).map(([key, decision]) => {
        const Icon = decision.icon;
        return (
          <button
            className={`decision-button ${decision.tone} ${lastDecision === key ? "chosen" : ""}`}
            type="button"
            disabled={locked}
            key={key}
            onClick={(event) => {
              event.stopPropagation();
              onDecision(key);
            }}
          >
            <Icon size={20} />
            <span>{decision.label}</span>
            <small>{decision.description}</small>
          </button>
        );
      })}
    </section>
  );
}

function DecisionStamp({ decision }) {
  const config = DECISIONS[decision];
  return <div className={`decision-stamp ${config.tone}`}>{config.stamp}</div>;
}

function SettlementScene({ batch, stats, isFinal, onContinue }) {
  const totalBadLoans = batch.reduce((sum, item) => sum + safeDelta(item.badLoans), 0);
  const headline =
    totalBadLoans >= 4
      ? "本轮回访：风险集中暴露"
      : totalBadLoans > 0
        ? "本轮回访：有惊有险"
        : "本轮回访：暂时稳住";

  return (
    <section className="settlement-screen">
      <div className="settlement-header">
        <p className="eyebrow">两笔业务阶段回访</p>
        <h2>{headline}</h2>
        <p>审完两笔后，贷后情况集中反馈。指标已按本轮结果更新。</p>
      </div>

      <div className="settlement-results">
        {batch.map((item) => (
          <article className={`settlement-card ${item.badLoans > 0 ? "risk" : "good"}`} key={item.id}>
            <span>{DECISIONS[item.decision].label}</span>
            <h3>{item.projectName}</h3>
            <strong>{item.label}</strong>
            <p>{item.message}</p>
            <dl>
              <div>
                <dt>不良</dt>
                <dd>{safeDelta(item.badLoans)}</dd>
              </div>
              <div>
                <dt>风险</dt>
                <dd>{safeDelta(item.riskScore) > 0 ? "+" : ""}{safeDelta(item.riskScore)}</dd>
              </div>
              <div>
                <dt>业绩</dt>
                <dd>{safeDelta(item.performanceScore) > 0 ? "+" : ""}{safeDelta(item.performanceScore)}</dd>
              </div>
              <div>
                <dt>声望</dt>
                <dd>{safeDelta(item.reputation) > 0 ? "+" : ""}{safeDelta(item.reputation)}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div className="settlement-footer">
        <div className="settlement-stats">
          <StatCard icon={AlertTriangle} label="不良贷款数" value={stats.badLoans} maxText="/ 10" danger={stats.badLoans >= 7} />
          <StatCard icon={Scale} label="风险评分" value={stats.riskScore} maxText="/ 100" danger={stats.riskScore >= 75} />
          <StatCard icon={TrendingUp} label="业绩评分" value={stats.performanceScore} maxText="/ 100" danger={stats.performanceScore <= 25} />
          <StatCard icon={BriefcaseBusiness} label="声望值" value={stats.reputation} maxText="/ 100" danger={stats.reputation <= 25} />
        </div>
        <button className="settlement-next" type="button" onClick={onContinue}>
          {isFinal ? "查看最终结局" : "进入下一轮贷审会"}
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}

function LedgerDrawer({ open, pending, feedback, history, onClose }) {
  return (
    <div className={`ledger-layer ${open ? "open" : ""}`} aria-hidden={!open}>
      <button className="ledger-scrim" type="button" onClick={onClose} aria-label="关闭台账" />
      <aside className="ledger-drawer">
        <header>
          <div>
            <p className="eyebrow">会议纪要 / 风险台账</p>
            <h2>会后材料</h2>
          </div>
          <button className="icon-button dark" type="button" onClick={onClose}>
            <XCircle size={18} />
            <span>关闭</span>
          </button>
        </header>

        <LedgerSection icon={Clock3} title="本轮待回访">
          {pending.length === 0 ? (
            <p className="empty-copy">暂无待爆事项，会议室空气暂时安全。</p>
          ) : (
            <ul className="ledger-list">
              {pending.map((item) => (
                <li key={item.id}>
                  <strong>{item.projectName}</strong>
                  <span>第 {item.turnDue} 轮回访 · {DECISIONS[item.decision].short}</span>
                </li>
              ))}
            </ul>
          )}
        </LedgerSection>

        <LedgerSection icon={AlertTriangle} title="最新结算">
          {feedback.length === 0 ? (
            <p className="empty-copy">还没有结果落地，先别急着庆功。</p>
          ) : (
            <div className="feedback-list">
              {feedback.map((item) => (
                <article key={item.id}>
                  <span>{item.label}</span>
                  <strong>{item.projectName}</strong>
                  <p>{item.message}</p>
                </article>
              ))}
            </div>
          )}
        </LedgerSection>

        <LedgerSection icon={ClipboardList} title="审批历史">
          {history.length === 0 ? (
            <p className="empty-copy">纪要空白，责任也暂时空白。</p>
          ) : (
            <ul className="ledger-list history-list">
              {history.map((item) => (
                <li key={item.id} className={item.status}>
                  <strong>{item.projectName}</strong>
                  <span>
                    {DECISIONS[item.decision].label} · {item.status === "resolved" ? item.label : "观察中"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </LedgerSection>
      </aside>
    </div>
  );
}

function LedgerSection({ icon: Icon, title, children }) {
  return (
    <section className="ledger-section">
      <h3>
        <Icon size={18} />
        {title}
      </h3>
      {children}
    </section>
  );
}

function StatCard({ icon: Icon, label, value, maxText, danger }) {
  return (
    <article className={`stat-card ${danger ? "is-danger" : ""}`}>
      <div className="stat-icon">
        <Icon size={18} />
      </div>
      <div>
        <p>{label}</p>
        <strong>
          {value}
          <span>{maxText}</span>
        </strong>
      </div>
    </article>
  );
}

function TutorialModal({ onClose, onDismissPermanently }) {
  return (
    <div className="tutorial-overlay" onClick={onClose}>
      <div className="tutorial-modal" onClick={(e) => e.stopPropagation()}>
        <h2>欢迎来到莱商银行贷审会</h2>
        <p className="tutorial-sub">你是冯行长，每笔贷款的最终命运由你拍板。</p>

        <div className="tutorial-grid">
          <div className="tutorial-card">
            <h4><AlertTriangle size={16} /> 不良贷款数 / 10</h4>
            <p>批出去的贷款变成坏账的累计笔数。突破 10 笔红线即被问责辞退，游戏直接结束。</p>
          </div>
          <div className="tutorial-card">
            <h4><Scale size={16} /> 风险评分 / 100</h4>
            <p>银行整体风险敞口。越低越安全；超过 75 意味着资本充足率承压。</p>
          </div>
          <div className="tutorial-card">
            <h4><TrendingUp size={16} /> 业绩评分 / 100</h4>
            <p>业务规模和营收贡献。否决太多会拖累业绩，低于 25 意味着规模萎缩。</p>
          </div>
          <div className="tutorial-card">
            <h4><BriefcaseBusiness size={16} /> 声望值 / 100</h4>
            <p>在行内外的威信。连续踩雷会丧失话语权；精准判断会让你更有分量。</p>
          </div>
        </div>

        <div className="tutorial-decisions">
          <div className="tutorial-decision" style={{background:"#dff5e9",border:"1px solid #9fd6b8"}}>
            <strong>同意</strong>
            <p>放款落地，业绩和声望上升，但风险敞口由你全额承担。</p>
          </div>
          <div className="tutorial-decision" style={{background:"#ffe0dc",border:"1px solid #efa79f"}}>
            <strong>否决</strong>
            <p>风险下降、不良控制住，但业务规模和关系会承压。</p>
          </div>
          <div className="tutorial-decision" style={{background:"#ffedbf",border:"1px solid #e5be62"}}>
            <strong>附条件通过</strong>
            <p>降额度、加担保、提利率。少赚一点，换稳一点。</p>
          </div>
        </div>

        <div className="tutorial-flow">
          <h4>游戏流程</h4>
          <p>审查报告 → 委员发言 → 行长拍板。每审完两笔贷款，系统会结算贷后回访结果——你之前拍板的项目，会带着好消息或坏消息回来找你。审完所有项目后公布最终结局。</p>
        </div>

        <div className="tutorial-footer">
          <label>
            <input type="checkbox" onChange={(e) => { if (e.target.checked) onDismissPermanently(); }} />
            不再显示
          </label>
          <button type="button" onClick={onClose}>开始审贷</button>
        </div>
      </div>
    </div>
  );
}

function EndScreen({ conclusion, stats, history, onRestart }) {
  return (
    <section className={`end-screen ${conclusion.tone}`}>
      <div className="stamp-art" aria-hidden="true">
        <span>贷审会</span>
        <strong>{conclusion.tone === "danger" ? "问责" : "结案"}</strong>
      </div>
      <p className="eyebrow">最终结局</p>
      <h2>{conclusion.title}</h2>
      <p>{conclusion.detail}</p>
      <div className="final-grid">
        <StatCard icon={AlertTriangle} label="不良贷款数" value={stats.badLoans} maxText="/ 10" danger={stats.badLoans >= 7} />
        <StatCard icon={Scale} label="风险评分" value={stats.riskScore} maxText="/ 100" danger={stats.riskScore >= 75} />
        <StatCard icon={TrendingUp} label="业绩评分" value={stats.performanceScore} maxText="/ 100" danger={stats.performanceScore <= 25} />
        <StatCard icon={BriefcaseBusiness} label="声望值" value={stats.reputation} maxText="/ 100" danger={stats.reputation <= 25} />
      </div>
      <div className="end-actions">
        <button className="decision-button conditional" type="button" onClick={onRestart}>
          <RotateCcw size={20} />
          <span>再开一场会</span>
          <small>换个思路，也许这次会议纪要会更温柔。</small>
        </button>
      </div>
      <div className="end-history">
        <h3>本轮审批摘要</h3>
        <ul>
          {history.map((item) => (
            <li key={item.id}>
              <span>{DECISIONS[item.decision].label}</span>
              <strong>{item.projectName}</strong>
              <em>{item.status === "resolved" ? item.label : "尚未反馈"}</em>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default App;
