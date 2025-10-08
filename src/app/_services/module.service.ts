import { HttpClient, HttpHeaders } from "@angular/common/http";
import { API_PATH } from "./hvnhconst";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { TblModules } from "../model/TblModules";
import { TblForms } from "../model/tblForms";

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
export class ModuleService {
  private baseURL = API_PATH + '/module/';

  constructor(private http: HttpClient) { }
  // Lấy tất cả modules
  getAllModules(): Observable<TblModules[]> {
    return this.http.get<TblModules[]>(this.baseURL + 'all', httpOptions);
  }
  getFormByModuleId(moduleId: number): Observable<TblForms> {
    return this.http.get<TblForms>(
      this.baseURL + 'getForms?moduleId=' + moduleId,
      httpOptions
    );
  }
    // Cập nhật vai trò module
    // Accept text/plain or empty body without JSON parse error
    updateModuleRoles(moduleRoles: any[]): Observable<any> {
      const opts: any = { ...httpOptions, responseType: 'text' as 'json' };
      return this.http.put(
        this.baseURL + 'updateModuleRoles',
        moduleRoles,
        opts
      );
    }
}
