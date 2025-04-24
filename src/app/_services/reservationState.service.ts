import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ReservationStateService {
  private state = new BehaviorSubject<any>(null);
  state$ = this.state.asObservable();

  setState(data: any): void {
    this.state.next(data);
  }

  getState(): any {
    return this.state.getValue();
  }
}
