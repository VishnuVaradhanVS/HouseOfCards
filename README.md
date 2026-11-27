# House of Cards

A real-time multiplayer card game site with three games: **ACE**, **RUMMY** and **5 CARDS**. A host creates a room, friends join with a room code or invite link, chat in the lobby, and play together in the browser.

Built with Node.js, Express and Socket.IO. The front end is a single HTML file with vanilla JavaScript, CSS animations and synthesized sound effects. There is no build step.

## Games

| Game | Players | Goal |
|------|---------|------|
| ACE | 2 to 8 | Follow suit and avoid the penalty. Don't be the last player holding cards. |
| RUMMY | 2 to 8 | Build 4 + 3 + 3 + 3 sets, including an original set, using three decks with jokers and a hidden wild joker. |
| 5 CARDS | 2 or more | Match the top card by suit or value. Empty your hand first. |

Full rules are on the in-app Rules page.

## Features

- Host-created rooms with 4 letter codes and shareable invite links
- Lobby chat
- Up to 8 players per room
- Spectator mode for finished players, who can see every hand
- Drag-and-drop hand rearranging in Rummy, with arrow buttons for touch screens
- Graphical joker picker in 5 Cards
- Reconnect support: reopen the site in the same browser to return to your seat
- Card animations and sound effects (no audio files needed)
- Custom fonts bundled in `public/fonts/`

## Project structure

```
house-of-cards/
├── server.js          # Express + Socket.IO server and all game logic
├── package.json
├── render.yaml        # Render deployment config
└── public/
    ├── index.html     # Entire front end (UI, rules page, sounds)
    └── fonts/         # title, button, name, para and text fonts
```

## Run locally

Requires Node.js 18 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000.

To test multiplayer on one machine, open several browser windows. Use a normal window plus an incognito window or a different browser, because tabs in the same browser share one player token and count as the same player. Other devices on your network can join at `http://<your-computer-ip>:3000`.

## Deploy to Render

1. Push this folder to a GitHub repository.
2. In Render, choose **New → Web Service** (or **Blueprint** to use `render.yaml`) and connect the repo.
3. Use these settings:
   - Build command: `npm install`
   - Start command: `npm start`
4. Deploy. Render provides the `PORT` environment variable and the server reads it.

### Hosting notes

- Rooms are stored in server memory. A restart or redeploy clears all rooms.
- On Render's free plan the service sleeps after about 15 minutes without traffic, which also clears rooms. Use an always-on instance for longer-lived rooms.
- A room is deleted 10 minutes after its last player disconnects. Change the `6e5` value near the end of `server.js` to adjust this.
- Players rejoin using a token saved in the browser's local storage, so rejoining works only in the same browser.

## How it works

- The server is authoritative. Clients send actions (`play`, `draw`, `discard`, `declare`) and the server validates them against the rules.
- After every action the server sends each player a personalised view of the state. Hands are only included for the player who owns them, plus all hands for spectators and at game over.
- Rummy hand validation searches the possible groupings of the 13 cards for a valid 4 + 3 + 3 + 3 split with at least one original set.

## Socket events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `create`, `join` | client → server | Create a room or join or rejoin with a code and token |
| `chat` | client → server | Send a lobby message |
| `start`, `lobby` | client → server | Host starts a game or returns everyone to the lobby |
| `act` | client → server | Game action |
| `leave` | client → server | Leave the room |
| `state` | server → client | Personalised room and game state |
| `err` | server → client | Error message to show the player |

## Known limitations

- Chat is available in the lobby only.
- A player who disconnects mid-game stalls the game until they return or the host ends it.
- Font files do not include suit symbols, so those characters come from the system fallback font.
- Game state is not persisted to a database.

## Fonts

The font files in `public/fonts/` were supplied by the project owner. Check each font's license before publishing the repository publicly.

## License

Add a license of your choice before publishing.
