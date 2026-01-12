import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { TblResItem } from '../model/TblResItem';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'Access-Control-Allow-Origin': '*',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class ResItemService {
  private baseURL = API_PATH + '/resItem/';

  constructor(private http: HttpClient) {}

  getResItemTypeKind(): Observable<TblResItem[]> {
    return this.http.get<TblResItem[]>(
      this.baseURL + 'getResitemTypeKind',
      httpOptions
    );
  }

  getResitemType(): Observable<any[]> {
    return this.http.get<any[]>(
      this.baseURL + 'getResitemType',
      httpOptions
    );
  }
}
