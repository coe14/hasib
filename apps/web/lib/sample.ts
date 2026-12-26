import type { DashboardDto, Locale } from "@hasib/shared";
import { demoDashboard } from "./api.js";
import { copy } from "./copy.js";

export function sample(locale: Locale): DashboardDto {
  return {
    ...demoDashboard,
    goals: [{ id: "read", title: copy(locale, "sampleGoal"), progress: 50,
      status: "ACTIVE", description: null, dueDate: null }],
    tasks: [
      { id: "book", goalId: "read", title: copy(locale, "sampleTask"), status: "DONE", canUndo: false },
      { id: "chapter", goalId: "read", title: copy(locale, "sampleTaskTwo"), status: "TODO", canUndo: false }
    ],
    habits: [{ name: copy(locale, "sampleHabit"), completedToday: false, streak: 0 }]
  };
}
