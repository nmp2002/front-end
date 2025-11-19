import { Injectable } from '@angular/core';
import { DayPilot } from '@daypilot/daypilot-lite-angular';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable()
export class DataService {
  resources: DayPilot.ResourceData[] = [
    {
      name: 'Utilization',
      id: 'summary',
      frozen: 'top',
      cellsAutoUpdated: true,
    },
    {
      name: 'Group A',
      id: 'GA',
      expanded: true,
      children: [
        { name: 'Resource 1', id: 'R1', capacity: 10 },
        { name: 'Resource 2', id: 'R2', capacity: 30 },
        { name: 'Resource 3', id: 'R3', capacity: 20 },
        { name: 'Resource 4', id: 'R4', capacity: 40 },
        // Thêm dữ liệu cho 300+ resource
        ...Array.from({ length: 300 }, (_, index) => ({
          name: `Resource ${index + 5}`,
          id: `R${index + 5}`,
          capacity: Math.floor(Math.random() * 50) + 10, // capacity ngẫu nhiên từ 10 đến 50
        })),
      ],
    },
    {
      name: 'Group B',
      id: 'GB',
      expanded: true,
      children: [
        { name: 'Resource 5', id: 'R5', capacity: 20 },
        { name: 'Resource 6', id: 'R6', capacity: 40 },
        { name: 'Resource 7', id: 'R7', capacity: 20 },
        { name: 'Resource 8', id: 'R8', capacity: 40 },
        // Thêm dữ liệu cho 100+ resource
        ...Array.from({ length: 100 }, (_, index) => ({
          name: `Resource ${index + 9}`,
          id: `R${index + 9}`,
          capacity: Math.floor(Math.random() * 50) + 10, // capacity ngẫu nhiên từ 10 đến 50
        })),
      ],
    },
  ];

  events: ExtendedEventData[] = [
    {
      id: '1',
      resource: 'R1',
      start: new DayPilot.Date(new Date()),
      end: new DayPilot.Date(new Date()).addDays(4),
      text: 'Scheduler Event 1',
      color: '#f1c232',
    },
    {
      id: '2',
      resource: 'R2',
      start: new DayPilot.Date(new Date()).addDays(2),
      end: new DayPilot.Date(new Date()).addDays(6),
      text: 'Scheduler Event 2',
      color: '#6aa84f',
    },
    {
      id: '3',
      resource: 'R3',
      start: new DayPilot.Date(new Date()),
      end: new DayPilot.Date(new Date()).addDays(2),
      text: 'Scheduler Event 3',
      color: '#e69138',
    },
  ];

  constructor(private http: HttpClient) {}

  getEvents(from: DayPilot.Date, to: DayPilot.Date): Observable<any[]> {
    // simulating an HTTP request
    return new Observable((observer) => {
      setTimeout(() => {
        observer.next(this.events);
      }, 200);
    });

    // return this.http.get("/api/events?from=" + from.toString() + "&to=" + to.toString());
  }

  getResources(): Observable<any[]> {
    // simulating an HTTP request
    return new Observable((observer) => {
      setTimeout(() => {
        observer.next(this.resources);
      }, 200);
    });

    // return this.http.get("/api/resources");
  }
}

export interface ExtendedEventData extends DayPilot.EventData {
  color: string;
}
