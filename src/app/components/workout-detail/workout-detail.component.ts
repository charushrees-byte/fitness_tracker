import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { catchError, of } from 'rxjs';
import { WorkoutService } from '../../core/services/workout.service';
import { Exercise } from '../../models/exercise.model';
import { WorkoutPlan } from '../../models/workout.model';

@Component({
  selector: 'app-workout-detail',
  templateUrl: './workout-detail.component.html',
  styleUrls: ['./workout-detail.component.scss']
})
export class WorkoutDetailComponent implements OnInit {
  workout: WorkoutPlan | null = null;
  isLoading = true;
  loadError = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly workoutService: WorkoutService
  ) {}

  ngOnInit(): void {
    const workoutId = this.route.snapshot.paramMap.get('id');

    if (!workoutId) {
      this.loadError = 'Workout id is missing.';
      this.isLoading = false;
      return;
    }

    this.workoutService
      .getWorkout(workoutId)
      .pipe(
        catchError(() => {
          this.loadError = 'Could not load workout details. Ensure json-server is running.';
          return of(null);
        })
      )
      .subscribe((workout) => {
        this.workout = workout;
        this.isLoading = false;
      });
  }

  formatExercisePlan(exercise: Exercise): string {
    const details: string[] = [];

    if (exercise.sets && exercise.reps) {
      details.push(`${exercise.sets} sets × ${exercise.reps} reps`);
    }

    if (exercise.durationSec) {
      details.push(`${exercise.durationSec}s effort`);
    }

    if (exercise.restSec) {
      details.push(`${exercise.restSec}s rest`);
    }

    return details.join(' • ') || 'Flexible intensity';
  }
}
