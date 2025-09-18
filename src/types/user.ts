export interface UserAddress {
  city: string;
  state: string;
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  age: number;
  image: string;
  address: UserAddress;
}

export interface UsersResponse {
  users: User[];
  total: number;
  skip: number;
  limit: number;
}

