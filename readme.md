<p align="center">
	<img src="frontend/public/title.svg" width="300" alt="Mind Games"/>
</p>

In addition to their eminent and shameless work in serving the interests of corporations and imperialist terror states since their inception, the venerated paper of record _The Times_ collects your user data, in part using the NYT Games app, in order to sell ad opportunities to nearly 100 vendors, and will hand it over to countless other advertisers. Twisting the knife, the app itself also boasts incredibly poor social features and requires a subscription for the majority of its content.

Mind Games is a free, libre, adless, open source selfhosted web alternative to NYT Games and other similar daily puzzle games, providing a selection of auto-generating daily puzzles and an interface to share daily results and compete on weekly leaderboards with your community. Currently implemented games are 5 letter word guessing game (Guess My Little Word) (GMLW) and a small crossword (MINI).

## Puzzles

### Guess My Little Word (GMLW)

5 letter word guessing game

- Unified ruleset: everyone plays by the same rules
- No spoilers: other players results are not shown until you've completed today's puzzle
- Stats, shared daily results grids, and leaderboards

### MINI

Auto-generated 5x5 crossword with hints derived from human-scale LLM `Qwen3-1.7B-Q8_0.gguf`, and decision model `Laya-BF16.gguf`. Together, these models serve as the editor for the crossword. The models only have to run for a few minutes a day.

## Deployment

This project is in early stages of development and has no releases yet. It is possible to clone the project and deploy it now, however, until pending auth work is completed, it requires Authentik with an Authentik Outpost to enforce authentication and enable user accounts.

Suggestion: wait a bit.

Recommended: 2 Cores 4GiB Memory

### Debian CT

For bare-metal or VM deployments on Debian-based systems:

```
# Clone and enter the repository
git clone git@github.com:neues/mindgames.git && cd mindgames

# Full deployment (provisions system, installs dependencies, builds, seeds DB, configures services)
just deploy::ct
```

### Docker

```
# Production (pre-built images)
docker compose -f deploy/docker-compose.yml up -d
```

Setup includes PostgreSQL, backend API, and frontend web server with automatic migrations on startup.
