"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Mark = "X" | "O";
type Cell = Mark | null;
type GameMode = "computer" | "friend";
type Winner = Mark | "draw" | null;

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

const blankBoard: Cell[] = Array(9).fill(null);
const humanMark: Mark = "X";
const aiMark: Mark = "O";

function evaluateBoard(board: Cell[]) {
  for (const line of winningLines) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Mark, line: [...line] };
    }
  }

  if (board.every(Boolean)) {
    return { winner: "draw" as const, line: [] };
  }

  return { winner: null, line: [] };
}

function getBestMove(board: Cell[], ai: Mark, human: Mark) {
  const scorePosition = (nextBoard: Cell[], isAiTurn: boolean): number => {
    const { winner } = evaluateBoard(nextBoard);

    if (winner === ai) return 10;
    if (winner === human) return -10;
    if (winner === "draw") return 0;

    const scores = nextBoard
      .map((cell, index) => {
        if (cell) return null;

        const candidate = [...nextBoard];
        candidate[index] = isAiTurn ? ai : human;
        return scorePosition(candidate, !isAiTurn);
      })
      .filter((score): score is number => score !== null);

    return isAiTurn ? Math.max(...scores) : Math.min(...scores);
  };

  let bestScore = -Infinity;
  let move = -1;

  board.forEach((cell, index) => {
    if (cell) return;

    const candidate = [...board];
    candidate[index] = ai;
    const score = scorePosition(candidate, false);

    if (score > bestScore) {
      bestScore = score;
      move = index;
    }
  });

  return move;
}

export default function Home() {
  const [mode, setMode] = useState<GameMode>("computer");
  const [board, setBoard] = useState<Cell[]>(blankBoard);
  const [turn, setTurn] = useState<Mark>("X");
  const [score, setScore] = useState({ x: 0, o: 0, draws: 0 });

  const result = useMemo(() => evaluateBoard(board), [board]);
  const winner = result.winner as Winner;
  const isComputerTurn = mode === "computer" && turn === aiMark && !winner;

  const awardScore = useCallback((nextWinner: Winner) => {
    if (!nextWinner) return;

    setScore((currentScore) => {
      if (nextWinner === "X") return { ...currentScore, x: currentScore.x + 1 };
      if (nextWinner === "O") return { ...currentScore, o: currentScore.o + 1 };
      return { ...currentScore, draws: currentScore.draws + 1 };
    });
  }, []);

  useEffect(() => {
    if (!isComputerTurn) return;

    const timer = window.setTimeout(() => {
      const move = getBestMove(board, aiMark, humanMark);
      if (move < 0) return;

      const nextBoard = [...board];
      nextBoard[move] = aiMark;
      const nextWinner = evaluateBoard(nextBoard).winner as Winner;

      setBoard(nextBoard);
      if (nextWinner) {
        awardScore(nextWinner);
      } else {
        setTurn(humanMark);
      }
    }, 360);

    return () => window.clearTimeout(timer);
  }, [awardScore, board, isComputerTurn]);

  const statusText =
    winner === "draw"
      ? "Draw"
      : winner
        ? `${winner} wins`
        : isComputerTurn
          ? "O thinking"
          : `${turn}'s turn`;

  function playMove(index: number) {
    if (board[index] || winner || isComputerTurn) return;

    const nextBoard = [...board];
    nextBoard[index] = turn;
    const nextWinner = evaluateBoard(nextBoard).winner as Winner;
    setBoard(nextBoard);

    if (nextWinner) {
      awardScore(nextWinner);
    } else {
      setTurn(turn === "X" ? "O" : "X");
    }
  }

  function resetRound(nextStarter: Mark = "X") {
    setBoard(blankBoard);
    setTurn(nextStarter);
  }

  function changeMode(nextMode: GameMode) {
    setMode(nextMode);
    setBoard(blankBoard);
    setTurn("X");
  }

  function resetMatch() {
    setScore({ x: 0, o: 0, draws: 0 });
    resetRound("X");
  }

  return (
    <main className="game-shell">
      <section className="game-panel" aria-label="Tic Tac Toe game">
        <div className="game-header">
          <div>
            <p className="eyebrow">Tic Tac Toe</p>
            <h1>Play the perfect grid</h1>
          </div>
          <div className="status-pill" aria-live="polite">
            <span className={`status-dot ${isComputerTurn ? "thinking" : ""}`} />
            {statusText}
          </div>
        </div>

        <div className="mode-control" aria-label="Choose game mode">
          <button
            className={mode === "computer" ? "active" : ""}
            type="button"
            onClick={() => changeMode("computer")}
          >
            Vs Computer
          </button>
          <button
            className={mode === "friend" ? "active" : ""}
            type="button"
            onClick={() => changeMode("friend")}
          >
            Two Players
          </button>
        </div>

        <div className="play-area">
          <div className="board-wrap">
            <div className="board" role="grid" aria-label="Tic Tac Toe board">
              {board.map((cell, index) => {
                const isWinningCell = result.line.includes(index);
                return (
                  <button
                    aria-label={`Cell ${index + 1}${cell ? ` marked ${cell}` : ""}`}
                    className={`cell ${cell?.toLowerCase() ?? ""} ${
                      isWinningCell ? "winner" : ""
                    }`}
                    disabled={Boolean(cell) || Boolean(winner) || isComputerTurn}
                    key={index}
                    onClick={() => playMove(index)}
                    type="button"
                    role="gridcell"
                  >
                    {cell}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="scoreboard" aria-label="Match score">
            <div className="score-card x-card">
              <span>X</span>
              <strong>{score.x}</strong>
            </div>
            <div className="score-card draw-card">
              <span>Draws</span>
              <strong>{score.draws}</strong>
            </div>
            <div className="score-card o-card">
              <span>O</span>
              <strong>{score.o}</strong>
            </div>
          </aside>
        </div>

        <div className="actions">
          <button type="button" className="primary-action" onClick={() => resetRound()}>
            New Round
          </button>
          <button type="button" className="secondary-action" onClick={resetMatch}>
            Reset Score
          </button>
        </div>
      </section>
    </main>
  );
}
