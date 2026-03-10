import { Pipe, PipeTransform } from '@angular/core';
import { WorkoutPlan } from '../models/workout.model';

@Pipe({ name: 'workoutFilter' })
export class WorkoutFilterPipe implements PipeTransform {
  transform(
    workouts: WorkoutPlan[] | null,
    searchTerm = '',
    category = 'all',
    difficulty = 'all',
    maxDuration = 180
  ): WorkoutPlan[] {
    if (!workouts?.length) {
      return [];
    }

    const normalizedSearch = searchTerm.trim().toLowerCase();

    return workouts.filter((workout) => {
      const matchesSearch =
        !normalizedSearch ||
        workout.title.toLowerCase().includes(normalizedSearch) ||
        workout.description.toLowerCase().includes(normalizedSearch);
      const matchesCategory = category === 'all' || workout.category === category;
      const matchesDifficulty = difficulty === 'all' || workout.difficulty === difficulty;
      const withinDuration = workout.duration <= maxDuration;

      return matchesSearch && matchesCategory && matchesDifficulty && withinDuration;
    });
  }
}
