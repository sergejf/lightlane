import type { Deps, Route } from './app';
import { mineRoutes } from './mine';
import { playerRoutes } from './players';
import { resultRoutes } from './results';
import { statsRoutes } from './stats';
import { trackRoutes } from './tracks';
import { voteRoutes } from './votes';

/** Every route of the API. */
export const routes = (d: Deps): Route[] => [...playerRoutes(d), ...trackRoutes(d), ...resultRoutes(d), ...mineRoutes(d), ...voteRoutes(d), ...statsRoutes(d)];
