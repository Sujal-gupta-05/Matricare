/**
 * Wraps an async route/controller handler so any rejected promise is
 * forwarded to next(err) instead of crashing the process or requiring
 * a manual try/catch in every controller.
 *
 *   router.get("/home", wrapAsync(motherController.getHome));
 */
module.exports = function wrapAsync(fn) {
  return function (req, res, next) {
    fn(req, res, next).catch(next);
  };
};
