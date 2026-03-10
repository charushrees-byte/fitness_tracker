import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { WorkoutPlan } from '../../models/workout.model';

@Injectable({ providedIn: 'root' })
export class WorkoutService {
  private readonly apiUrl = 'http://localhost:3000/workouts';

  constructor(private readonly http: HttpClient) {}

  getWorkouts(): Observable<WorkoutPlan[]> {
    return this.http.get<WorkoutPlan[]>(this.apiUrl);
  }

  getWorkout(id: string): Observable<WorkoutPlan> {
    return this.http.get<WorkoutPlan>(`${this.apiUrl}/${id}`);
  }
}
