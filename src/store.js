import { create } from 'zustand'
import { persist } from 'zustand/middleware'
const JUMPSTART_COMPLETED_NODES = [
  "t1-u1-1", "t1-u1-2", "t1-u1-3",
  "t1-u2-1", "t1-u2-2", "t1-u2-3", "t1-u2-4", "t1-u2-5", "t1-u2-6", "t1-u2-7", "t1-u2-8", "t1-u2-9", "t1-u2-10", "t1-u2-11", "t1-u2-12", "t1-u2-13",
  "t1-u3-1", "t1-u3-2", "t1-u3-3", "t1-u3-4", "t1-u3-5", "t1-u3-6", "t1-u3-7", "t1-u3-8", "t1-u3-9", "t1-u3-10", "t1-u3-11",
  "t1-u4-1", "t1-u4-2", "t1-u4-3", "t1-u4-4", "t1-u4-5", "t1-u4-6", "t1-u4-7", "t1-u4-8",
  "t1-u5-1", "t1-u5-2", "t1-u5-3", "t1-u5-4", "t1-u5-5", "t1-u5-6", "t1-u5-7", "t1-u5-8", "t1-u5-9", "t1-u5-10",
  "t1-u6-1", "t1-u6-2", "t1-u6-3", "t1-u6-4", "t1-u6-5", "t1-u6-6"
];

const JUMPSTART_REWARDED_UNITS = ["t1-u1", "t1-u2", "t1-u3", "t1-u4", "t1-u5"];
const JUMPSTART_COINS = 5120;

export const useAppStore = create(
  persist(
    (set, get) => ({
      // User Profile
      coins: JUMPSTART_COINS,
      streak: 1,
      lastLogin: new Date().toISOString(),
      startDate: new Date().toISOString(),
      currentDayId: new Date().toDateString(),
      
      // Daily Engine Tracking
      todaysT1CompletedMinutes: 0,
      todaysT2Completed: 0,
      hasSkippedT2Today: false,
      skippedT2Tasks: [],
      sessionCompletedTasks: [],

      // Historical Tracking
      completedNodes: JUMPSTART_COMPLETED_NODES,
      rewardedUnits: JUMPSTART_REWARDED_UNITS,
      purchasedRewards: [],
      
      // Session tracking for cross-track bonus
      sessionTrack1Count: 0,
      sessionTrack2Count: 0,

      skipT2Task: (taskId) => set((state) => ({ 
        skippedT2Tasks: [...state.skippedT2Tasks, taskId],
        hasSkippedT2Today: true
      })),
      
      resetSessionCrossTrack: () => set({ sessionTrack1Count: 0, sessionTrack2Count: 0 }),
      
      checkStreak: () =>
        set((state) => {
          const shiftMs = 9 * 60 * 60 * 1000;
          const engineNow = new Date(Date.now() - shiftMs);
          const todayStr = engineNow.toDateString();
          const lastStr = new Date(new Date(state.lastLogin).getTime() - shiftMs).toDateString();
          
          if (todayStr !== lastStr) {
            const engineYesterday = new Date(engineNow);
            engineYesterday.setDate(engineYesterday.getDate() - 1);
            if (lastStr === engineYesterday.toDateString()) {
              // Consecutive login
              return { streak: state.streak + 1, lastLogin: new Date().toISOString(), todaysT1CompletedMinutes: 0, todaysT2Completed: 0, hasSkippedT2Today: false, sessionCompletedTasks: [], currentDayId: todayStr };
            } else {
              // Streak broken
              return { streak: 1, lastLogin: new Date().toISOString(), todaysT1CompletedMinutes: 0, todaysT2Completed: 0, hasSkippedT2Today: false, sessionCompletedTasks: [], currentDayId: todayStr };
            }
          }
          return state; // Same calendar day
        }),

      claimUnitReward: (unitId, amount) =>
        set((state) => {
          if (!state.rewardedUnits.includes(unitId)) {
            return {
              rewardedUnits: [...state.rewardedUnits, unitId],
              coins: state.coins + amount
            }
          }
          return state
        }),

      revokeUnitReward: (unitId, amount) =>
        set((state) => {
          if (state.rewardedUnits.includes(unitId)) {
            return {
              rewardedUnits: state.rewardedUnits.filter(id => id !== unitId),
              coins: Math.max(0, state.coins - amount)
            }
          }
          return state
        }),

      addCoins: (amount) => set((state) => ({ coins: state.coins + amount })),

      spendCoins: (amount, rewardId) =>
        set((state) => {
          if (state.coins >= amount) {
            return {
              coins: state.coins - amount,
              purchasedRewards: [...state.purchasedRewards, rewardId]
            }
          }
          return state
        }),

      completeNode: (nodeId, earnedCoins, trackNum, minutes = 0) =>
        set((state) => {
          if (!state.completedNodes.includes(nodeId)) {
            return {
              completedNodes: [...state.completedNodes, nodeId],
              sessionCompletedTasks: [...(state.sessionCompletedTasks || []), nodeId],
              coins: state.coins + earnedCoins,
              sessionTrack1Count: trackNum === 1 ? state.sessionTrack1Count + 1 : state.sessionTrack1Count,
              sessionTrack2Count: trackNum === 2 ? state.sessionTrack2Count + 1 : state.sessionTrack2Count,
              todaysT1CompletedMinutes: trackNum === 1 ? state.todaysT1CompletedMinutes + minutes : state.todaysT1CompletedMinutes,
              todaysT2Completed: trackNum === 2 ? state.todaysT2Completed + 1 : state.todaysT2Completed,
              skippedT2Tasks: state.skippedT2Tasks.filter(id => id !== nodeId) // un-skip if they completed it anyway!
            }
          }
          return state
        }),

      undoNode: (nodeId, earnedCoins, trackNum, minutes = 0) =>
        set((state) => {
          if (state.completedNodes.includes(nodeId)) {
            return {
              completedNodes: state.completedNodes.filter(id => id !== nodeId),
              sessionCompletedTasks: (state.sessionCompletedTasks || []).filter(id => id !== nodeId),
              coins: Math.max(0, state.coins - earnedCoins),
              todaysT1CompletedMinutes: trackNum === 1 ? Math.max(0, state.todaysT1CompletedMinutes - minutes) : state.todaysT1CompletedMinutes,
              todaysT2Completed: trackNum === 2 ? Math.max(0, state.todaysT2Completed - 1) : state.todaysT2Completed
            }
          }
          return state
        }),
    }),
    {
      name: 'bebekko-app-storage-jumpstart',
    }
  )
)
