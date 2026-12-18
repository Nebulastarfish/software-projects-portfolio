# Snake

Small dependency-free Snake game built as a static page in this repo.

## Run

Start a simple local server from the repo root:

```bash
python -m http.server 8000
```

Then open:

`http://localhost:8000`

## Controls

- Arrow keys or `W`, `A`, `S`, `D` to move
- `Space` or `P` to pause and resume
- `Restart` button to reset the run

## Manual verification checklist

- Start the game with either arrow keys or `WASD`
- Confirm the snake moves one grid cell per tick and cannot reverse directly into itself
- Confirm eating food increases the score and grows the snake by one segment
- Confirm food never appears on top of the snake
- Confirm hitting a wall ends the game
- Confirm hitting the snake's own body ends the game
- Confirm `Pause` freezes movement and `Restart` creates a fresh board and score
