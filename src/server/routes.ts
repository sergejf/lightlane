import type { Deps, Route } from './app';
import { playerRoutes } from './players';
import { trackRoutes } from './tracks';

/** Every route of the API. */
export const routes = (d: Deps): Route[] => [...playerRoutes(d), ...trackRoutes(d)];
