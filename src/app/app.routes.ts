import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { CreateTable } from './pages/create-table/create-table';
import { TableDetails } from './pages/table-details/table-details';
import { AddItem } from './pages/add-item/add-item';
import { SavedItems } from './pages/saved-items/saved-items';
import { Summary } from './pages/summary/summary';
import { MyReceipt } from './pages/my-receipt/my-receipt';
import { Profile } from './pages/profile/profile';

export const routes: Routes = [
  { path: '', component: Home, data: { depth: 1 } },
  { path: 'profile', component: Profile, data: { depth: 2 } },
  { path: 'new-table', component: CreateTable, data: { depth: 2 } },
  { path: 'table/:code', component: TableDetails, data: { depth: 3 } },
  { path: 'table/:code/add-item', component: AddItem, data: { depth: 4 } },
  { path: 'table/:code/saved-items', component: SavedItems, data: { depth: 5 } },
  { path: 'table/:code/my-receipt', component: MyReceipt, data: { depth: 4 } },
  { path: 'table/:code/summary', component: Summary, data: { depth: 5 } },
  { path: '**', redirectTo: '' },
];