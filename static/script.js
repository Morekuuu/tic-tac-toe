// Inicjalizacja WebSocket
 const socket = io();

 // Zmienne globalne
 let gameMode = null;
 let gameId = null;
 let playerSymbol = null;
 let playerName = null;
 let gameState = null;
 let otherPlayerName = null;
 let scores = {
     X: 0,
     O: 0,
     draws: 0
 };

 // Dla gry lokalnej
 let localGame = null;
 let localPlayers = {
     X: '',
     O: ''
 };

// Słuchacze zdarzeń WebSocket
socket.on('connect', () => {
    console.log('Połączono z serwerem');
});

socket.on('error', (data) => {
    showToast('Błąd: ' + data.message, 'error');
});

socket.on('game_created', (data) => {
     console.log('Game created event received:', data);
     gameId = data.game_id;
     playerSymbol = 'X';
     otherPlayerName = null;
     saveGameSession();
     switchScreen('waitingScreen');
     document.getElementById('displayGameId').textContent = gameId;
     document.getElementById('playerXName').textContent = playerName;
     document.getElementById('playerXDisplay').textContent = playerName;
     showToast('Gra utworzona! ID: ' + gameId);
 });

socket.on('joined', (data) => {
     gameId = data.game_id;
     playerSymbol = data.player;
     gameState = data.game_state;
     saveGameSession();

     const xName = data.players.X;
     const oName = data.players.O;

     if (playerSymbol === 'X') {
         otherPlayerName = oName;
     } else {
         otherPlayerName = xName;
     }

     updateGameDisplay(data.players);

     if (data.players.X && data.players.O) {
         switchScreen('gameScreen');
         updateBoard();
     } else {
         switchScreen('waitingScreen');
         document.getElementById('displayGameId').textContent = gameId;
     }
 });

socket.on('player_joined', (data) => {
    gameState = data.game_state;
    updateGameDisplay(data.players);

    if (data.players.X && data.players.O) {
        switchScreen('gameScreen');
        updateBoard();
        showToast('Drugi gracz dołączył do gry!');
    }
});

socket.on('move_made', (data) => {
    gameState = data.game_state;
    updateBoard();
    updateStatus();
});

socket.on('game_finished', (data) => {
    gameState = data.game_state;
    updateBoard();

    let resultTitle = '';
    let resultMessage = '';

    if (data.winner) {
        resultTitle = ' ' + data.winner_name + ' wygrał!';
        if (data.winner === playerSymbol) {
            resultMessage = 'Gratulacje! Wygrałeś!';
            scores[playerSymbol]++;
        } else {
            resultMessage = 'Przegrałeś tym razem...';
            scores[data.winner]++;
        }
    } else {
        resultTitle = ' Remis!';
        resultMessage = 'Nikomu się nie udało wygrać';
        scores.draws++;
    }

    showResult(resultTitle, resultMessage);
});

socket.on('game_restarted', (data) => {
    gameState = data.game_state;
    updateBoard();
    updateGameDisplay(data.players);
    updateStatus();
    showToast('Nowa gra rozpoczęta!');
});

socket.on('disconnect', () => {
    console.log('Rozłączono z serwerem');
    showToast('Utracono połączenie z serwerem', 'error');
});

// Funkcje UI
 function switchScreen(screenId) {
     const screens = document.querySelectorAll('.screen');
     screens.forEach(screen => screen.classList.remove('active'));
     document.getElementById(screenId).classList.add('active');
 }

 function showModeSelection() {
     switchScreen('modeSelectionScreen');
     gameMode = 'online';
 }

 function showMainMenu() {
     switchScreen('mainMenu');
     gameMode = null;
     gameId = null;
     playerSymbol = null;
     clearGameSession();
 }

 function showJoinScreen() {
     switchScreen('joinMenu');
 }

 function goToMainMenu() {
     if (gameMode === 'online' && gameId) {
         socket.emit('leave_game', { game_id: gameId });
     }
     showMainMenu();
 }

 function startLocalGame() {
     switchScreen('localGameSetup');
     gameMode = 'local';
 }

 function beginLocalGame() {
     const playerXName = document.getElementById('playerX').value.trim();
     const playerOName = document.getElementById('playerO').value.trim();

     if (!playerXName || !playerOName) {
         showToast('Wpisz imiona obu graczy!');
         return;
     }

     localPlayers.X = playerXName;
     localPlayers.O = playerOName;

     class LocalTicTacToe {
         constructor() {
             this.board = ['', '', '', '', '', '', '', '', ''];
             this.currentPlayer = 'X';
             this.winner = null;
             this.isFinished = false;
             this.moveCount = 0;
         }

         makeMove(position) {
             if (position < 0 || position > 8 || this.board[position] !== '') {
                 return false;
             }

             this.board[position] = this.currentPlayer;
             this.moveCount++;

             if (this.checkWinner()) {
                 this.winner = this.currentPlayer;
                 this.isFinished = true;
             } else if (this.moveCount === 9) {
                 this.isFinished = true;
             } else {
                 this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
             }

             return true;
         }

         checkWinner() {
             const lines = [
                 [0, 1, 2], [3, 4, 5], [6, 7, 8],
                 [0, 3, 6], [1, 4, 7], [2, 5, 8],
                 [0, 4, 8], [2, 4, 6]
             ];

             for (let line of lines) {
                 if (this.board[line[0]] && this.board[line[0]] === this.board[line[1]] && this.board[line[0]] === this.board[line[2]]) {
                     return true;
                 }
             }
             return false;
         }

         getState() {
             return {
                 board: this.board,
                 currentPlayer: this.currentPlayer,
                 winner: this.winner,
                 isFinished: this.isFinished,
                 moveCount: this.moveCount
             };
         }
     }

     localGame = new LocalTicTacToe();
     gameState = localGame.getState();
     playerSymbol = 'X';
     otherPlayerName = playerOName;

     document.getElementById('playerXDisplay').textContent = playerXName;
     document.getElementById('playerODisplay').textContent = playerOName;

     switchScreen('gameScreen');
     updateBoard();
 }

