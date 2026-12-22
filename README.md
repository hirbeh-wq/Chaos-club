# CHAOS CLUB — iPhone-ready multiplayer prototype

This is a mobile-friendly browser game with touch controls, public Quick Play and private room codes.

## Run
Requires Node.js 18+.
1. Extract the ZIP.
2. In the project folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Play on iPhone
The game needs to be hosted on a public HTTPS URL for friends to join from different networks. Deploy this Node app to a host that supports persistent WebSocket connections, then open its HTTPS URL in Safari on iPhone.

To add it to the iPhone Home Screen: Safari Share → Add to Home Screen. It will open in a standalone app-like window.

## Current limitations
This is a playable early multiplayer prototype, not a native App Store app. It has real-time rooms and touch controls, but no accounts, voice chat, production anti-cheat, persistent rankings, or polished 3D graphics. The game server must remain online for multiplayer.
