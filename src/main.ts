import './style.css';
import { App } from './app';
import { sfx } from './audio';
import { GameController } from './controller';

const app = new App(document.querySelector<HTMLDivElement>('#app')!);
new GameController(app).start();
void sfx.loadPack(`${import.meta.env.BASE_URL}se.pack`);
