(function () {
  "use strict";

  const Engine = window.CheckersEngine;
  const STORAGE_KEY = "damas-assist-position";
  const boardElement = document.getElementById("board");
  const turnSelect = document.getElementById("turn");
  const statusElement = document.getElementById("status");
  const cameraPanel = document.getElementById("camera-panel");
  const videoElement = document.getElementById("camera-video");
  const photoElement = document.getElementById("camera-photo");
  const cameraMessage = document.getElementById("camera-message");
  const fileInput = document.getElementById("image-file");
  let board = Engine.createInitialBoard();
  let selectedPiece = "w";
  let recommendation = null;
  let cameraStream = null;
  let uploadedImageUrl = null;

  function showStatus(message, kind) {
    statusElement.textContent = message;
    statusElement.className = "status" + (kind ? " " + kind : "");
  }

  function savePosition() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ board: board, turn: turnSelect.value })
      );
      return true;
    } catch (error) {
      showStatus("Não foi possível salvar a posição neste navegador.", "error");
      return false;
    }
  }

  function loadPosition() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const data = JSON.parse(saved);
      const validBoard =
        data &&
        Array.isArray(data.board) &&
        data.board.length === 8 &&
        data.board.every(function (row) {
          return (
            Array.isArray(row) &&
            row.length === 8 &&
            row.every(function (piece) {
              return piece === null || ["w", "W", "b", "B"].includes(piece);
            })
          );
        });
      if (!validBoard) {
        showStatus("A posição salva está inválida; a posição inicial foi carregada.", "error");
        return;
      }
      board = data.board;
      if (data && (data.turn === "w" || data.turn === "b")) turnSelect.value = data.turn;
    } catch (error) {
      showStatus("A posição salva não pôde ser carregada.", "error");
    }
  }

  function renderBoard() {
    boardElement.replaceChildren();
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const square = document.createElement("button");
        square.type = "button";
        square.className =
          "square " + ((row + col) % 2 === 1 ? "dark-square" : "light-square");
        square.setAttribute("aria-label", "Casa " + (row + 1) + ", " + (col + 1));
        square.dataset.row = String(row);
        square.dataset.col = String(col);
        if (recommendation) {
          if (recommendation.from.row === row && recommendation.from.col === col) {
            square.classList.add("move-from");
          }
          if (recommendation.to.row === row && recommendation.to.col === col) {
            square.classList.add("move-to");
          }
        }

        const piece = board[row][col];
        if (piece) {
          const checker = document.createElement("span");
          checker.className =
            "piece " + (piece.toLowerCase() === "w" ? "white-piece" : "black-piece");
          checker.setAttribute(
            "aria-label",
            (piece.toLowerCase() === "w" ? "Peça branca" : "Peça preta") +
              (piece === piece.toUpperCase() ? ", dama" : "")
          );
          if (piece === piece.toUpperCase()) {
            const crown = document.createElement("span");
            crown.className = "crown";
            crown.textContent = "D";
            checker.appendChild(crown);
          }
          square.appendChild(checker);
        }
        square.addEventListener("click", onSquareClick);
        boardElement.appendChild(square);
      }
    }
  }

  function onSquareClick(event) {
    const square = event.currentTarget;
    const row = Number(square.dataset.row);
    const col = Number(square.dataset.col);
    if ((row + col) % 2 === 0 && selectedPiece !== "erase") {
      showStatus("As peças só podem ser colocadas nas casas escuras.", "error");
      return;
    }
    board[row][col] = selectedPiece === "erase" ? null : selectedPiece;
    recommendation = null;
    renderBoard();
    if (savePosition()) showStatus("Posição atualizada.", "success");
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(function (track) {
        track.stop();
      });
      cameraStream = null;
    }
    videoElement.srcObject = null;
  }

  function openCameraPanel() {
    cameraPanel.hidden = false;
    cameraMessage.textContent = "";
    photoElement.hidden = true;
    videoElement.hidden = false;
    fileInput.value = "";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraMessage.textContent =
        "A câmera não está disponível neste contexto. Escolha uma imagem do dispositivo.";
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(function (stream) {
        cameraStream = stream;
        videoElement.srcObject = stream;
        return videoElement.play();
      })
      .catch(function (error) {
        const messages = {
          NotAllowedError: "A permissão da câmera foi negada. Você ainda pode escolher uma imagem.",
          NotFoundError: "Nenhuma câmera foi encontrada. Você ainda pode escolher uma imagem.",
          NotReadableError: "A câmera está em uso ou indisponível. Você ainda pode escolher uma imagem.",
          SecurityError: "O navegador bloqueou a câmera neste contexto. Você ainda pode escolher uma imagem.",
        };
        cameraMessage.textContent =
          messages[error.name] ||
          "Não foi possível abrir a câmera. Você ainda pode escolher uma imagem.";
      });
  }

  function closeCameraPanel() {
    stopCamera();
    cameraPanel.hidden = true;
  }

  document.querySelectorAll('input[name="piece"]').forEach(function (input) {
    input.addEventListener("change", function () {
      selectedPiece = input.value;
    });
  });

  document.getElementById("analyze-button").addEventListener("click", function () {
    const player = turnSelect.value;
    const winner = Engine.getWinner(board);
    if (winner) {
      recommendation = null;
      renderBoard();
      showStatus("Fim de jogo. " + (winner === "w" ? "Brancas" : "Pretas") + " venceram.", "success");
      return;
    }
    const move = Engine.getBestMove(board, player, 4);
    if (!move) {
      recommendation = null;
      renderBoard();
      showStatus("Não há jogadas legais para o jogador selecionado.", "error");
      return;
    }
    recommendation = move;
    renderBoard();
    showStatus(
      "Sugestão: linha " +
        (move.from.row + 1) +
        ", coluna " +
        (move.from.col + 1) +
        " → linha " +
        (move.to.row + 1) +
        ", coluna " +
        (move.to.col + 1) +
        (move.captures.length ? " (captura " + move.captures.length + ")." : "."),
      "success"
    );
  });

  document.getElementById("clear-button").addEventListener("click", function () {
    board = Array.from({ length: 8 }, function () {
      return Array(8).fill(null);
    });
    recommendation = null;
    renderBoard();
    if (savePosition()) showStatus("Tabuleiro limpo.", "success");
  });

  turnSelect.addEventListener("change", function () {
    recommendation = null;
    renderBoard();
    savePosition();
  });

  document.getElementById("camera-button").addEventListener("click", openCameraPanel);
  document.getElementById("back-button").addEventListener("click", closeCameraPanel);
  document.getElementById("capture-button").addEventListener("click", function () {
    if (!videoElement.videoWidth || !videoElement.videoHeight) {
      cameraMessage.textContent = "Aguarde a câmera iniciar antes de fotografar.";
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    canvas.getContext("2d").drawImage(videoElement, 0, 0);
    photoElement.src = canvas.toDataURL("image/jpeg", 0.9);
    photoElement.hidden = false;
    cameraMessage.textContent = "Fotografia capturada. Use-a como referência para montar o tabuleiro.";
  });

  fileInput.addEventListener("change", function () {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (uploadedImageUrl) URL.revokeObjectURL(uploadedImageUrl);
    uploadedImageUrl = URL.createObjectURL(file);
    photoElement.src = uploadedImageUrl;
    photoElement.hidden = false;
    cameraMessage.textContent = "Imagem carregada. Use-a como referência para montar o tabuleiro.";
  });

  window.addEventListener("pagehide", stopCamera);
  loadPosition();
  renderBoard();
})();
