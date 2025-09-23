
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from "../_services/hvnhconst";
const httpOptions = {
  headers: new HttpHeaders({ 'Content-Type': 'application/json' })
};
const API_URL = API_PATH + '/users/';

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  constructor(private http: HttpClient) { }


    createUser(signupRequest: {
      username: string;
      password: string;
      roleId?: number;
      firstName?: string;
      lastName?: string;
      email?: string;
      tel?: string;
      note?: string;
    }): Observable<any> {
      // Tạo mới user
      return this.http.put<any>(
        API_URL + 'register',
        signupRequest,
        httpOptions
      );
    }

    updateUserInfo(signupRequest: {
      username: string;
      password: string;
      roleId?: number;
    }): Observable<any> {
      // Cập nhật user
      return this.http.put<any>(
        API_URL + 'register',
        signupRequest,
        httpOptions
      );
    }

    getAllUsersWithRoles(): Observable<any[]> {
    return this.http.get<any[]>(API_URL + 'all-with-role', httpOptions);
  }
}
