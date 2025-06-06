import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ServicePopupService {
  private openPopupFn!: () => void;

  registerOpenPopup(fn: () => void) {
    this.openPopupFn = fn;
  }

  openPopup() {
    if (this.openPopupFn) {
      this.openPopupFn();
    }
  }
}