function createGame() {
     playerName = document.getElementById('playerName').value.trim();
     if (!playerName) {
         showToast('Wpisz swoją nazwę!');
         return;
     }
     console.log('Creating game with player name:', playerName);
     socket.emit('create_game', {
         player_name: playerName
     });
 }

 function saveGameSession() {
     if (gameId && playerSymbol && playerName) {
         localStorage.setItem('gameSession', JSON.stringify({
             gameId: gameId,
             playerSymbol: playerSymbol,
             playerName: playerName
         }));
     }
 }

 function clearGameSession() {
     localStorage.removeItem('gameSession');
 }

 function restoreGameSession() {
     const sessionData = localStorage.getItem('gameSession');
     if (sessionData) {
         try {
             const data = JSON.parse(sessionData);
             gameId = data.gameId;
             playerSymbol = data.playerSymbol;
             playerName = data.playerName;

             console.log('Restoring game session:', data);

             if (playerSymbol === 'X') {
                 socket.emit('create_game', {
                     player_name: playerName
                 });
             } else {
                 socket.emit('join_game', {
                     game_id: gameId,
                     player: playerSymbol,
                     player_name: playerName
                 });
             }
             return true;
         } catch (err) {
             console.error('Failed to restore session:', err);
             clearGameSession();
         }
     }
     return false;
 }

function joinGame() {
    gameId = document.getElementById('gameIdInput').value.trim().toLowerCase();
    playerName = document.getElementById('playerName').value.trim();

    console.log('Connecting with gameId:', gameId);

    if (!gameId ||!playerName) {
        showToast('Wpisz ID gry i swoją nazwę!');
        return;
    }

    if (gameId.length !== 8) {
        showToast('ID gry powinno mieć 8 znaków');
        return;
    }

    console.log('Emitting join_game:', { game_id: gameId, player: 'O', player_name: playerName });

    socket.emit('join_game', {
        game_id: gameId,
        player: 'O',
        player_name: playerName
    });
}

function makeMove(position) {
     if (!gameState || gameState.is_finished) {
         showToast('Gra już się skończyła');
         return;
     }

     if (gameMode === 'local') {
         handleLocalMove(position);
     } else if (gameMode === 'online') {
         if (gameState.current_player !== playerSymbol) {
             showToast('To nie Twoja tura!');
             return;
         }

         if (gameState.board[position] !== '') {
             showToast('To pole jest już zajęte!');
             return;
         }

         socket.emit('make_move', {
             game_id: gameId,
             position: position,
             player: playerSymbol
         });
     }
 }

 function handleLocalMove(position) {
     if (gameState.board[position] !== '') {
         showToast('To pole jest już zajęte!');
         return;
     }

     if (localGame.makeMove(position)) {
         gameState = localGame.getState();
         updateBoard();

         if (gameState.isFinished) {
             if (gameState.winner) {
                 const winnerName = gameState.winner === 'X' ? localPlayers.X : localPlayers.O;
                 scores[gameState.winner]++;
                 showResult(' ' + winnerName + ' wygrał!', 'Gratulacje!');
             } else {
                 scores.draws++;
                 showResult(' Remis!', 'Nikomu się nie udało wygrać');
             }
         }
     }
 }

