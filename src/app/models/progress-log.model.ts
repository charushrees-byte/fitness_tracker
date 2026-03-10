export interface ProgressLog {
  id?: string;
  userId: string;
  workoutId: string;
  date: string;
  caloriesBurned: number;
  duration: number;
  perceivedEffort?: number;
  completedExercises?: number;
  notes?: string;
}
