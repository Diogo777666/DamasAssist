(function (root, factory) {
  const engine = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = engine;
  }
  root.CheckersEngine = engine;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SIZE = 8;
  const DIRECTIONS = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  function createInitialBoard() {
    return Array.from({ length: SIZE }, function (_, row) {
      return Array.from({ length: SIZE }, function (_, col) {
        if ((row + col) % 2 === 0) return null;
        if (row < 3) return "b";
        if (row > 4) return "w";
        return null;
      });
    });
  }

  function cloneBoard(board) {
    return board.map(function (row) {
      return row.slice();
    });
  }

  function isInside(row, col) {
    return row >= 0 && row < SIZE && col >= 0 && col < SIZE;
  }

  function owner(piece) {
    return piece ? piece.toLowerCase() : null;
  }

  function isKing(piece) {
    return piece === "W" || piece === "B";
  }

  function captureMovesForPiece(board, row, col) {
    const piece = board[row][col];
    const player = owner(piece);
    const found = [];

    function search(positionBoard, currentRow, currentCol, captures) {
      const currentPiece = positionBoard[currentRow][currentCol];
      let continued = false;

      DIRECTIONS.forEach(function (direction) {
        const rowStep = direction[0];
        const colStep = direction[1];
        let scanRow = currentRow + rowStep;
        let scanCol = currentCol + colStep;

        if (isKing(currentPiece)) {
          while (isInside(scanRow, scanCol) && !positionBoard[scanRow][scanCol]) {
            scanRow += rowStep;
            scanCol += colStep;
          }
          if (
            !isInside(scanRow, scanCol) ||
            owner(positionBoard[scanRow][scanCol]) !== (player === "w" ? "b" : "w")
          ) {
            return;
          }

          const victimRow = scanRow;
          const victimCol = scanCol;
          scanRow += rowStep;
          scanCol += colStep;
          while (isInside(scanRow, scanCol) && !positionBoard[scanRow][scanCol]) {
            continued = true;
            const nextBoard = cloneBoard(positionBoard);
            nextBoard[currentRow][currentCol] = null;
            nextBoard[victimRow][victimCol] = null;
            nextBoard[scanRow][scanCol] = currentPiece;
            search(nextBoard, scanRow, scanCol, captures.concat([{ row: victimRow, col: victimCol }]));
            scanRow += rowStep;
            scanCol += colStep;
          }
          return;
        }

        const landingRow = currentRow + rowStep * 2;
        const landingCol = currentCol + colStep * 2;
        if (
          isInside(landingRow, landingCol) &&
          owner(positionBoard[scanRow][scanCol]) === (player === "w" ? "b" : "w") &&
          !positionBoard[landingRow][landingCol]
        ) {
          continued = true;
          const nextBoard = cloneBoard(positionBoard);
          nextBoard[currentRow][currentCol] = null;
          nextBoard[scanRow][scanCol] = null;
          nextBoard[landingRow][landingCol] = currentPiece;
          search(
            nextBoard,
            landingRow,
            landingCol,
            captures.concat([{ row: scanRow, col: scanCol }])
          );
        }
      });

      if (!continued && captures.length > 0) {
        found.push({
          from: { row: row, col: col },
          to: { row: currentRow, col: currentCol },
          captures: captures,
        });
      }
    }

    search(board, row, col, []);
    return found;
  }

  function getLegalMoves(board, player) {
    if (player !== "w" && player !== "b") {
      throw new Error('O jogador deve ser "w" ou "b".');
    }

    const captures = [];
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        if (owner(board[row][col]) === player) {
          captures.push.apply(captures, captureMovesForPiece(board, row, col));
        }
      }
    }

    if (captures.length > 0) {
      const majority = Math.max.apply(
        null,
        captures.map(function (move) {
          return move.captures.length;
        })
      );
      return captures.filter(function (move) {
        return move.captures.length === majority;
      });
    }

    const moves = [];
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const piece = board[row][col];
        if (owner(piece) !== player) continue;

        DIRECTIONS.forEach(function (direction) {
          const rowStep = direction[0];
          const colStep = direction[1];
          if (!isKing(piece) && rowStep !== (player === "w" ? -1 : 1)) return;

          let nextRow = row + rowStep;
          let nextCol = col + colStep;
          while (isInside(nextRow, nextCol) && !board[nextRow][nextCol]) {
            moves.push({
              from: { row: row, col: col },
              to: { row: nextRow, col: nextCol },
              captures: [],
            });
            if (!isKing(piece)) break;
            nextRow += rowStep;
            nextCol += colStep;
          }
        });
      }
    }
    return moves;
  }

  function applyMove(board, move) {
    const nextBoard = cloneBoard(board);
    const piece = nextBoard[move.from.row][move.from.col];
    if (!piece) throw new Error("Não há peça na origem da jogada.");
    nextBoard[move.from.row][move.from.col] = null;
    move.captures.forEach(function (capture) {
      nextBoard[capture.row][capture.col] = null;
    });
    const promotes = piece === "w" ? move.to.row === 0 : piece === "b" && move.to.row === SIZE - 1;
    nextBoard[move.to.row][move.to.col] = promotes ? piece.toUpperCase() : piece;
    return nextBoard;
  }

  function getWinner(board) {
    let whitePieces = 0;
    let blackPieces = 0;
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const player = owner(board[row][col]);
        if (player === "w") whitePieces += 1;
        if (player === "b") blackPieces += 1;
      }
    }
    if (whitePieces === 0) return "b";
    if (blackPieces === 0) return "w";
    if (getLegalMoves(board, "w").length === 0) return "b";
    if (getLegalMoves(board, "b").length === 0) return "w";
    return null;
  }

  function evaluate(board) {
    let score = 0;
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const piece = board[row][col];
        if (!piece) continue;
        const value = isKing(piece) ? 300 : 100;
        const advancement = piece === "w" ? 7 - row : row;
        const positionValue = isKing(piece) ? 4 - Math.abs(3.5 - col) : advancement * 2;
        score += (owner(piece) === "w" ? 1 : -1) * (value + positionValue);
      }
    }
    return score;
  }

  function moveOrderValue(move) {
    return move.captures.length * 100 + (move.to.row === 0 || move.to.row === 7 ? 1 : 0);
  }

  function getBestMove(board, player, depth) {
    const searchDepth = Number.isInteger(depth) ? Math.max(1, Math.min(depth, 6)) : 4;
    const rootMoves = getLegalMoves(board, player).slice();
    if (rootMoves.length === 0) return null;

    rootMoves.sort(function (a, b) {
      return moveOrderValue(b) - moveOrderValue(a);
    });
    let bestMove = rootMoves[0];
    let alpha = -Infinity;
    let beta = Infinity;

    function minimax(position, currentPlayer, remaining, lower, upper) {
      const moves = getLegalMoves(position, currentPlayer);
      if (moves.length === 0) return currentPlayer === "w" ? -100000 : 100000;
      if (remaining === 0) return evaluate(position);

      moves.sort(function (a, b) {
        return moveOrderValue(b) - moveOrderValue(a);
      });
      if (currentPlayer === "w") {
        let value = -Infinity;
        for (let index = 0; index < moves.length; index += 1) {
          value = Math.max(
            value,
            minimax(applyMove(position, moves[index]), "b", remaining - 1, lower, upper)
          );
          lower = Math.max(lower, value);
          if (lower >= upper) break;
        }
        return value;
      }

      let value = Infinity;
      for (let index = 0; index < moves.length; index += 1) {
        value = Math.min(
          value,
          minimax(applyMove(position, moves[index]), "w", remaining - 1, lower, upper)
        );
        upper = Math.min(upper, value);
        if (lower >= upper) break;
      }
      return value;
    }

    let bestScore = player === "w" ? -Infinity : Infinity;
    rootMoves.forEach(function (move) {
      const score = minimax(applyMove(board, move), player === "w" ? "b" : "w", searchDepth - 1, alpha, beta);
      if (
        (player === "w" && score > bestScore) ||
        (player === "b" && score < bestScore)
      ) {
        bestScore = score;
        bestMove = move;
      }
      if (player === "w") alpha = Math.max(alpha, bestScore);
      else beta = Math.min(beta, bestScore);
    });

    return bestMove;
  }

  return {
    SIZE: SIZE,
    createInitialBoard: createInitialBoard,
    cloneBoard: cloneBoard,
    getLegalMoves: getLegalMoves,
    applyMove: applyMove,
    getWinner: getWinner,
    evaluate: evaluate,
    getBestMove: getBestMove,
  };
});