function restartGame() {
     if (gameMode === 'local') {
         localGame = new (function() {
             this.board = ['', '', '', '', '', '', '', '', ''];
             this.currentPlayer = 'X';
             this.winner = null;
             this.isFinished = false;
             this.moveCount = 0;

             this.makeMove = function(position) {
                 if (position < 0 || position > 8 || this.board[position] !== '') {
                     return false;
                 }
                 this.board[position] = this.currentPlayer;
                 this.moveCount++;

                 if (this.checkWinner()) {
                     this.winner = this.currentPlayer;
                     this.isFinished = true;
                 } else if (this.moveCount === 9) {
                     this.isFinished = true;
                 } else {
                     this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
                 }
                 return true;
             };

             this.checkWinner = function() {
                 const lines = [
                     [0, 1, 2], [3, 4, 5], [6, 7, 8],
                     [0, 3, 6], [1, 4, 7], [2, 5, 8],
                     [0, 4, 8], [2, 4, 6]
                 ];
                 for (let line of lines) {
                     if (this.board[line[0]] && this.board[line[0]] === this.board[line[1]] && this.board[line[0]] === this.board[line[2]]) {
                         return true;
                     }
                 }
                 return false;
             };

             this.getState = function() {
                 return {
                     board: this.board,
                     currentPlayer: this.currentPlayer,
                     winner: this.winner,
                     isFinished: this.isFinished,
                     moveCount: this.moveCount
                 };
             };
         })();
         gameState = localGame.getState();
         switchScreen('gameScreen');
         updateBoard();
     } else {
         socket.emit('restart_game', {
             game_id: gameId,
             x_player_name: playerSymbol === 'X' ? playerName : otherPlayerName,
             o_player_name: playerSymbol === 'O' ? playerName : otherPlayerName
         });
         switchScreen('gameScreen');
     }
 }

function updateBoard() {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell, index) => {
        const value = gameState.board[index];
        cell.textContent = value;
        cell.className = 'cell';
        if (value === 'X') {
            cell.classList.add('x');
        } else if (value === 'O') {
            cell.classList.add('o');
        }
    });
    updateStatus();
}

function updateGameDisplay(players) {
    const xName = players.X || 'Oczekuje...';
    const oName = players.O || 'Oczekuje...';

    document.getElementById('playerXName').textContent = xName;
    document.getElementById('playerOName').textContent = oName;
    document.getElementById('playerXDisplay').textContent = xName;
    document.getElementById('playerODisplay').textContent = oName;
}

function updateStatus() {
     if (!gameState) return;

     let statusText = '';
     const currentSymbol = gameState.currentPlayer || gameState.current_player;

     if (gameState.isFinished || gameState.is_finished) {
         if (gameState.winner) {
             statusText = gameState.winner + ' wygrał!';
         } else {
             statusText = 'Remis!';
         }
     } else {
         const currentPlayerName = gameMode === 'local'
             ? (currentSymbol === 'X' ? localPlayers.X : localPlayers.O)
             : (currentSymbol === playerSymbol ? 'Ty' : 'Przeciwnik');

         if (gameMode === 'local') {
             statusText = 'Tura: ' + currentPlayerName + ' (' + currentSymbol + ')';
         } else {
             if (currentSymbol === playerSymbol) {
                 statusText = ' Twoja tura (grasz: ' + playerSymbol + ')';
             } else {
                 statusText = 'Tura przeciwnika (' + currentSymbol + ')';
             }
         }
     }

     document.getElementById('statusText').textContent = statusText;

     const restartBtn = document.getElementById('restartBtn');
     if (gameState.isFinished || gameState.is_finished) {
         restartBtn.style.display = 'block';
     } else {
         restartBtn.style.display = 'none';
     }
 }

function showResult(title, message) {
    document.getElementById('resultTitle').textContent = title;
    document.getElementById('resultMessage').textContent = message + '\n\nWyniki: X: ' + scores.X + ', O: ' + scores.O + ', Remisy: ' + scores.draws;
    switchScreen('resultScreen');
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show';

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function copyToClipboard(element) {
    const textElement = element.querySelector('strong');
    if (!textElement) {
        console.error('Strong tag not found');
        showToast('Błąd: nie można znaleźć ID');
        return;
    }

    const text = textElement.textContent;
    console.log('Copying to clipboard:', text);

    // Spróbuj używając nowoczesnego API
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            console.log('Copied via clipboard API');
            showToast('ID gry skopiowane!');
        }).catch((err) => {
            console.error('Clipboard API failed:', err);
            fallbackCopy(text);
        });
    } else {
        console.log('Using fallback copy method');
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);

    try {
        textarea.select();
        textarea.setSelectionRange(0, 99999);
        const success = document.execCommand('copy');
        console.log('Fallback copy result:', success);
        if (success) {
            showToast('ID gry skopiowane!');
        } else {
            showToast('Nie udało się skopiować ID');
        }
    } catch (err) {
        console.error('Fallback copy failed:', err);
        showToast('Nie udało się skopiować ID');
    } finally {
        document.body.removeChild(textarea);
    }
}

// Inicjalizacja
 document.addEventListener('DOMContentLoaded', () => {
     gameMode = null;
     const sessionRestored = restoreGameSession();
     if (!sessionRestored) {
         switchScreen('mainMenu');
     } else {
         gameMode = 'online';
     }
 });








