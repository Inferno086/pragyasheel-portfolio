import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
}