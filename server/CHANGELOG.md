# Server changelog

## [1.7.0] - 2026-

### Added

- Added sleep streaks system
- Streak achievement type
- Added a statistics system with several metrics.
- Added components for email templates and email sending.
- Added Two-Factor Authentication (2FA) system with TOTP and backup codes.
- Added a blacklist system for sessions and tokens.

### Changed

- Refactored email templates to use a new system with components.
- Added updating product card after editing a item.
- Added updating `isShowInStore` after editing a collection, for every item in this collection.

### Fixed

- Fixed a bug with sending empty `meta` object after registering a new user.

## [1.6.3] - 2026-10-20

### Added

- Added automatic challenge freeze immediately after saving a sleep record

### Fixed

- Fixed a bug where restored tasks did not complete the challenge

## [1.6.2] - 2026-10-07

### Fixed

- Fixed bug with challenge and challenge tasks closing for active challenges.
- Fixed bug with challenge tasks not being closed for first time when user completes a challenge task in `BEDTIME_VARIANCE` challenge.

## [1.6.1] - 2026-09-13

### Changed

- Refactored challenge generation logic to use a randomize.

## [1.6.0] - 2026-09-11

### Added

- Added achievements system.
- Added collections system for customization items.
- Added weekly statistics for users.
- Added soft delete for resources.
- Added oportunity to edit sleep entries in dashboard.

### Changed

- Replaced session-based authentication with JWT-based authentication.
- Refactored weekly sleep stats pagination to use date-based anchoring.
- Migrate API docs to Scalar.
- Updated challenge system.

## [1.5.3] - 2026-04-04

### Fixed

- Fixed SSL configuration for database connections.

## [1.5.2] - 2026-04-04

### Changed

- Migrated to PrismaORM v7.

## [1.5.1] - 2026-04-04

### Changed

- Updated CORS config.

## [1.5.0] - 2026-04-04

### Added

- Added user privacy settings model and endpoints.
- Added promotion system with models and endpoints.

### Fixed

- Fixed bug when session doesn't terminate from other device.
- Fixed bug with save in session.

## [1.4.1] - 2026-03-26

### Added

- Added Sentry for logging

### Fixed

- Added timeouts for prisma transactions for bundles and items

## [1.4.0] - 2026-02-21

### Added

- Updated dependencies, removed vulnerable ones
- Added rate limit for api endpoints
- Added rolling to sessions (refreshing expiration on each request)
- Added previewUrl field to item model

## [1.3.1] - 2026-02-16

### Fixed

- Fixed bug which don't send notifications to users
- Fixed bug when user receive two same notifications

## [1.3.0] - 2026-02-14 - "Coins and Customization"

### Added

- API endpoints for managing customization items
- API endpoints for managing coins
- User inventory system for customization items

## [1.2.0] - 2025-12-15 - "Notification system"

### Added

- Notification system
- Push notifications using firebase
- User preferences for notifications

### Fixed

- Fixed vulnerability in tokens system

## [1.1.0] - 2025-11-10 - "Report system"

### Added

- Report system
- User sanctions system

### Changed

- Added generation username when registering with google account
