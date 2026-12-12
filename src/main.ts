import { parseParams } from './params';
import { startApp } from './shell';
import { TRACKS } from './tracks/index';
import './ui/ui.css';

startApp(document.querySelector<HTMLCanvasElement>('#game')!, document.querySelector<HTMLElement>('#ui')!, parseParams(location.search, TRACKS.length));
