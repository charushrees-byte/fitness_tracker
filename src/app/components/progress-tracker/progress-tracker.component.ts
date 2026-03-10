import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { ProgressService } from '../../core/services/progress.service';
import { WorkoutService } from '../../core/services/workout.service';
import { ProgressLog } from '../../models/progress-log.model';
import { WorkoutPlan } from '../../models/workout.model';

interface SessionView {
  id: string;
  workoutTitle: string;
  category: string;
  date: string;
  duration: number;
  caloriesBurned: number;
  perceivedEffort: number;
  notes?: string;
}

@Component({
  selector: 'app-progress-tracker',
  templateUrl: './progress-tracker.component.html',
  styleUrls: ['./progress-tracker.component.scss']
})
export class ProgressTrackerComponent implements OnInit {
  private readonly userId = '1';

  workouts: WorkoutPlan[] = [];
  logs: ProgressLog[] = [];
  sessions: SessionView[] = [];

  isLoading = true;
  isSaving = false;
  loadError = '';

  totalSessions = 0;
  totalCalories = 0;
  averageDuration = 0;
  averageEffort = 0;

  trackerForm = this.fb.nonNullable.group({
    workoutId: ['', Validators.required],
    date: [this.toDateKey(new Date()), Validators.required],
    duration: [35, [Validators.required, Validators.min(5), Validators.max(240)]],
    caloriesBurned: [250, [Validators.required, Validators.min(50), Validators.max(3000)]],
    perceivedEffort: [6, [Validators.required, Validators.min(1), Validators.max(10)]],
    notes: ['']
  });

