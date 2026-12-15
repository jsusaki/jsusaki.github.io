+++
title = "Simple Chess Engine"
date = 2019-03-25
summary = "A terminal chess program with a minimax and alpha-beta search."
repo = "https://github.com/jsusaki/schess"
+++

A simple chess program built around minimax search with alpha-beta pruning: a chess engine at its core, played in the terminal.

## Features

- Complete chess game
- ASCII interface
- Evaluation function
- AI opponent: minimax search with alpha-beta pruning

## Design

The engine has four parts: board representation, move generation, move search and move evaluation.

### Board representation

`Board`, `Piece`, `Square`, `Move` and `MoveList` classes.

### Move generation

`Board::GenerateMoves(MoveList &moves)` lists every legal move in a position.

### Move search

The `AI` class runs alpha-beta search:

- `FindBestMove()`
- `Search(int alpha, int beta, int level)`

### Move evaluation

Each piece has a material value:

| Piece | Value |
|:-|-:|
| Pawn | 1 |
| Knight | 3 |
| Bishop | 3 |
| Rook | 5 |
| Queen | 9 |
| King | 999 |

```
Material balance = Σ (number of pieces × piece value)
Mobility         = number of legal moves
Utility          = (own mobility − opponent mobility)
                 + material balance × 100
```

## Resources

- [Chess Programming Wiki](https://www.chessprogramming.org/)
