import { Exercise } from './exercise.model';

export type WorkoutCategory = 'Strength' | 'Cardio' | 'Mobility' | 'Core' | 'Recovery' | 'HIIT';
export type WorkoutDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface WorkoutPlan {
  id: string;
  title: string;
  category: WorkoutCategory | string;
  difficulty: WorkoutDifficulty | string;
  duration: number;
  caloriesPerSession: number;
  description: string;
  equipment: string[];
  exercises: Exercise[];
}
