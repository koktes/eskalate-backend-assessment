# Bruno Endpoints

Import `bruno/` as the collection.

- `bruno.json` is the collection root.
- `auth/` has the auth requests.
- `articles/` has article CRUD/feed requests.
- `analytics/` has manual aggregation trigger.
- `dashboard/` has author performance requests.
- `environments/local.bru` is the local environment.

Suggested order:
1. `auth/01-health.bru`
2. `auth/02-signup-author.bru`
3. `auth/04-login.bru` (stores `accessToken` automatically)
5. `articles/01-create-article.bru`
6. copy `Object.Id` into `articleId`
7. run remaining `articles/*` requests
8. `analytics/01-aggregate-now.bru`
9. `dashboard/01-get-author-dashboard.bru`
