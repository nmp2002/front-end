import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TblRole } from "../model/tblRole";
import { API_PATH } from "../_services/hvnhconst";
import { TblRoles } from '../model/TblRoles';
const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    "Access-Control-Allow-Origin": "*"

  })
};
@Injectable({
  providedIn: 'root'
})
export class TblRolesService {
  private baseURL = API_PATH + '/roles/';
  constructor(private http: HttpClient) { }

  findAll(): Observable<TblRoles[]> {
    return this.http.get<TblRoles[]>(this.baseURL + 'all', httpOptions);
  }
  findAllWithModule(): Observable<any[]> {
    return this.http.get<any[]>(this.baseURL + 'allModuleRole', httpOptions);
  }
}
