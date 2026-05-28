// Inicjalizacja WebSocket
const socket = io();

// Zmienne globalne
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

function showMainMenu() {
    switchScreen('mainMenu');
    gameId = null;
    playerSymbol = null;
}

function showJoinScreen() {
    switchScreen('joinMenu');
}

function goToMainMenu() {
    if (gameId) {
        socket.emit('leave_game', { game_id: gameId });
    }
    showMainMenu();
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

function restartGame() {
    socket.emit('restart_game', {
        game_id: gameId,
        x_player_name: playerSymbol === 'X' ? playerName : otherPlayerName,
        o_player_name: playerSymbol === 'O' ? playerName : otherPlayerName
    });
    switchScreen('gameScreen');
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
    const currentSymbol = gameState.current_player;

    if (gameState.is_finished) {
        if (gameState.winner) {
            statusText = gameState.winner + ' wygrał!';
        } else {
            statusText = 'Remis!';
        }
    } else {
        if (currentSymbol === playerSymbol) {
            statusText = ' Twoja tura (grasz: ' + playerSymbol + ')';
        } else {
            statusText = 'Tura przeciwnika (' + currentSymbol + ')';
        }
    }

    document.getElementById('statusText').textContent = statusText;

    // Pokaż przycisk restart po skończonej grze
    const restartBtn = document.getElementById('restartBtn');
    if (gameState.is_finished) {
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
    switchScreen('mainMenu');
});








