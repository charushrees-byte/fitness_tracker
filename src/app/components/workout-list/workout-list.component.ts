import { Component, OnInit } from '@angular/core';
import { catchError, of } from 'rxjs';
import { WorkoutService } from '../../core/services/workout.service';
import { WorkoutPlan } from '../../models/workout.model';

@Component({
  selector: 'app-workout-list',
  templateUrl: './workout-list.component.html',
  styleUrls: ['./workout-list.component.scss']
})
export class WorkoutListComponent implements OnInit {
  workouts: WorkoutPlan[] = [];

  searchTerm = '';
  selectedCategory = 'all';
  selectedDifficulty = 'all';
  maxDuration = 90;

  isLoading = true;
  loadError = '';

  constructor(private readonly workoutService: WorkoutService) {}

  ngOnInit(): void {
    this.workoutService
      .getWorkouts()
      .pipe(
        catchError(() => {
          this.loadError = 'Could not load workouts from API. Ensure json-server is running.';
          return of([] as WorkoutPlan[]);
        })
      )
      .subscribe((data) => {
        this.workouts = data;
        this.isLoading = false;
      });
  }

  get categories(): string[] {
    return [...new Set(this.workouts.map((workout) => workout.category))].sort();
  }

  get difficulties(): string[] {
    return [...new Set(this.workouts.map((workout) => workout.difficulty))].sort();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedCategory = 'all';
    this.selectedDifficulty = 'all';
    this.maxDuration = 90;
  }
}
