import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from "../_services/hvnhconst";
import { TblRooms } from '../model/tblRooms';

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
export class RoomsService{
    
  private baseURL = API_PATH + '/rooms/';

    constructor(private http: HttpClient) { }
      // Lấy danh sách thành phố
  getRooms(): Observable<TblRooms[]> {
    return this.http.get<TblRooms[]>(this.baseURL + 'getRooms', httpOptions);
   
  }
}