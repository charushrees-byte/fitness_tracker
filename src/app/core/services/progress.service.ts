import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProgressLog } from '../../models/progress-log.model';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly apiUrl = 'http://localhost:3000/progress';

  constructor(private readonly http: HttpClient) {}

  getProgress(): Observable<ProgressLog[]> {
    return this.http.get<ProgressLog[]>(this.apiUrl);
  }

  logProgress(log: ProgressLog): Observable<ProgressLog> {
    return this.http.post<ProgressLog>(this.apiUrl, log);
  }

  deleteProgress(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
