import './style.css';
import { App } from './app';
import { GameController } from './controller';

const app = new App(document.querySelector<HTMLDivElement>('#app')!);
new GameController(app).start();
