import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SystemSetupComponent } from './setup/setup.component';
const routes: Routes = [
  {
    path: '',
    data: {
      title: $localize`System Setup`,
    },
    children: [
      {
        path: '',
        component: SystemSetupComponent,
      },

     
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SystemRoutingModule { }