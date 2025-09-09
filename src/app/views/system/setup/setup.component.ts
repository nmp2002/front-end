
import {
  Component,
  Inject,
  OnInit,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';


@Component({
  selector: 'system-setup',
  templateUrl: './setup.component.html',
  styleUrls: ['./setup.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class SystemSetupComponent implements OnInit {
  ngOnInit(): void {
    // Initialization logic here
  }
}
