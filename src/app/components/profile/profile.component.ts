import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, of } from 'rxjs';
import { UserService } from '../../core/services/user.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  private readonly userId = '1';

  isLoading = true;
  isSaving = false;
  loadError = '';

  profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    age: [27, [Validators.required, Validators.min(12), Validators.max(90)]],
    heightCm: [165, [Validators.required, Validators.min(120), Validators.max(240)]],
    weight: [62, [Validators.required, Validators.min(35), Validators.max(240)]],
    targetWeight: [58, [Validators.required, Validators.min(35), Validators.max(240)]],
    fitnessGoal: ['', [Validators.required, Validators.maxLength(140)]],
    weeklyWorkoutTarget: [4, [Validators.required, Validators.min(1), Validators.max(14)]],
    dailyCalorieTarget: [2100, [Validators.required, Validators.min(1200), Validators.max(5000)]]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly userService: UserService,
    private readonly snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.userService
      .getUser(this.userId)
      .pipe(
        catchError(() => {
          this.loadError = 'Could not fetch profile from API. Using defaults.';
          return of(this.getFallbackUser());
        })
      )
      .subscribe((user) => {
        this.profileForm.patchValue(user);
        this.isLoading = false;
      });
  }

  get bmi(): number {
    const heightMeters = this.profileForm.controls.heightCm.value / 100;
    if (!heightMeters) {
      return 0;
    }
    return Math.round((this.profileForm.controls.weight.value / (heightMeters * heightMeters)) * 10) / 10;
  }

  get weightGap(): number {
    return Math.round((this.profileForm.controls.weight.value - this.profileForm.controls.targetWeight.value) * 10) / 10;
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const value = this.profileForm.getRawValue();

    const payload: User = {
      id: this.userId,
      name: value.name,
      age: Number(value.age),
      heightCm: Number(value.heightCm),
      weight: Number(value.weight),
      targetWeight: Number(value.targetWeight),
      fitnessGoal: value.fitnessGoal,
      weeklyWorkoutTarget: Number(value.weeklyWorkoutTarget),
      dailyCalorieTarget: Number(value.dailyCalorieTarget)
    };

    this.userService
      .updateUser(this.userId, payload)
      .pipe(
        catchError(() => {
          this.snackBar.open('Could not save profile. Check API connection.', 'Close', { duration: 3500 });
          this.isSaving = false;
          return of(null);
        })
      )
      .subscribe((saved) => {
        if (!saved) {
          return;
        }

        this.isSaving = false;
        this.snackBar.open('Profile saved successfully.', 'Close', { duration: 2500 });
      });
  }

  private getFallbackUser(): User {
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