  caloriesTrendData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Calories burned',
        fill: true,
        borderColor: '#127c74',
        backgroundColor: 'rgba(18, 124, 116, 0.18)',
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#ec6e2d'
      }
    ]
  };

  caloriesTrendOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#102326',
        displayColors: false
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#35545a' }
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(53, 84, 90, 0.14)' },
        ticks: { color: '#35545a', precision: 0 }
      }
    }
  };

  categoryBreakdownData: ChartConfiguration<'doughnut'>['data'] = {
    labels: [],
    datasets: [{ data: [], backgroundColor: ['#127c74', '#ff8a3c', '#1d363a', '#19a398', '#ffc287'] }]
  };

  categoryBreakdownOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 14, usePointStyle: true }
      }
    }
  };

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly progressService: ProgressService,
    private readonly workoutService: WorkoutService,
    private readonly snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    const preselectedWorkoutId = this.route.snapshot.queryParamMap.get('workoutId');
    this.loadTrackerData(preselectedWorkoutId ?? undefined);
  }

  submitLog(): void {
    if (this.trackerForm.invalid) {
      this.trackerForm.markAllAsTouched();
      return;
    }

    const formValue = this.trackerForm.getRawValue();
    const completedExercises = this.workouts.find((workout) => workout.id === formValue.workoutId)?.exercises.length ?? 0;

    const payload: ProgressLog = {
      userId: this.userId,
      workoutId: formValue.workoutId,
      date: formValue.date,
      duration: Number(formValue.duration),
      caloriesBurned: Number(formValue.caloriesBurned),
      perceivedEffort: Number(formValue.perceivedEffort),
      completedExercises,
      notes: formValue.notes.trim() || undefined
    };

    this.isSaving = true;
    this.progressService
      .logProgress(payload)
      .pipe(
        catchError(() => {
          this.snackBar.open('Could not save workout log. Check API connection.', 'Close', { duration: 3500 });
          return of(null);
        }),
        finalize(() => {
          this.isSaving = false;
        })
      )
      .subscribe((savedLog) => {
        if (!savedLog) {
          return;
        }

        this.logs = [savedLog, ...this.logs].sort((a, b) => this.toDate(b.date).getTime() - this.toDate(a.date).getTime());
        this.rebuildDashboard();

        const selectedWorkoutId = this.trackerForm.controls.workoutId.value;
        this.trackerForm.patchValue({
          workoutId: selectedWorkoutId,
          date: this.toDateKey(new Date()),
          duration: 35,
          caloriesBurned: 250,
          perceivedEffort: 6,
          notes: ''
        });

        this.snackBar.open('Workout session logged.', 'Close', { duration: 2500 });
      });
  }

  removeLog(logId: string): void {
    this.progressService
      .deleteProgress(logId)
      .pipe(
        catchError(() => {
          this.snackBar.open('Could not delete this session.', 'Close', { duration: 3000 });
          return of(undefined);
        })
      )
      .subscribe(() => {
        this.logs = this.logs.filter((log) => log.id !== logId);
        this.rebuildDashboard();
      });
  }

  private loadTrackerData(preselectedWorkoutId?: string): void {
    let hadError = false;

    forkJoin({
      workouts: this.workoutService.getWorkouts().pipe(
        catchError(() => {
          hadError = true;
          return of([] as WorkoutPlan[]);
        })
      ),
      logs: this.progressService.getProgress().pipe(
        catchError(() => {
          hadError = true;
          return of([] as ProgressLog[]);
        })
      )
    }).subscribe(({ workouts, logs }) => {
      this.workouts = workouts;
      this.logs = [...logs].sort((a, b) => this.toDate(b.date).getTime() - this.toDate(a.date).getTime());

      if (preselectedWorkoutId && workouts.some((workout) => workout.id === preselectedWorkoutId)) {
        this.trackerForm.patchValue({ workoutId: preselectedWorkoutId });
      }

      if (!this.trackerForm.controls.workoutId.value && workouts.length) {
        this.trackerForm.patchValue({ workoutId: workouts[0].id });
      }

      this.rebuildDashboard();
      this.loadError = hadError ? 'Some data could not be loaded. You can still log sessions.' : '';
      this.isLoading = false;
    });
  }

  private rebuildDashboard(): void {
    const workoutById = new Map(this.workouts.map((workout) => [workout.id, workout]));

    this.sessions = this.logs.map((log) => {
      const workout = workoutById.get(log.workoutId);
      return {
        id: log.id ?? `${log.workoutId}-${log.date}`,
        workoutTitle: workout?.title ?? 'Workout Session',
        category: workout?.category ?? 'Uncategorized',
        date: log.date,
        duration: log.duration,
        caloriesBurned: log.caloriesBurned,
        perceivedEffort: log.perceivedEffort ?? 0,
        notes: log.notes
      };
    });

    this.totalSessions = this.logs.length;
    this.totalCalories = this.logs.reduce((sum, log) => sum + log.caloriesBurned, 0);
    this.averageDuration = this.logs.length ? Math.round(this.logs.reduce((sum, log) => sum + log.duration, 0) / this.logs.length) : 0;
    this.averageEffort = this.logs.length
      ? Math.round((this.logs.reduce((sum, log) => sum + (log.perceivedEffort ?? 0), 0) / this.logs.length) * 10) / 10
      : 0;

    this.buildCharts();
  }

  private buildCharts(): void {
    const trendLogs = [...this.logs]
      .sort((a, b) => this.toDate(a.date).getTime() - this.toDate(b.date).getTime())
      .slice(-8);

    this.caloriesTrendData = {
      labels: trendLogs.map((log) => this.toDate(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
      datasets: [
        {
          data: trendLogs.map((log) => log.caloriesBurned),
          label: 'Calories burned',
          fill: true,
          borderColor: '#127c74',
          backgroundColor: 'rgba(18, 124, 116, 0.18)',
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#ec6e2d'
        }
      ]
    };

    const categoryCounts = new Map<string, number>();
    for (const session of this.sessions) {
      categoryCounts.set(session.category, (categoryCounts.get(session.category) ?? 0) + 1);
    }

    this.categoryBreakdownData = {
      labels: [...categoryCounts.keys()],
      datasets: [
        {
          data: [...categoryCounts.values()],
          backgroundColor: ['#127c74', '#ff8a3c', '#1d363a', '#19a398', '#ffc287', '#6fc3ba']
        }
      ]
    };
  }

  private toDate(value: string): Date {
    return new Date(`${value}T00:00:00`);
  }

  private toDateKey(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
