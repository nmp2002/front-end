import { Component } from '@angular/core';

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss']
})
export class HomepageComponent {
  modules = [
    { name: 'Discuss', icon: 'chat' },
    { name: 'Calendar', icon: 'event' },
    { name: 'To-do', icon: 'check' },
    { name: 'Members', icon: 'group' },
    { name: 'Knowledge', icon: 'book' },
    { name: 'Contacts', icon: 'user' },
    { name: 'CRM', icon: 'briefcase' },
    { name: 'Sales', icon: 'money' },
    { name: 'Inventory', icon: 'box' },
    { name: 'Project', icon: 'tasks' },
    // ... thêm các module khác
  ];
}
