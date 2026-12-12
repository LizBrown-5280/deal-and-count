---
id: "prepare-flutter-android-workstation-2026-10-02"
status: "done"
priority: "medium"
assignee: null
epic: "plan-flutter-android-port-ace-swipe-2026-10-02"
dueDate: null
created: "2026-10-02T22:12:00.000Z"
modified: "2026-10-03T19:16:02.000Z"
completedAt: "2026-10-03T19:16:02.000Z"
labels: ["android", "flutter", "setup"]
order: "aB"
---
# Prepare Workstation for Flutter Android Development

Prepare the Mac development environment for the planned Flutter Android ACE/Swipe port. This ticket covers setup only; do not create the Flutter app project until the separate port-planning ticket is reviewed and the user explicitly says to begin.

## Setup Checklist

- Install the Flutter SDK using the official Flutter installation instructions for macOS and make sure `flutter` is available in the terminal PATH.
- Install the Flutter and Dart extensions in VS Code.
- Install Android Studio to provide Android SDK tools, platform tools, and an Android emulator; VS Code remains the primary editor.
- Use Android Studio's SDK Manager to install a current Android SDK platform and command-line tools.
- Choose a test target: create an Android emulator or prepare a physical Android phone with Developer Options and USB debugging enabled.
- Run `flutter doctor`, review its Android toolchain findings, and accept Android SDK licenses with `flutter doctor --android-licenses` when prompted.

## Acceptance Criteria

- `flutter --version` succeeds in a fresh VS Code terminal.
- VS Code recognizes the Flutter SDK and offers Flutter/Dart commands.
- `flutter doctor` reports the Flutter and Android toolchains ready, with no unresolved Android setup blockers.
- At least one emulator or connected Android device appears in `flutter devices`.
- No Flutter project is scaffolded as part of this setup ticket.
