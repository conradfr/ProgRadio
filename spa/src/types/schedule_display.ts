// Geometry of a program in the grid, in pixels from the start of the day (scheduleStore.scheduleDisplay).
// Fixed until the next schedule: kept out of reactivity (markRaw).
export interface ScheduleDisplay {
  left: number
  width: number
}
