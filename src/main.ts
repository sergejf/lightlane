import { parseParams } from './params';
import { startApp } from './shell';
import { guardSmallScreen } from './smallScreen';
import { TRACKS } from './tracks/index';
import './ui/ui.css';

// nothing of the game starts (no 3D, no sound, no request) on a screen too small to play on, until the visitor says so
guardSmallScreen(window, document.body, () => startApp(document.querySelector<HTMLCanvasElement>('#game')!, document.querySelector<HTMLElement>('#ui')!, parseParams(location.search, TRACKS.length)));
