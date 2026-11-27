import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <div class="app-shell">
      <div class="page-stage">
        <router-outlet />
      </div>
    </div>
  `,
})
export class App {}