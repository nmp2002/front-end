import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { API_PATH } from "./hvnhconst";
import { Observable } from "rxjs";
import { TblPackages } from "../model/tblPackages";
import { TblGuestPackage } from "../model/TblGuestPackage";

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
export class PackagesService {
  private baseURL = API_PATH + '/packages/';

  constructor(private http: HttpClient) { }
  getPackages(): Observable<TblPackages[]> {
    return this.http.get<TblPackages[]>(this.baseURL + 'getPackages', httpOptions);
  }
  saveGuestPackage(guestPackage: TblGuestPackage): Observable<any> {
      return this.http.put<any>(
        this.baseURL + 'save',
        guestPackage,
        httpOptions
      );
    }
}
