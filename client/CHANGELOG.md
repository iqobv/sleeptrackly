# Client changelog

## [0.7.0] - 2026-

### Added

- Added sleep streaks system
- Added email provider configuration for show link to email provider on pending pages.
- Added Two-Factor Authentication (2FA) system with TOTP and backup codes.

## [0.6.1] - 2026-10-07

### Added

- Added timezone syncing for user profile.

## [0.6.0] - 2026-09-11

### Added

- Added achievements system.
- Added weekly statistics.
- Added sleep entries control in dashboard page.
- Added subdomain routing.
- Added reminder settings to timer page.

### Changed

- Updated landing page design.
- Updated shop to use new collections system and new filters.
- Refactored weekly sleep stats pagination to use date-based anchoring.
- Updated challenge system and related pages designs.

## [0.5.2] - 2026-04-04

### Fixed

- Fixed TOO_MANY_REDIRECTS error after terminate session from other device.

## [0.5.1] - 2026-04-04

### Added

- Added info about empty inventory in "Inventory" page.

### Changed

- Updated styles for nav links component.

### Removed

- Removed rewrites from config.

### Fixed

- Fixed TOO_MANY_REDIRECTS error after terminate session from other device.
- Fixed Total Rest view metrics.
- Fixed filter position while scrolling on mobile layout in shop catalog.
- Fixed z-index issues with coin image.
- Fixed sending ip to request.

## [0.5.0] - 2026-04-04

### Added

- Added privacy settings.
- Added favicon.
- Added footer.
- Added loaders for shop and catalog pages.
- Added promotion system.
- Added refetch balance after any action with them.
- Added legal pages: "Terms & Conditions", "Privacy Policy" and "Cookie Policy"

### Changed

- Updated dashboard design.
- Updated header design.

### Fixed

- Fixed popout user menu position on laptops and pc.
- Fixed bug with saving redirect url in cookies.
- Fixed terminating session from other device.

### Refactor

## [0.4.1] - 2026-02-21

### Added

- Added previewUrl for items in customization shop

## [0.3.1] - 2026-02-16

### Fixed

- Fixed bug when user receive two same notifications

## [0.3.0] - 2026-02-14 - "Coins and Customization"

### Added

- Coins system for in-app purchases
- Customization options for user profiles
- Inventory system to manage purchased items
- Customization shop

## [0.2.0] - 2025-12-15 - "Notification system"

### Added

- Notification list
- Push notifications using firebase
- Tab in settings page for user preferences for notifications

### Fixed

- Fixed Next.js vulnerability

## [0.1.0] - 2025-11-10 - "Report system"

### Added

- Button to report user on profile page
