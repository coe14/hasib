import type { DashboardDto } from "@hasib/shared";

export const demoDashboard: DashboardDto = {
  greeting: "", progress: { completedTasks: 1, totalTasks: 2, percentage: 50 },
  habits: [], goals: [], focusMinutes: 25, rewardsPoints: 25, recentSadaqah: []
};

export async function getDashboard(accessToken?: string): Promise<DashboardDto> {
  if (!accessToken) return demoDashboard;
  const response = await fetch("/api/dashboard", {
    headers: { Authorization: "Bearer " + accessToken }
  });
  if (!response.ok) throw new Error("Dashboard unavailable");
  return response.json();
}
