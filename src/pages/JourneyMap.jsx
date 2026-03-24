import React, { useState } from 'react';
import { useAppStore } from '../store';
import { track1Data, track2Data } from '../data/tasks';
import TaskNode from '../components/TaskNode';
import TopBar from '../components/TopBar';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Settings, Ghost, Heart, Copy } from 'lucide-react';
import { playPop, playCoin, playFanfare, playMeow } from '../utils/audio';
import PixelCat from '../components/PixelCat';

export default function JourneyMap() {
  const { 
    completedNodes, completeNode, undoNode, addCoins, 
    claimUnitReward, revokeUnitReward, rewardedUnits,
    sessionTrack1Count, sessionTrack2Count, resetSessionCrossTrack,
    todaysT1CompletedMinutes, todaysT2Completed, hasSkippedT2Today,
    skippedT2Tasks, skipT2Task, sessionCompletedTasks
  } = useAppStore();
  
  const [selectedTask, setSelectedTask] = useState(null);
  const [undoTask, setUndoTask] = useState(null);
  const [encouragementToast, setEncouragementToast] = useState(null);
  const [unitCompleteModal, setUnitCompleteModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [extraT2Count, setExtraT2Count] = useState(0);

  // Flatten tasks to determine linear state
  const flatT1 = track1Data.flatMap(unit => unit.tasks.map(t => ({ ...t, unitId: unit.id, unitTitle: unit.title, domain: unit.domain })));
  const flatT2 = track2Data.flatMap(unit => unit.tasks.map(t => ({ ...t, unitId: unit.id, unitTitle: unit.title })));
  
  const t1CompletedCount = flatT1.filter(t => completedNodes.includes(t.id)).length;
  const t2CompletedCount = flatT2.filter(t => completedNodes.includes(t.id)).length;

  const uncompletedT1 = flatT1.filter(t => !completedNodes.includes(t.id));
  const uncompletedT2 = flatT2.filter(t => !completedNodes.includes(t.id));

  // --- SMART DAILY ENGINE: Time-Based Quota Calculation (9:00 AM Shift) ---
  const shiftMs = 9 * 60 * 60 * 1000;
  const engineStart = new Date(new Date(useAppStore.getState().startDate).getTime() - shiftMs);
  const engineNow = new Date(Date.now() - shiftMs);

  const diffDays = Math.floor((engineNow - engineStart) / (1000 * 60 * 60 * 24));
  const remainingDays = Math.max(1, 30 - diffDays);
  
  const totalRemainingMinutes = uncompletedT1.reduce((sum, t) => sum + (t.minutes || 10), 0);
  let dailyTargetMinutes = Math.ceil(totalRemainingMinutes / remainingDays);
  
  const isWeekend = engineNow.getDay() === 0 || engineNow.getDay() === 6;
  if (isWeekend) {
    dailyTargetMinutes = Math.floor(dailyTargetMinutes * 0.6); // 40% reduction on weekends (Coasting)
  }

  // --- Compile Today's T1 Mission ---
  const todaysT1Mission = [];
  const todaysCompletedT1 = flatT1.filter(t => completedNodes.includes(t.id) && (sessionCompletedTasks || []).includes(t.id));
  todaysCompletedT1.forEach(t => todaysT1Mission.push(t));

  let gatheredMins = todaysCompletedT1.reduce((sum, t) => sum + (t.minutes || 10), 0);
  for (const t of uncompletedT1) {
    if (gatheredMins >= dailyTargetMinutes && todaysT1Mission.length > todaysCompletedT1.length) break;
    todaysT1Mission.push(t);
    gatheredMins += (t.minutes || 10);
  }

  // --- Brain Break Interleaving Rules ---
  const t1MinsToReachBreak = dailyTargetMinutes * 0.5;
  const needsBrainBreak = todaysT1CompletedMinutes >= t1MinsToReachBreak && todaysT2Completed === 0 && !hasSkippedT2Today && todaysT1Mission.length > 0;

  // --- Adaptive Load Balancing (Track 2) ---
  const todaysCompletedT2 = flatT2.filter(t => completedNodes.includes(t.id) && (sessionCompletedTasks || []).includes(t.id));
  const todaysT2Mission = [...todaysCompletedT2];
  
  let nextT2Task = null;
  let isBacklogRecovery = false;

  if (todaysCompletedT2.length === 0 && !hasSkippedT2Today) {
    nextT2Task = uncompletedT2.find(t => !skippedT2Tasks.includes(t.id));
    if ((dailyTargetMinutes < 50 || isWeekend) && skippedT2Tasks.length > 0) {
      nextT2Task = uncompletedT2.find(t => skippedT2Tasks.includes(t.id));
      isBacklogRecovery = true;
    }
    if (!nextT2Task && uncompletedT2.length > 0) nextT2Task = uncompletedT2[0];
    if (nextT2Task) todaysT2Mission.push(nextT2Task);
  }

  // Handle Extra manual requests for Track 2 binging
  const remainingToBingeT2 = uncompletedT2.filter(t => !todaysT2Mission.find(m => m.id === t.id));
  for (let i = 0; i < extraT2Count; i++) {
    if (remainingToBingeT2[i]) todaysT2Mission.push(remainingToBingeT2[i]);
  }

  const hasActiveT2Task = todaysT2Mission.some(t => !completedNodes.includes(t.id));
  const hasMoreT2Available = remainingToBingeT2.length > extraT2Count;

  // Group todays track 1 mission by unit for clean rendering
  const groupedT1Missions = [];
  let currentGroup = null;
  todaysT1Mission.forEach(t => {
     if (!currentGroup || currentGroup.unitId !== t.unitId) {
        currentGroup = { unitId: t.unitId, unitTitle: t.unitTitle, domain: t.domain, tasks: [] };
        groupedT1Missions.push(currentGroup);
     }
     currentGroup.tasks.push(t);
  });

  const uncompletedT1Mission = todaysT1Mission.filter(t => !completedNodes.includes(t.id));
  const activeT1Task = uncompletedT1Mission.length > 0 ? uncompletedT1Mission[0] : null;

  // Widget Logic
  let primaryNextTask = null;
  let secondaryNextTask = null;
  if (needsBrainBreak || !activeT1Task) {
    primaryNextTask = nextT2Task || null;
    secondaryNextTask = activeT1Task;
  } else {
    primaryNextTask = activeT1Task;
    secondaryNextTask = nextT2Task || null;
  }

  // --- Execution Handlers ---
  const triggerFullScreenConfetti = () => {
    const duration = 4000;
    const end = Date.now() + duration;

    (function frame() {
      // Simulate drifting Sakura (Cherry Blossom) petals from the top of the screen
      confetti({
        particleCount: 5,
        angle: 270,
        spread: 360,
        origin: { x: Math.random(), y: -0.1 },
        colors: ['#FDF2F8', '#FBCFE8', '#F472B6', '#EC4899', '#FFFFFF'],
        shapes: ['circle'],
        scalar: Math.random() * 0.5 + 0.8,
        drift: Math.random() - 0.5,
        gravity: 0.4,
        ticks: 300,
        zIndex: 3000
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    }());
  };

  const handleCopyPrompt = () => {
    if (!selectedTask) return;
    const prompt = `Task: ${selectedTask.title}\n\nDescription: ${selectedTask.description}\n\nI am a beginner cybersecurity analyst learning how to do this. Please DO NOT just give me the direct solution or the final copy-paste code. Instead, act as a strict but encouraging mentor: guide me in the right direction, explain the underlying concepts, point me to documentation, and help me figure it out myself so I can genuinely learn the skill!`;
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      playPop();
    });
  };

  const showEncouragement = (msg) => {
    setEncouragementToast(msg);
    setTimeout(() => setEncouragementToast(null), 5000);
  };

  const handleSkipT2 = () => {
    if (nextT2Task) {
      playPop();
      skipT2Task(nextT2Task.id);
      showEncouragement("No problem! Theory only today. Rest that coding brain. 🧘‍♀️💫");
    }
  };

  const handleNodeClick = (task, trackNum) => {
    playPop();
    // In Daily Mission mode, tasks mapped are mostly uncompleted. 
    // Except we'll just allow any clicked uncompleted task in the mission list to be completed.
    if (completedNodes.includes(task.id)) {
      setUndoTask(task);
    } else {
      setSelectedTask({ ...task, trackNum });
    }
  };

  const handleCompleteTask = () => {
    if (selectedTask) {
      const isLasT1Tracker = selectedTask.trackNum === 1 && flatT1.filter(t => t.unitId === selectedTask.unitId && !completedNodes.includes(t.id)).length === 1;
      const isLasT2Tracker = selectedTask.trackNum === 2 && flatT2.filter(t => t.unitId === selectedTask.unitId && !completedNodes.includes(t.id)).length === 1;
      const isLastTask = isLasT1Tracker || isLasT2Tracker;

      completeNode(selectedTask.id, selectedTask.coins, selectedTask.trackNum, selectedTask.minutes || 10);

      // Smart Motivator Strings
      let message = selectedTask.type === 'security' 
        ? "One step closer to that certification! Keep that momentum going! 🚀"
        : "Awesome coding! Your Citibank project is going to be bulletproof. 💻✨";

      const newT1Count = sessionTrack1Count + (selectedTask.trackNum === 1 ? 1 : 0);
      const newT2Count = sessionTrack2Count + (selectedTask.trackNum === 2 ? 1 : 0);
      
      if (selectedTask.trackNum === 2 && newT2Count > 1) {
        message = "You are an absolute coding machine today! Azərişko is so proud! 🔥💻";
      } else if (newT1Count > 0 && newT2Count > 0) {
        message = "Look at you balancing theory and practice! You are building serious analyst skills today. 🧠🔥";
        resetSessionCrossTrack();
      }

      showEncouragement(message);

      const hasBeenRewarded = rewardedUnits && rewardedUnits.includes(selectedTask.unitId);

      if (isLastTask && !hasBeenRewarded) {
        playFanfare();
        triggerFullScreenConfetti();
        const unitData = selectedTask.trackNum === 1 ? track1Data : track2Data;
        setUnitCompleteModal(unitData.find(u => u.id === selectedTask.unitId));
      } else {
        playCoin();
        triggerFullScreenConfetti();
      }
    }
    setSelectedTask(null);
  };

  const handleUndoTask = () => {
    if (undoTask) {
      playPop();
      undoNode(undoTask.id, undoTask.coins, undoTask.type === 'security' ? 1 : 2, undoTask.minutes || 10);
      if (rewardedUnits && rewardedUnits.includes(undoTask.unitId)) {
        revokeUnitReward(undoTask.unitId, 500);
      }
    }
    setUndoTask(null);
  };

  const handleClaimUnitReward = () => {
    playCoin();
    claimUnitReward(unitCompleteModal.id, 500);
    setUnitCompleteModal(null);
  };

  // Find dynamic Citibank Motivation Hook based on current Track 1 unit
  let currentCitibankHook = null;
  if (!needsBrainBreak && activeT1Task && activeT1Task.domain) {
    if (activeT1Task.domain === 'cryptography') {
      currentCitibankHook = "Citibank moves trillions of dollars a day. Today's unit on Encryption is exactly how you keep those transactions safe from interception.";
    } else if (activeT1Task.domain === 'iam') {
      currentCitibankHook = "Who gets to see a VIP client's bank account? Today you are learning IAM—the exact framework your internal tools rely on.";
    } else if (activeT1Task.domain === 'siem') {
      currentCitibankHook = "You are building an app to send data to security tools right now. Today's SIEM lesson explains exactly what happens to that data once it arrives.";
    }
  }

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '100px' }}>
      <TopBar />
      
      {/* Dynamic Encouragement Toast overlay */}
      <AnimatePresence>
        {encouragementToast && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -20, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: 50, x: '-50%' }}
            exit={{ opacity: 0, scale: 0.8, y: -20, x: '-50%' }}
            style={{
              position: 'fixed', top: '0', left: '50%', zIndex: 300,
              background: 'white', color: 'var(--color-text)', border: '4px solid var(--color-cta)',
              padding: '16px 24px', borderRadius: '20px', boxShadow: 'var(--shadow-lg)',
              fontWeight: 'bold', fontSize: '1.2rem', textAlign: 'center', width: '90%', maxWidth: '400px'
            }}
          >
            {encouragementToast}
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px' }}>
        
        {/* Up Next Guided Path Widget */}
        <div style={{ 
          background: 'white', padding: '24px', borderRadius: '24px', 
          border: '4px solid var(--color-primary)', boxShadow: 'var(--shadow-md)',
          marginBottom: '32px', textAlign: 'center', position: 'relative'
        }}>
          <h1 style={{ color: 'var(--color-primary)', fontSize: '1.8rem', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <img src="/cat-happy.png" onClick={playMeow} style={{ width: '48px', height: '48px', mixBlendMode: 'multiply', cursor: 'pointer' }} alt="Happy Cat" />
            Ready to crush it today, Bebekko? 💖
            <img src="/cat-happy.png" onClick={playMeow} style={{ width: '48px', height: '48px', transform: 'scaleX(-1)', mixBlendMode: 'multiply', cursor: 'pointer' }} alt="Happy Cat" />
          </h1>
          <p style={{ color: '#64748B', fontSize: '1.1rem', marginBottom: '8px' }}>
            {needsBrainBreak 
              ? "🛑 Theory is heavy! Let's clear your head with some actual coding below to unlock the rest of your videos."
              : "Your smart path to passing Security+ in 30 days:"}
          </p>
          
          {(!primaryNextTask && !secondaryNextTask) ? (
            <div style={{ color: '#166534', fontSize: '1.2rem', fontWeight: 'bold', background: '#DCFCE7', margin: '16px auto', padding: '16px 24px', borderRadius: '16px', display: 'inline-block', border: '2px solid #BBF7D0' }}>
              You are amazing! You finished every single thing on your plate today! 💖🏆
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', marginTop: '16px' }}>
              {primaryNextTask && (
                <div style={{ background: '#FDF2F8', padding: '12px 24px', borderRadius: '16px', border: '2px solid #FBCFE8', fontWeight: 'bold', color: 'var(--color-primary)', fontSize: '1.1rem' }}>
                  1. {primaryNextTask.title}
                </div>
              )}
              {secondaryNextTask ? (
                <>
                  <div style={{ color: '#94A3B8', fontSize: '0.9rem' }}>then...</div>
                  <div style={{ background: '#F0FDF4', padding: '10px 24px', borderRadius: '16px', border: '2px solid #BBF7D0', fontWeight: '600', color: '#166534', fontSize: '0.95rem' }}>
                    2. {secondaryNextTask.title}
                  </div>
                </>
              ) : (todaysCompletedT2.length > 0 && primaryNextTask) ? (
                <>
                  <div style={{ color: '#94A3B8', fontSize: '0.9rem', marginTop: '4px' }}>alongside...</div>
                  <div style={{ background: '#DCFCE7', padding: '10px 24px', borderRadius: '16px', border: '2px dashed #22C55E', fontWeight: 'bold', color: '#15803D', fontSize: '0.95rem' }}>
                    ✅ Coding done for today! You're amazing! 💻
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* Adaptive Skip Button */}
          {primaryNextTask?.type === 'coding' && (
            <button 
              onClick={handleSkipT2}
              style={{
                marginTop: '24px', background: 'none', border: 'none', color: '#94A3B8',
                textDecoration: 'underline', cursor: 'pointer', fontSize: '0.95rem'
              }}
            >
              🥱 Brain fried from work? Skip practice today.
            </button>
          )}

          {isBacklogRecovery && !needsBrainBreak && nextT2Task?.type === 'coding' && (
            <div style={{ marginTop: '16px', fontSize: '0.9rem', color: '#0ea5e9', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Heart size={16} />
              {isWeekend ? "Happy Saturday! No internship today, so let's catch up on some code." : "Light theory day today! Let's catch up on your Practical Backlog."}
            </div>
          )}
        </div>

        {/* Dual Track Architecture */}
        <div className="dashboard-container">
          
          {/* TRACK 1 (70%) */}
          <div className="track1-col">
            <h2 style={{ fontSize: '1.8rem', color: 'var(--color-text)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              🛡️ Security+ (SY0-701)
            </h2>
            <div style={{ width: '100%', height: '12px', background: '#E2E8F0', borderRadius: '6px', marginBottom: '24px', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round((t1CompletedCount / flatT1.length) * 100)}%`, height: '100%', background: 'var(--color-primary)', transition: 'width 0.5s' }} />
            </div>

            {currentCitibankHook && (
              <div style={{ background: '#E0F2FE', padding: '16px', borderRadius: '16px', color: '#0369A1', marginBottom: '24px', border: '2px solid #BAE6FD', fontStyle: 'italic', fontWeight: '500' }}>
                💡 <b>Citibank Context:</b> {currentCitibankHook}
              </div>
            )}

            {needsBrainBreak && (
              <div style={{ background: '#F1F5F9', padding: '32px', borderRadius: '24px', border: '3px dashed #CBD5E1', textAlign: 'center', color: '#64748B', marginBottom: '24px' }}>
                <Lock size={48} style={{ margin: '0 auto 16px auto', color: '#94A3B8' }} />
                <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Security+ Locked for a Brain Break!</h3>
                <p>Complete your Track 2 practical task to unlock the rest of today's videos.</p>
              </div>
            )}
            
            {!needsBrainBreak && todaysT1Mission.filter(t => !completedNodes.includes(t.id)).length === 0 && (
              <div style={{ background: '#F0FDF4', padding: '32px', borderRadius: '24px', border: '3px solid #BBF7D0', textAlign: 'center', color: '#166534', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Daily Security+ Mission Complete! 🎉</h3>
                <p>You hit your {dailyTargetMinutes} minute target! Rest up for tomorrow.</p>
              </div>
            )}

            {!needsBrainBreak && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {groupedT1Missions.map((group, groupIndex) => (
                  <div key={group.unitId} style={{ background: 'white', padding: '24px 20px', borderRadius: '20px', border: '3px solid var(--color-primary)', boxShadow: 'var(--shadow-md)' }}>
                    <h3 style={{ fontSize: '1.3rem', color: 'var(--color-primary)', marginBottom: '16px' }}>{group.unitTitle}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {group.tasks.map((task, idx) => {
                        const isFirstActive = !completedNodes.includes(task.id) && task.id === group.tasks.find(t => !completedNodes.includes(t.id))?.id;
                        const taskStatus = completedNodes.includes(task.id) ? 'completed' : (isFirstActive ? 'active' : 'locked');
                        return (
                          <TaskNode 
                            key={task.id} 
                            task={task} 
                            status={taskStatus} 
                            onClick={() => handleNodeClick(task, 1)} 
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TRACK 2 (30%) */}
          <div className="track2-col">
            <h2 style={{ fontSize: '1.5rem', color: 'var(--color-text)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              💻 Practical Skills
            </h2>
            <div style={{ width: '100%', height: '12px', background: '#E2E8F0', borderRadius: '6px', marginBottom: '24px', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round((t2CompletedCount / flatT2.length) * 100)}%`, height: '100%', background: 'var(--color-cta)', transition: 'width 0.5s' }} />
            </div>
            
            {todaysT2Mission.length > 0 ? (
              <div style={{ background: 'white', padding: '24px 20px', borderRadius: '20px', border: '3px solid var(--color-cta)', boxShadow: 'var(--shadow-md)' }}>
                 <h3 style={{ fontSize: '1.1rem', color: '#94A3B8', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                   Today's Coding Mission
                 </h3>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                   {todaysT2Mission.map((task) => (
                     <TaskNode 
                       key={task.id}
                       task={task} 
                       status={completedNodes.includes(task.id) ? 'completed' : 'active'} 
                       onClick={() => handleNodeClick(task, 2)} 
                     />
                   ))}
                 </div>
                 
                 {!hasActiveT2Task && hasMoreT2Available && (
                    <button 
                       onClick={() => { playPop(); setExtraT2Count(c => c + 1); }}
                       style={{ marginTop: '16px', width: '100%', padding: '12px', background: '#F0F9FF', color: '#0284C7', border: '2px dashed #BAE6FD', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                       I'm in the zone! Load next coding task 🚀
                    </button>
                 )}
                 {!hasActiveT2Task && todaysCompletedT2.length > 1 && (
                    <div style={{ marginTop: '16px', padding: '16px', background: '#FEFCE8', color: '#A16207', borderRadius: '12px', border: '2px solid #FEF08A', fontWeight: 'bold', textAlign: 'center', lineHeight: '1.4' }}>
                      ☕ You're doing EXTRA coding today?! Show this screen to Azərişko, he officially owes you Starbucks! 💖
                    </div>
                 )}
              </div>
            ) : (
              <div style={{ background: '#F1F5F9', padding: '24px', borderRadius: '20px', border: '2px dashed #94A3B8', textAlign: 'center', color: '#64748B', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <img src="/cat-sleepy.png" onClick={playMeow} style={{ width: '80px', mixBlendMode: 'multiply', opacity: 0.8, cursor: 'pointer' }} alt="Sleepy Cat" />
                <p>All caught up on practical skills! 💻</p>
                {hasMoreT2Available && (
                    <button 
                       onClick={() => { playPop(); setExtraT2Count(c => c + 1); }}
                       style={{ marginTop: '16px', padding: '12px 24px', background: 'white', color: '#0284C7', border: '2px dashed #BAE6FD', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                       Wait, I want to code! 🚀
                    </button>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Completion Confirmation Modal */}
      <AnimatePresence>
        {selectedTask && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(253, 242, 248, 0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100,
            padding: '24px'
          }}>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 50 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0, y: 50 }}
              className="card" style={{ width: '100%', maxWidth: '350px', textAlign: 'center', border: '4px solid var(--color-primary)' }}
            >
              <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', marginBottom: '16px', lineHeight: '1.2' }}>
                {selectedTask.title}
              </h2>
              {selectedTask.description && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                  <div style={{ 
                    background: '#F8FAFC', 
                    padding: '16px', 
                    borderRadius: '12px', 
                    fontSize: '1rem', 
                    color: '#334155', 
                    textAlign: 'left',
                    border: '2px solid #E2E8F0',
                    lineHeight: '1.5',
                    maxHeight: '40vh',
                    overflowY: 'auto'
                  }}>
                    {selectedTask.description}
                  </div>
                  
                  {selectedTask.type === 'coding' && (
                    <button 
                      onClick={handleCopyPrompt}
                      style={{
                        background: copied ? '#DCFCE7' : '#F1F5F9',
                        color: copied ? '#166534' : '#475569',
                        border: copied ? '2px solid #BBF7D0' : '2px dashed #CBD5E1',
                        padding: '12px', borderRadius: '12px', fontSize: '0.95rem',
                        fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        transition: 'all 0.2s', width: '100%'
                      }}
                    >
                      <Copy size={18} />
                      {copied ? 'Prompt Copied! ✨' : 'Copy AI Mentor Prompt'}
                    </button>
                  )}
                </div>
              )}
              <p style={{ marginBottom: '24px', fontSize: '1.1rem' }}>
                Reward: <strong style={{ color: '#EAB308', fontSize: '1.3rem' }}>+{selectedTask.coins} Coins 🪙</strong>
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button className="btn-primary" onClick={handleCompleteTask}>
                  Mark as Complete! 🚀
                </button>
                <button className="btn-secondary" onClick={() => { playPop(); setSelectedTask(null); }}>
                  Not Right Now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Review / Undo Task Modal */}
      <AnimatePresence>
        {undoTask && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(253, 242, 248, 0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100,
            padding: '24px'
          }}>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 50 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0, y: 50 }}
              className="card" style={{ width: '100%', maxWidth: '350px', textAlign: 'center', border: '4px solid var(--color-primary)' }}
            >
              <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', marginBottom: '8px' }}>
                You already crushed this! 💖
              </h2>
              <p style={{ marginBottom: '24px', fontSize: '1.1rem' }}>
                You mastered <br/><b>{undoTask.title}</b><br/><br/>
                <span style={{ fontSize: '1rem', color: '#64748B' }}>
                  And earned <strong style={{ color: '#EAB308' }}>+{undoTask.coins} Coins 🪙</strong> for it!
                </span>
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button className="btn-primary" onClick={() => { playPop(); setUndoTask(null); }}>
                  Awesome! ✨
                </button>
                <button 
                  onClick={handleUndoTask} 
                  style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '0.9rem', marginTop: '12px', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Wait, I didn't mean to complete this
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Massive Unit Completion Modal */}
      <AnimatePresence>
        {unitCompleteModal && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(12px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 200,
            padding: '24px'
          }}>
            <motion.div 
              initial={{ scale: 0.5, opacity: 0, rotate: -10 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", bounce: 0.5 }} className="card"
              style={{ width: '100%', maxWidth: '400px', textAlign: 'center', border: '6px solid #EAB308', background: '#FDF2F8', boxShadow: '0 20px 40px rgba(234, 179, 8, 0.3)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                <img src="/cat-celebrate.png" onClick={playMeow} style={{ width: '150px', mixBlendMode: 'multiply', cursor: 'pointer' }} alt="Celebrate Cat" />
              </div>
              <h2 style={{ fontSize: '2.5rem', color: '#EC4899', marginBottom: '8px', lineHeight: '1.1' }}>
                UNIT COMPLETE!
              </h2>
              <p style={{ marginBottom: '24px', fontSize: '1.2rem', color: '#831843' }}>
                Azərişko is so incredibly proud of you, Bebekko! You just smashed <br/><b>{unitCompleteModal.title}</b>!
              </p>
              
              <div style={{ background: '#FEF08A', padding: '16px', borderRadius: '16px', marginBottom: '24px', border: '2px solid #EAB308' }}>
                <span style={{ fontSize: '1rem', color: '#CA8A04', fontWeight: 'bold' }}>Unit Treasure Unlocked!</span><br/>
                <strong style={{ color: '#A16207', fontSize: '1.8rem' }}>+500 Coins 🪙</strong>
              </div>

              <button 
                className="btn-primary" onClick={handleClaimUnitReward}
                style={{ width: '100%', fontSize: '1.3rem', padding: '16px', background: '#EAB308', color: '#854D0E', border: '3px solid white', boxShadow: 'var(--shadow-xl)' }}
              >
                Claim My Reward! 🪙
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
