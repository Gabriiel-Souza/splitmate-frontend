import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { CreateTable } from './pages/create-table/create-table';
import { TableDetails } from './pages/table-details/table-details';
import { AddItem } from './pages/add-item/add-item';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'new-table', component: CreateTable },
  { path: 'table/:code', component: TableDetails },
  { path: 'table/:code/add-item', component: AddItem },
  { path: '**', redirectTo: '' },
];