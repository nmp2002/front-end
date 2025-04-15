import { Injectable } from '@angular/core';

export class Priority {
  text: string;

  id: number;

  color: string;
}

export class Resource {
  text: string;

  id: number;

  color: string;
}

export class Appointment {
  text: string;

  ownerId: number[];

  priority: number;

  startDate: Date;

  endDate: Date;
}

const prioritiesData: Priority[] = [
  {
    text: 'Low Priority',
    id: 1,
    color: '#1e90ff',
  }, {
    text: 'High Priority',
    id: 2,
    color: '#ff9747',
  },
];

const resourcesData: Resource[] = [
  {
    text: 'Samantha Bright',
    id: 1,
    color: '#cb6bb2',
  }, {
    text: 'John Heart',
    id: 2,
    color: '#56ca85',
  }, {
    text: 'Todd Hoffman',
    id: 3,
    color: '#1e90ff',
  }, {
    text: 'Sandra Johnson',
    id: 4,
    color: '#ff9747',
  },
];

const appointments: Appointment[] = [{
  text: 'Google AdWords Strategy',
  ownerId: [2],
  startDate: new Date('2021-02-01T16:00:00.000Z'),
  endDate: new Date('2021-02-01T17:30:00.000Z'),
  priority: 1,
}, {
  text: 'New Brochures',
  ownerId: [1],
  startDate: new Date('2021-02-01T18:30:00.000Z'),
  endDate: new Date('2021-02-01T21:15:00.000Z'),
  priority: 2,
}, {
  text: 'Brochure Design Review',
  ownerId: [4],
  startDate: new Date('2021-02-01T20:15:00.000Z'),
  endDate: new Date('2021-02-01T23:15:00.000Z'),
  priority: 1,
}, {
  text: 'Send 2 Remotes for Giveaways',
  ownerId: [3],
  startDate: new Date('2021-02-24T16:30:00.000Z'),
  endDate: new Date('2021-02-24T18:45:00.000Z'),
  priority: 1,
}, {
  text: 'Discuss Product Giveaways with Management',
  ownerId: [1],
  startDate: new Date('2021-02-24T19:15:00.000Z'),
  endDate: new Date('2021-02-24T23:45:00.000Z'),
  priority: 2,
}, {
  text: 'Replace Desktops on the 3rd Floor',
  ownerId: [2],
  startDate: new Date('2021-02-25T16:30:00.000Z'),
  endDate: new Date('2021-02-25T17:45:00.000Z'),
  priority: 1,
}, {
  text: 'Update Database with New Leads',
  ownerId: [3],
  startDate: new Date('2021-02-25T19:00:00.000Z'),
  endDate: new Date('2021-02-25T21:15:00.000Z'),
  priority: 2,
}, {
  text: 'Mail New Leads for Follow Up',
  ownerId: [1],
  startDate: new Date('2021-02-25T21:45:00.000Z'),
  endDate: new Date('2021-02-25T22:30:00.000Z'),
  priority: 2,
}, {
  text: 'Send Territory Sales Breakdown',
  ownerId: [2],
  startDate: new Date('2021-02-26T01:00:00.000Z'),
  endDate: new Date('2021-02-26T03:00:00.000Z'),
  priority: 1,
}, {
  text: 'Territory Sales Breakdown Report',
  ownerId: [1],
  startDate: new Date('2021-02-26T15:45:00.000Z'),
  endDate: new Date('2021-02-26T16:45:00.000Z'),
  priority: 1,
}, {
  text: 'Report on the State of Engineering Dept',
  ownerId: [3],
  startDate: new Date('2021-02-26T21:45:00.000Z'),
  endDate: new Date('2021-02-26T22:30:00.000Z'),
  priority: 2,
}, {
  text: 'Staff Productivity Report',
  ownerId: [4],
  startDate: new Date('2021-02-26T23:15:00.000Z'),
  endDate: new Date('2021-02-27T02:30:00.000Z'),
  priority: 2,
}];

@Injectable()
export class Service {
  getAppointments() {
    return appointments;
  }

  getPriorities() {
    return prioritiesData;
  }

  getResources() {
    return resourcesData;
  }
}