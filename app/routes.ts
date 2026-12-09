import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("songs/:slug", "routes/song.tsx"),
] satisfies RouteConfig;
