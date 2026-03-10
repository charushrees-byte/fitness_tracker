import { Component, OnInit } from '@angular/core';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { catchError, forkJoin, of } from 'rxjs';
import { ProgressLog } from '../../models/progress-log.model';
import { User } from '../../models/user.model';
import { WorkoutPlan } from '../../models/workout.model';
import { ProgressService } from '../../core/services/progress.service';
import { UserService } from '../../core/services/user.service';
import { WorkoutService } from '../../core/services/workout.service';

interface DashboardMetric {
  label: string;
  value: string;
  hint: string;
  icon: string;
}

interface RecentSession {
  id: string;
  workoutTitle: string;
  date: string;
  duration: number;
  caloriesBurned: number;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  private readonly userId = '1';

  isLoading = true;
  loadError = '';

  user: User | null = null;
  workouts: WorkoutPlan[] = [];
  logs: ProgressLog[] = [];

  metrics: DashboardMetric[] = [];
  recentSessions: RecentSession[] = [];
  recommendedWorkouts: WorkoutPlan[] = [];

  weeklyCompletionPercent = 0;
  weeklyCompletionLabel = '0 / 0 sessions';

  weeklyChartData: ChartConfiguration<'bar'>['data'] = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Minutes trained',
        backgroundColor: '#19a398',
        borderRadius: 10,
        maxBarThickness: 28
      }
    ]
  };

  weeklyChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#102326',
        displayColors: false,
        padding: 10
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

  constructor(
    private readonly userService: UserService,
    private readonly workoutService: WorkoutService,
    private readonly progressService: ProgressService
  ) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  private loadDashboard(): void {
    let hadError = false;

    forkJoin({
      user: this.userService.getUser(this.userId).pipe(
        catchError(() => {
          hadError = true;
          return of(this.buildFallbackUser());
        })
      ),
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
    }).subscribe(({ user, workouts, logs }) => {
      this.user = user;
      this.workouts = workouts;
      this.logs = [...logs].sort((a, b) => this.toDate(b.date).getTime() - this.toDate(a.date).getTime());

      this.metrics = this.buildMetrics();
      this.recentSessions = this.buildRecentSessions();
      this.recommendedWorkouts = this.buildRecommendations();
      this.updateWeeklyProgress();
      this.buildWeeklyChart();

      this.loadError = hadError ? 'Some live data could not be loaded. Showing available data.' : '';
      this.isLoading = false;
    });
  }

  private buildMetrics(): DashboardMetric[] {
    const weeklyLogs = this.getCurrentWeekLogs();
    const weeklyCalories = weeklyLogs.reduce((sum, log) => sum + log.caloriesBurned, 0);
    const averageDuration = weeklyLogs.length
      ? Math.round(weeklyLogs.reduce((sum, log) => sum + log.duration, 0) / weeklyLogs.length)
      : 0;
    const streak = this.calculateStreak();

    return [
      {
        label: 'Workouts This Week',
        value: String(weeklyLogs.length),
        hint: `Target: ${this.user?.weeklyWorkoutTarget ?? 0}`,
        icon: 'fitness_center'
      },
      {
        label: 'Calories Burned',
        value: `${weeklyCalories}`,
        hint: 'From logged sessions',
        icon: 'local_fire_department'
      },
      {
        label: 'Average Duration',
        value: `${averageDuration} min`,
        hint: 'Per session this week',
        icon: 'timer'
      },
      {
        label: 'Current Streak',
        value: `${streak} day${streak === 1 ? '' : 's'}`,
        hint: 'Consecutive active days',
        icon: 'bolt'
      }
    ];
  }

  private buildRecentSessions(): RecentSession[] {
    const workoutById = new Map(this.workouts.map((workout) => [workout.id, workout]));

    return this.logs.slice(0, 5).map((log) => ({
      id: log.id ?? `${log.workoutId}-${log.date}`,
      workoutTitle: workoutById.get(log.workoutId)?.title ?? 'Workout Session',
      date: log.date,
      duration: log.duration,
      caloriesBurned: log.caloriesBurned
    }));
  }

  private buildRecommendations(): WorkoutPlan[] {
    if (!this.workouts.length) {
      return [];
    }

    const goal = this.user?.fitnessGoal.toLowerCase() ?? '';

    let preferredCategories: string[] = [];
    if (goal.includes('muscle') || goal.includes('strength')) {
      preferredCategories = ['Strength', 'Core'];
    } else if (goal.includes('fat') || goal.includes('weight')) {
      preferredCategories = ['Cardio', 'HIIT'];
    } else if (goal.includes('mobility') || goal.includes('flex')) {
      preferredCategories = ['Mobility', 'Recovery'];
    }

    const prioritized = preferredCategories.length
      ? this.workouts.filter((workout) => preferredCategories.includes(workout.category))
      : [...this.workouts];

    return (prioritized.length ? prioritized : this.workouts).slice(0, 3);
  }

  private updateWeeklyProgress(): void {
    const weeklyLogs = this.getCurrentWeekLogs();
    const target = this.user?.weeklyWorkoutTarget ?? 0;

    this.weeklyCompletionLabel = `${weeklyLogs.length} / ${target} sessions`;
    this.weeklyCompletionPercent = target > 0 ? Math.min(100, Math.round((weeklyLogs.length / target) * 100)) : 0;
  }

  private buildWeeklyChart(): void {
    const labels: string[] = [];
    const dateKeys: string[] = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
      dateKeys.push(this.toDateKey(date));
    }

    const minutesByDay = new Map(dateKeys.map((key) => [key, 0]));

    for (const log of this.logs) {
      const key = log.date;
      if (minutesByDay.has(key)) {
        const current = minutesByDay.get(key) ?? 0;
        minutesByDay.set(key, current + log.duration);
      }
    }

    this.weeklyChartData = {
      labels,
      datasets: [
        {
          data: dateKeys.map((key) => minutesByDay.get(key) ?? 0),
          label: 'Minutes trained',
          backgroundColor: ['#19a398', '#1ca8a0', '#23b0a8', '#27b5ad', '#2cbcb3', '#30c4ba', '#37ccc2'],
          borderRadius: 10,
          maxBarThickness: 28
        }
      ]
    };
  }

  private getCurrentWeekLogs(): ProgressLog[] {
    const now = new Date();
    const start = this.getWeekStart(now);

    return this.logs.filter((log) => this.toDate(log.date) >= start);
  }

  private calculateStreak(): number {
    const uniqueDates = [...new Set(this.logs.map((log) => log.date))].sort(
      (a, b) => this.toDate(b).getTime() - this.toDate(a).getTime()
    );

    if (!uniqueDates.length) {
      return 0;
    }

    let streak = 1;
    for (let index = 1; index < uniqueDates.length; index += 1) {
      const previousDate = this.toDate(uniqueDates[index - 1]);
      const currentDate = this.toDate(uniqueDates[index]);
      const diffInDays = Math.round((previousDate.getTime() - currentDate.getTime()) / (24 * 60 * 60 * 1000));

      if (diffInDays === 1) {
        streak += 1;
      } else if (diffInDays > 1) {
        break;
      }
    }

    return streak;
  }

  private getWeekStart(date: Date): Date {
    const weekStart = new Date(date);
    const day = (weekStart.getDay() + 6) % 7;
    weekStart.setDate(weekStart.getDate() - day);
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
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

  private buildFallbackUser(): User {
    return {
      id: '1',
      name: 'Charushree',
      age: 27,
      heightCm: 165,
      weight: 62,
      targetWeight: 58,
      fitnessGoal: 'Build strength, improve mobility, and stay consistent',
      weeklyWorkoutTarget: 4,
      dailyCalorieTarget: 2100
    };
  }
}
