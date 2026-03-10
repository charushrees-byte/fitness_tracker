import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { WorkoutListComponent } from './components/workout-list/workout-list.component';
import { WorkoutDetailComponent } from './components/workout-detail/workout-detail.component';
import { ProgressTrackerComponent } from './components/progress-tracker/progress-tracker.component';
import { ProfileComponent } from './components/profile/profile.component';

const routes: Routes = [
  { path: 'dashboard', component: HomeComponent },
  { path: 'workouts', component: WorkoutListComponent },
  { path: 'workout/:id', component: WorkoutDetailComponent },
  { path: 'tracker', component: ProgressTrackerComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'home', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'progress', redirectTo: '/tracker', pathMatch: 'full' },
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: '/dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
