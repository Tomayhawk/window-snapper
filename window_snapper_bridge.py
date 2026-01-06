#!/usr/bin/env python3
import sys
import json
import struct
import os
import socket
import select
import subprocess
import time

def force_window_move(coords):
    try:
        time.sleep(0.5)
        window_id = subprocess.run(["xdotool", "getactivewindow"], capture_output=True, text=True, check=True).stdout.strip()
        subprocess.run(["xdotool", "windowunmap", window_id], check=True)
        subprocess.run(["xdotool", "windowmap", window_id], check=True)
        subprocess.run(["xdotool", "windowsize", window_id, str(coords['width']), str(coords['height'])], check=True)
        subprocess.run(["xdotool", "windowmove", window_id, str(coords['left']), str(coords['top'])], check=True)
    except subprocess.CalledProcessError as e:
        print(f"Command failed: {e}", file=sys.stderr)
    except Exception as e:
        print(f"Unexpected error: {e}", file=sys.stderr)

SOCKET_PATH = "/tmp/window_snapper.sock"
if os.path.exists(SOCKET_PATH):
    os.remove(SOCKET_PATH)

server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
server.bind(SOCKET_PATH)
server.listen(1)

while True:
    readable, _, _ = select.select([sys.stdin, server], [], [])
    for source in readable:
        if source is server:
            connection, _ = server.accept()
            data = connection.recv(1024).decode('utf-8').strip()
            if data:
                msg = json.dumps({"command": data})
                sys.stdout.buffer.write(struct.pack('@I', len(msg)))
                sys.stdout.write(msg)
                sys.stdout.flush()
            connection.close()
        elif source is sys.stdin:
            raw_len = sys.stdin.buffer.read(4)
            if not raw_len:
                sys.exit(0)
            msg_len = struct.unpack('@I', raw_len)[0]
            msg = json.loads(sys.stdin.buffer.read(msg_len).decode('utf-8'))
            if msg.get('action') == 'force_move':
                force_window_move(msg['coords'])