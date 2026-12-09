# Changelog

What changed in each RoundBell release, written for people who use the app.
The version you have is shown at the bottom of the Setup screen.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## [Unreleased]

## [0.3.2] - 2026-12-09

### Fixed
- Your music keeps playing again. 0.3.1 made the signals play in Silent mode, but on iPhone that paused music from other apps. Signals now play over your music again.

### Changed
- On iPhone, Silent mode mutes the signals again, so turn it off before training. The app reminds you on the timer screen. iPhone web apps can't play over music and through Silent mode at the same time.

## [0.3.1] - 2026-12-09

### Changed
- Low volume levels are easier to hear. At 10% the signals used to be close to silent. Now they're quiet but clear.
- The app no longer restarts audio that is already working. That makes recovery after a phone lock more reliable.

### Added
- Signals played even in Silent mode on iPhone. Reverted in 0.3.2 because it stopped your music.

## [0.3.0] - 2026-12-09

### Added
- **Adjustable get-ready countdown.** Set it from 0 to 2 minutes (default 10 s) so you have time to put your gloves on after tapping Start. At 0 the first round starts right away.
- **Volume control** on the Setup screen, from 10% to 100%. It plays the bell so you can check the level, and it's remembered between visits.

### Changed
- Round and rest lengths change in 5-second steps instead of 15.
- New sounds: a real bell for round and rest starts, a long beep 10 seconds before the end, a short beep for 3-2-1 and four bells at the finish.
- Sounds are scheduled ahead, so they stay on time even when the phone is busy.
- Proper app icons on the iPhone Home Screen and in Android launchers.

### Fixed
- No sound after the phone locked until you closed the app completely. One tap on the screen now brings it back.

## [0.2.0] - 2026-11-16

### Changed
- Louder, higher-pitched signals that cut through music.
- Work is green, rest is red-orange, pause is gray.
- A beep and a full-screen flash on each of the last 3 seconds of a round or rest.

## [0.1.0] - 2026-11-16

First public release.

### Added
- Rounds, round length and rest length, plus per-round and per-rest edits.
- 10-second get-ready countdown, a warning 10 seconds before the end, pause, skip, and Stop that only works when held.
- Summary at the end of a workout.
- Screen stays on during a workout. Works offline and installs to the Home Screen.
- App version shown on the Setup screen.

### Fixed
- iPhone Home Screen app: status bar and bottom edge display correctly.

[Unreleased]: https://github.com/leva13007/round_bell/compare/v0.3.2...HEAD
[0.3.2]: https://github.com/leva13007/round_bell/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/leva13007/round_bell/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/leva13007/round_bell/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/leva13007/round_bell/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/leva13007/round_bell/releases/tag/v0.1.0
