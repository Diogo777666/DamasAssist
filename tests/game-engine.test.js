const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("../game-engine.js");

function emptyBoard(pieces) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  pieces.forEach(([row, col, piece]) => {
    board[row][col] = piece;
  });
  return board;
}

test("initial position has twelve pieces per side and seven opening moves", () => {
  const board = Engine.createInitialBoard();
  assert.equal(board.flat().filter((piece) => piece === "w").length, 12);
  assert.equal(board.flat().filter((piece) => piece === "b").length, 12);
  assert.equal(Engine.getLegalMoves(board, "w").length, 7);
});

test("men move forward quietly and capture in either direction", () => {
  const quietPosition = emptyBoard([[4, 3, "w"]]);
  assert.deepEqual(
    Engine.getLegalMoves(quietPosition, "w").map((move) => move.to),
    [{ row: 3, col: 2 }, { row: 3, col: 4 }]
  );
  const capturePosition = emptyBoard([
    [4, 3, "w"],
    [5, 4, "b"],
  ]);
  const moves = Engine.getLegalMoves(capturePosition, "w");
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].to, { row: 6, col: 5 });
  assert.equal(moves[0].captures.length, 1);
});

test("captures are mandatory and only maximum-length capture sequences are legal", () => {
  const board = emptyBoard([
    [6, 1, "w"],
    [5, 2, "b"],
    [3, 4, "b"],
    [6, 5, "w"],
    [5, 6, "b"],
  ]);
  const moves = Engine.getLegalMoves(board, "w");
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].from, { row: 6, col: 1 });
  assert.equal(moves[0].captures.length, 2);
});

test("flying kings may capture and land beyond the captured piece", () => {
  const board = emptyBoard([
    [5, 0, "W"],
    [3, 2, "b"],
  ]);
  const moves = Engine.getLegalMoves(board, "w");
  assert.ok(moves.length > 0);
  assert.ok(moves.every((move) => move.captures.length === 1));
  assert.ok(moves.some((move) => move.to.row === 2 && move.to.col === 3));
  assert.ok(moves.some((move) => move.to.row === 1 && move.to.col === 4));
});

test("applying a move promotes a man and does not mutate the source board", () => {
  const board = emptyBoard([[1, 2, "w"]]);
  const move = Engine.getLegalMoves(board, "w").find((candidate) => candidate.to.row === 0);
  const next = Engine.applyMove(board, move);
  assert.equal(next[0][1], "W");
  assert.equal(board[1][2], "w");
});

test("minimax returns a legal move and null when no move exists", () => {
  const board = Engine.createInitialBoard();
  const move = Engine.getBestMove(board, "w", 2);
  assert.ok(Engine.getLegalMoves(board, "w").some((legal) =>
    legal.from.row === move.from.row &&
    legal.from.col === move.from.col &&
    legal.to.row === move.to.row &&
    legal.to.col === move.to.col
  ));
  assert.equal(Engine.getBestMove(emptyBoard([[0, 1, "w"]]), "w", 1), null);
});
