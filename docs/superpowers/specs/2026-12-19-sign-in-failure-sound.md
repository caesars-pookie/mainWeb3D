# Sign-in feedback (2026-12-19)

## Behaviour
- Failed authentication shows the MP4 as a small video with sound and without a fullscreen control.
- Failed attempts flash the sign-in card red and blue; `public/sounds/fail.mp3` loops at 30% volume with the video and stops when it pauses, ends, the dialog closes, or another sign-in starts.
- The password field has a small accessible control to show or hide its value.
- Successful authentication keeps playing `public/sounds/success.mp3`.
