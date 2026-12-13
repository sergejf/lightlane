import type { Deps, Route } from './app';
import { playerRoutes } from './players';
import { resultRoutes } from './results';
import { trackRoutes } from './tracks';

/** Every route of the API. */
export const routes = (d: Deps): Route[] => [...playerRoutes(d), ...trackRoutes(d), ...resultRoutes(d)];
