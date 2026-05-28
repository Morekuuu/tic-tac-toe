from flask import Flask, render_template, request, jsonify, send_file
from flask_socketio import SocketIO, emit, join_room, leave_room
import uuid
from datetime import datetime
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-change-in-production'
socketio = SocketIO(app, cors_allowed_origins="*")

# Store active games
games = {}
# Store player statistics
stats = {}

class TicTacToeGame:
    def __init__(self):
        self.board = ['' for _ in range(9)]
        self.current_player = 'X'
        self.winner = None
        self.is_finished = False
        self.players = {'X': None, 'O': None}
        self.move_count = 0

    def make_move(self, position, player):
        if position < 0 or position > 8 or self.board[position] != '':
            return False
        
        if self.current_player != player:
            return False
        
        self.board[position] = player
        self.move_count += 1
        
        if self.check_winner():
            self.winner = player
            self.is_finished = True
        elif self.move_count == 9:
            self.is_finished = True
        else:
            self.current_player = 'O' if player == 'X' else 'X'
        
        return True

    def check_winner(self):
        lines = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],
            [0, 4, 8],
            [2, 4, 6]
        ]
        
        for line in lines:
            if (self.board[line[0]] == self.board[line[1]] == self.board[line[2]] != ''):
                return True
        return False

    def get_state(self):
        return {
            'board': self.board,
            'current_player': self.current_player,
            'winner': self.winner,
            'is_finished': self.is_finished,
            'move_count': self.move_count
        }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/game/<game_id>')
def get_game(game_id):
    if game_id in games:
        game = games[game_id]
        return jsonify(game.get_state())
    return jsonify({'error': 'Game not found'}), 404

@app.route('/logo.png')
def serve_logo_png():
    return send_file(os.path.join(app.root_path, 'logo.png'), mimetype='image/png')

@app.route('/logo.ico')
def serve_logo_ico():
    return send_file(os.path.join(app.root_path, 'logo.ico'), mimetype='image/x-icon')

@socketio.on('connect')
def handle_connect():
    print(f'Client connected: {request.sid}')

@socketio.on('disconnect')
def handle_disconnect():
    print(f'Client disconnected: {request.sid}')

@socketio.on('create_game')
def handle_create_game(data=None):
    game_id = str(uuid.uuid4())[:8].lower()
    player_name = data.get('player_name', 'Player X') if data else 'Player X'
    games[game_id] = TicTacToeGame()
    games[game_id].players['X'] = {
        'sid': request.sid,
        'name': player_name
    }
    join_room(game_id)
    print(f'Game created: {game_id}. Games list: {list(games.keys())}')
    emit('game_created', {
        'game_id': game_id,
        'player_name': player_name
    })

@socketio.on('join_game')
def handle_join_game(data):
    game_id = data['game_id'].lower()
    player_symbol = data['player']
    player_name = data.get('player_name', 'Anonymous')
    
    print(f'Join game attempt: game_id={game_id}, available games: {list(games.keys())}')
    
    if game_id not in games:
        print(f'Game not found! Requested: {game_id}, Available: {list(games.keys())}')
        emit('error', {'message': 'Game not found'})
        return
    
    game = games[game_id]
    
    if game.players[player_symbol] is not None:
        emit('error', {'message': f'Player {player_symbol} is already taken'})
        return
    
    game.players[player_symbol] = {
        'sid': request.sid,
        'name': player_name
    }
    
    join_room(game_id)
    
    emit('joined', {
        'game_id': game_id,
        'player': player_symbol,
        'game_state': game.get_state(),
        'players': {
            'X': game.players['X']['name'] if game.players['X'] else None,
            'O': game.players['O']['name'] if game.players['O'] else None
        }
    })
    
    socketio.emit('player_joined', {
        'game_id': game_id,
        'player': player_symbol,
        'player_name': player_name,
        'game_state': game.get_state(),
        'players': {
            'X': game.players['X']['name'] if game.players['X'] else None,
            'O': game.players['O']['name'] if game.players['O'] else None
        }
    }, room=game_id)

@socketio.on('make_move')
def handle_make_move(data):
    game_id = data['game_id']
    position = data['position']
    player = data['player']
    
    if game_id not in games:
        emit('error', {'message': 'Game not found'})
        return
    
    game = games[game_id]
    
    if game.make_move(position, player):
        socketio.emit('move_made', {
            'game_id': game_id,
            'position': position,
            'player': player,
            'game_state': game.get_state()
        }, room=game_id)
        
        if game.is_finished:
            if game.winner:
                winner_name = game.players[game.winner]['name']
                socketio.emit('game_finished', {
                    'game_id': game_id,
                    'winner': game.winner,
                    'winner_name': winner_name,
                    'game_state': game.get_state()
                }, room=game_id)
            else:
                socketio.emit('game_finished', {
                    'game_id': game_id,
                    'winner': None,
                    'game_state': game.get_state()
                }, room=game_id)
    else:
        emit('error', {'message': 'Invalid move'})

@socketio.on('restart_game')
def handle_restart_game(data):
    game_id = data['game_id']
    
    if game_id not in games:
        emit('error', {'message': 'Game not found'})
        return
    
    games[game_id] = TicTacToeGame()
    x_player_name = data.get('x_player_name', 'Player X')
    o_player_name = data.get('o_player_name', 'Player O')
    
    games[game_id].players['X'] = {'sid': None, 'name': x_player_name}
    games[game_id].players['O'] = {'sid': None, 'name': o_player_name}
    
    socketio.emit('game_restarted', {
        'game_id': game_id,
        'game_state': games[game_id].get_state(),
        'players': {
            'X': x_player_name,
            'O': o_player_name
        }
    }, room=game_id)

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
