import authenticate from "./authenticate.js";

/**
 * Like authenticate, but never blocks the request: a guest (or an expired
 * token) simply continues without req.user. Used on public reads that show
 * a little more to signed-in accounts.
 */
export default function optionalAuth(req, res, next) {
  authenticate(req, res, (err) => {
    if (err) req.user = undefined;
    next();
  }).catch(() => next());
}
